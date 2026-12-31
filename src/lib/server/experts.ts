import topicCfg from '../../../config/expert-topics.v0.json';
import type { PoolClient } from 'pg';
import { RECHECK_DUE } from './staff-access';
import { openToMen } from './expert-pause';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { getPool } from './db';
import { encryptField, decryptField } from './crypto';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { beforeDecrypt } from './decrypt-guard';
import { NAME_WAITS } from './pro-name';

/**
 * M3 — experts (E1–E3 + human verification). OPERATIONAL store only.
 *
 * Rules this module keeps (CLAUDE.md §2/§4; staff-trust addendum v1):
 *  - the registration number is stored encrypted and is NEVER returned by a member-visible
 *    function (`listVerifiedExperts` selects handle, profession, languages — nothing else);
 *  - credential files live under CREDENTIAL_DIR (never static/), validated by magic bytes, size
 *    and an allowlist, and are read only by `credentialFile()` for verification staff — every read
 *    is audited;
 *  - verification is a PERSON's decision, recorded with a note; it rotates the account's sessions
 *    (privilege change) and never deletes a credential (SC5: kept for accountability, retention
 *    pending sign-off);
 *  - nothing here logs a document name or a registration number.
 */
export const CREDENTIAL_KINDS = ['certificate', 'id_document', 'proof_of_practice'] as const;
export type CredentialKind = (typeof CREDENTIAL_KINDS)[number];
export const MAX_CREDENTIAL_BYTES = 5 * 1024 * 1024;
const MIME_BY_EXT: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

export const credentialDir = (): string => process.env.CREDENTIAL_DIR ?? path.join(process.cwd(), 'data', 'credentials');

/** The file must BE what it claims: PDF / JPEG / PNG by leading bytes, not by name. */
export function sniff(buf: Buffer): 'application/pdf' | 'image/jpeg' | 'image/png' | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

/** SQL: when anything a person checks on this file (`p`, his profile row) last changed, exact to the microsecond */
const FILE_AS_OF = `(SELECT greatest(p.updated_at, max(c.uploaded_at)) FROM operational.expert_credentials c WHERE c.account_id = p.account_id)::text`;
/** F167: his file may change only while nobody has approved it (`checked`: only once somebody has, for a newer paper, F347). The lock makes a change and an approval wait for each other. */
type Gate = (q: PoolClient) => Promise<string | null>;
/** `gate` (F359): another reason why it may change now; it answers null when it may, in the same transaction. */
async function whileUnchecked<T>(accountId: string, job: (q: PoolClient) => Promise<T>, checked = false, gate?: Gate): Promise<T | string> {
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    const no = await (gate ?? (async () => {
      const acc = (await c.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1 FOR UPDATE`, [accountId])).rows[0];
      return !acc || acc.role !== 'expert' ? 'not_expert' : checked !== (acc.expert_status === 'verified') ? (checked ? 'not_verified' : 'already_checked') : null;
    }))(c);
    const out = no ?? await job(c);
    await c.query(no ? 'ROLLBACK' : 'COMMIT');
    return out;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export type ProfileInput = { profession: string; years: string; registration: string; languages: string[] };

export async function saveProfile(accountId: string, p: ProfileInput): Promise<{ ok: true } | { ok: false; reason: string }> {
  const no = await whileUnchecked(accountId, async (q) => {
    await q.query(
      `INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages, registration_number_enc, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (account_id) DO UPDATE SET profession = EXCLUDED.profession, years_band = EXCLUDED.years_band, languages = EXCLUDED.languages,
         registration_number_enc = EXCLUDED.registration_number_enc, updated_at = now()`,
      [accountId, p.profession, p.years, p.languages, p.registration ? encryptField(p.registration) : null]
    );
    return null;
  });
  if (no) return { ok: false, reason: no };
  await auditEvent(accountId, 'expert.profile_saved', {}); // never the values
  return { ok: true };
}

/** F231 (s24): his papers on the disk; the database rows go with his account, the files do not. Throws when the disk refuses. */
export const forgetPapers = (accountId: string): void => fs.rmSync(path.join(credentialDir(), accountId), { recursive: true, force: true });

/** F347 (PR-05): a newer paper once he is checked. It never replaces one that was approved; an admin sees it with his next check, which is due from then. */
export const addNewerPaper = (me: string, name: string, buf: Buffer, gate?: Gate) => addCredential(me, 'renewal', name, buf, gate);
export async function addCredential(accountId: string, kind: CredentialKind | 'renewal', originalName: string, buf: Buffer, gate?: Gate)
  : Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  if (kind !== 'renewal' && !(CREDENTIAL_KINDS as readonly string[]).includes(kind)) return { ok: false, reason: 'bad_kind' };
  if (buf.length === 0 || buf.length > MAX_CREDENTIAL_BYTES) return { ok: false, reason: 'bad_size' };
  const ext = (originalName.split('.').pop() ?? '').toLowerCase();
  const claimed = MIME_BY_EXT[ext];
  const actual = sniff(buf);
  if (!claimed || !actual || claimed !== actual) return { ok: false, reason: 'bad_type' };
  const id = randomUUID();
  const rel = path.join(accountId, `${id}.${ext === 'jpeg' ? 'jpg' : ext}`);
  const abs = path.join(credentialDir(), rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf, { mode: 0o600 });
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const prev = await whileUnchecked(accountId, async (q) => {
    // one current document per kind: the previous row (and file) is replaced, never silently kept twice
    const was = (await q.query(`SELECT storage_path FROM operational.expert_credentials WHERE account_id = $1 AND kind = $2`, [accountId, kind])).rows[0];
    await q.query(
      `INSERT INTO operational.expert_credentials (id, account_id, kind, original_name, mime, bytes, sha256, storage_path)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (account_id, kind) DO UPDATE SET id = EXCLUDED.id, original_name = EXCLUDED.original_name, mime = EXCLUDED.mime,
         bytes = EXCLUDED.bytes, sha256 = EXCLUDED.sha256, storage_path = EXCLUDED.storage_path, uploaded_at = now()`,
      [id, accountId, kind, originalName.slice(0, 200), actual, buf.length, sha256, rel]
    );
    return { storage_path: (was?.storage_path ?? null) as string | null };
  }, kind === 'renewal', gate).catch((e) => { fs.rmSync(abs, { force: true }); throw e; });
  if (typeof prev === 'string') { fs.rmSync(abs, { force: true }); return { ok: false, reason: prev }; }
  if (prev.storage_path && prev.storage_path !== rel) { try { fs.unlinkSync(path.join(credentialDir(), prev.storage_path)); } catch { /* already gone */ } }
  await auditEvent(accountId, 'expert.credential_uploaded', { kind, bytes: buf.length }); // never the name
  return { ok: true, id };
}

/** "Submit for review": all three documents must be attached. Status stays pending (it already is). */
export async function submitForReview(accountId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const n = (await op.query(`SELECT count(*)::int n FROM operational.expert_credentials WHERE account_id = $1 AND kind <> 'renewal'`, [accountId])).rows[0].n;
  if (n < CREDENTIAL_KINDS.length) return { ok: false, reason: 'documents_missing' };
  const r = await op.query(`UPDATE operational.expert_profiles SET submitted_at = now() WHERE account_id = $1 RETURNING account_id`, [accountId]);
  if (!r.rowCount) return { ok: false, reason: 'no_profile' };
  await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1 AND expert_status = 'declined'`, [accountId]); // a resubmission
  await auditEvent(accountId, 'expert.submitted_for_review', {});
  return { ok: true };
}

/** His own status for the E3 wall: what is attached, whether submitted, the decision. Never another person's data. */
export async function myStatus(accountId: string) {
  const op = getPool('operational');
  const acc = (await op.query(`SELECT expert_status FROM operational.accounts WHERE id = $1`, [accountId])).rows[0];
  if (!acc) return null;
  const prof = (await op.query(`SELECT submitted_at FROM operational.expert_profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const docs = (await op.query(`SELECT kind FROM operational.expert_credentials WHERE account_id = $1 AND kind <> 'renewal'`, [accountId])).rows.map((r) => r.kind as CredentialKind);
  const last = (await op.query(`SELECT decision, decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at DESC LIMIT 1`, [accountId])).rows[0] ?? null;
  return { status: acc.expert_status as 'none' | 'pending' | 'verified' | 'declined', hasProfile: !!prof, submittedAt: prof?.submitted_at ?? null, attached: docs, decidedAt: last?.decided_at ?? null };
}

const OPEN_LOOK = 'operational.verification_second_looks l JOIN operational.verification_decisions d ON d.id = l.decision_id';
export const LOOK_WORDS = 400;
export interface MyCheck { status: 'none' | 'pending' | 'verified' | 'declined'; sentAt: string | null; missing: CredentialKind[]; answer: { decision: VerifyDecision; toHim: string | null; at: string } | null; look: 'can_ask' | 'waiting' | 'used' | null }
/** PR-03, PR-04 (F195): his own check, for himself. Never who decided, never the staff note. */
export async function myCheck(accountId: string): Promise<MyCheck | null> {
  const s = await myStatus(accountId); if (!s) return null;
  const op = getPool('operational');
  const d = (await op.query('SELECT id, decision, to_him, decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at DESC, id LIMIT 1', [accountId])).rows[0];
  const l = (await op.query('SELECT closed_at FROM operational.verification_second_looks WHERE account_id = $1 ORDER BY asked_at DESC LIMIT 1', [accountId])).rows[0];
  return { status: s.status, sentAt: s.submittedAt ? new Date(s.submittedAt).toISOString() : null, missing: CREDENTIAL_KINDS.filter((k) => !s.attached.includes(k)),
    answer: d ? { decision: d.decision, toHim: d.to_him, at: d.decided_at.toISOString() } : null,
    look: l && !l.closed_at ? 'waiting' : s.status !== 'declined' ? null : l ? 'used' : 'can_ask' };
}
/** One second look for each man, read by somebody who did not say no. After it he can still add papers and send his file in again. */
export async function askVerificationLook(accountId: string, words: string): Promise<{ ok: true } | { ok: false; reason: 'too_long' | 'not_now' }> {
  const w = words.trim() || null; if ((w?.length ?? 0) > LOOK_WORDS) return { ok: false, reason: 'too_long' };
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    const a = (await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND expert_status = 'declined' FOR UPDATE`, [accountId])).rowCount;
    const d = a && (await c.query(`SELECT id, decision FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at DESC, id LIMIT 1`, [accountId])).rows[0];
    if (!d || d.decision !== 'declined' || (await c.query('SELECT 1 FROM operational.verification_second_looks WHERE account_id = $1', [accountId])).rowCount) { await c.query('ROLLBACK'); return { ok: false, reason: 'not_now' }; }
    await c.query('INSERT INTO operational.verification_second_looks (decision_id, account_id, words) VALUES ($1, $2, $3)', [d.id, accountId, w]);
    await c.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [accountId]);
    await c.query('UPDATE operational.expert_profiles SET submitted_at = now() WHERE account_id = $1', [accountId]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(accountId, 'expert.second_look_asked', {}); // never his words
  return { ok: true };
}

/** For the verification staff page: who is waiting, with a profile summary and the documents' metadata. Nothing is decrypted here (L362): the verifier reveals one registration number at a time with revealRegistration(). */
const WAITS = `a.role = 'expert' AND a.expert_status = 'pending' AND p.submitted_at IS NOT NULL`; // F195: a man who was told no and sent nothing new does not wait for anybody
export const pendingExpertCount = async (): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id WHERE ${WAITS}`)).rows[0].n;
export async function pendingExperts(me: string | null = null, most = 50) {
  const op = getPool('operational');
  const rows = (await op.query(
    `SELECT a.id, a.handle, a.expert_status, p.profession, p.years_band, p.languages, p.registration_number_enc, p.submitted_at, ${FILE_AS_OF} AS seen
       FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE ${WAITS} ORDER BY p.submitted_at, a.id LIMIT $1`, [most])).rows; // the page says how many more wait
  const out = [];
  for (const r of rows) {
    const docs = (await op.query(`SELECT id, kind, mime, bytes, uploaded_at FROM operational.expert_credentials WHERE account_id = $1 ORDER BY kind`, [r.id])).rows;
    // what was said before, so the next one does not start from nothing; `look`: he asked for a second look, and `mine`: I am the one who said no
    const before = (await op.query(`SELECT decision, note, to_him, decided_at, decided_by::text AS by FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at DESC LIMIT 5`, [r.id])).rows;
    const look = (await op.query(`SELECT l.words, d.decided_by::text AS by FROM ${OPEN_LOOK} WHERE l.account_id = $1 AND l.closed_at IS NULL`, [r.id])).rows[0];
    const stop = (await op.query('SELECT kind, reason, removed_at FROM operational.role_removals WHERE account_id = $1 ORDER BY removed_at DESC LIMIT 1', [r.id])).rows[0]; // F359: he worked here before
    out.push({ accountId: r.id, stopped: stop ? { kind: stop.kind as 'ended' | 'paused' | 'lapsed', reason: stop.reason as string, at: stop.removed_at.toISOString() as string } : null, before: before.map((b) => ({ decision: b.decision as VerifyDecision, note: b.note as string, toHim: b.to_him as string | null, at: b.decided_at.toISOString() as string })), look: look ? { words: look.words as string | null, mine: !!me && look.by === me } : null, handle: r.handle, status: r.expert_status, profession: r.profession, years: r.years_band, languages: r.languages,
      hasRegistration: r.registration_number_enc != null, submittedAt: r.submitted_at, seen: r.seen as string, documents: docs }); // L362: nothing decrypted here
  }
  return out;
}

/** Streams one credential file to verification staff. The caller has already authorised and audits the read. */
/**
 * L362 — the verifier reveals ONE expert's registration number (to phone the council), through the decryption guard:
 * logged before the answer with the queue's reason, counted in the same per-account rate as help-request reads (a hold
 * stops it), refused during a lockdown (no break-glass: this is not the care path). Only verification staff, only an
 * expert waiting for review; for an admin, one whose six-month check is due (F171, `recheck`); or one who asked to have his name shown (F346, `name`).
 */
export async function revealRegistration(staff: { accountId: string; role: string }, accountId: string, why: string, when: 'review' | 'recheck' | 'name' = 'review'): Promise<{ ok: true; registration: string } | { ok: false; reason: 'forbidden' | 'reason_required' | 'not_found' | 'held' | 'lockdown' | 'unavailable' }> {
  if (staff.role !== 'admin' && (staff.role !== 'moderator' || when === 'recheck')) return { ok: false, reason: 'forbidden' };
  const reason = (why ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  if (!/^[0-9a-f-]{36}$/i.test(accountId)) return { ok: false, reason: 'not_found' };
  const row = (await getPool('operational').query(
    `SELECT p.registration_number_enc FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE a.id = $1 AND ${when === 'recheck' ? RECHECK_DUE : when === 'name' ? NAME_WAITS : `a.role = 'expert' AND a.expert_status IN ('pending', 'declined') AND p.submitted_at IS NOT NULL`}`, [accountId])).rows[0];
  if (!row?.registration_number_enc) return { ok: false, reason: 'not_found' };
  const guard = await beforeDecrypt(staff, { kind: 'registration', subject: accountId, reason: reason.slice(0, 200) });
  if (!guard.ok) return { ok: false, reason: guard.lockdown ? 'lockdown' : guard.held ? 'held' : 'unavailable' }; // L365: 'unavailable' = the guard cannot count
  return { ok: true, registration: decryptField(row.registration_number_enc) };
}

export async function credentialFile(id: string): Promise<{ mime: string; bytes: Buffer } | null> {
  const row = (await getPool('operational').query(`SELECT mime, storage_path FROM operational.expert_credentials WHERE id = $1`, [id])).rows[0];
  if (!row) return null;
  const abs = path.join(credentialDir(), row.storage_path);
  if (!abs.startsWith(path.resolve(credentialDir()))) return null;
  try { return { mime: row.mime, bytes: fs.readFileSync(abs) }; } catch { return null; }
}

/** A PERSON's decision. Rotates every session of the account (privilege change); on 'verified' the expert gets an inactive on-call row. */
export type VerifyDecision = 'verified' | 'declined' | 'more_info';
/** `toHim`: what he reads when more is needed or the answer is no (F195). The note is for the staff. */
export async function decideVerification(staff: { accountId: string; role: string }, accountId: string, decision: VerifyDecision, note: string, seen: string, toHim = '')
  : Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!['moderator', 'admin'].includes(staff.role)) return { ok: false, reason: 'forbidden' };
  if (!note.trim() || note.length > 300) return { ok: false, reason: 'note_required' };
  const his = toHim.trim() || null;
  if ((his?.length ?? 0) > 300 || (!his && decision !== 'verified')) return { ok: false, reason: 'words_required' };
  const op = getPool('operational');
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    const acc = (await client.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1 FOR UPDATE`, [accountId])).rows[0];
    if (!acc || acc.role !== 'expert') { await client.query('ROLLBACK'); return { ok: false, reason: 'not_expert' }; }
    // F195: only somebody who waits for an answer gets one. Taking the role from a verified professional is for an admin (PR-47)
    if (acc.expert_status !== 'pending' || !(await client.query('SELECT 1 FROM operational.expert_profiles WHERE account_id = $1 AND submitted_at IS NOT NULL', [accountId])).rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'gone' }; }
    // PR-04: his second look is never answered by the one who said no
    if ((await client.query(`SELECT 1 FROM ${OPEN_LOOK} WHERE l.account_id = $1 AND l.closed_at IS NULL AND d.decided_by = $2`, [accountId, staff.accountId])).rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'own_decision' }; }
    // F167: only what the moderator read can be approved. If he changed a detail or a paper since, nobody has checked it
    if (decision === 'verified' && (await client.query(`SELECT ${FILE_AS_OF} AS seen FROM operational.expert_profiles p WHERE p.account_id = $1`, [accountId])).rows[0]?.seen !== seen) { await client.query('ROLLBACK'); return { ok: false, reason: 'changed' }; }
    await client.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note, to_him) VALUES ($1, $2, $3, $4, $5)`, [accountId, staff.accountId, decision, note.trim(), his]);
    await client.query('UPDATE operational.verification_second_looks SET closed_at = now() WHERE account_id = $1 AND closed_at IS NULL', [accountId]);
    // more is needed: he still waits, and leaves the list until he sends it in again. Nothing he may open changes, so he stays signed in
    if (decision === 'more_info') await client.query('UPDATE operational.expert_profiles SET submitted_at = NULL WHERE account_id = $1', [accountId]);
    else await client.query(`UPDATE operational.accounts SET expert_status = $2 WHERE id = $1`, [accountId, decision]);
    if (decision !== 'more_info') await client.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]); // sessions rotate on any privilege change (§2)
    if (decision === 'verified') await client.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, false) ON CONFLICT (account_id) DO NOTHING`, [accountId]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(staff.accountId, decision === 'verified' ? 'expert.verified' : decision === 'declined' ? 'expert.declined' : 'expert.more_asked', { accountId, reason: note.trim().slice(0, 200) });
  void notify(accountId, 'System', decision === 'verified' ? lines.verified() : decision === 'declined' ? lines.declined() : lines.moreAsked(), null, 'expert_file');
  return { ok: true };
}

/** A22/A23 — what MEMBERS may see of an expert: handle, profession, languages, the outlined badge. His real name, council and number only after his yes and a person's check (F346, pro-name.ts).
 *  All of them, by name (L823): the page and search have only this list, so a man cut from its end could never be found. Each is let in by a person, so it stays short. */
export async function listVerifiedExperts() {
  const { rows } = await getPool('operational').query(
    `SELECT a.handle, p.profession, p.languages, p.bio, p.how, p.session_modes, p.topics, p.says_man, CASE WHEN p.name_checked_at IS NOT NULL THEN json_build_object('name', p.real_name, 'council', p.council, 'number', p.registration_shown) END AS real, COALESCE(p.announced_at > now() - make_interval(days => ${NEW_DAYS}), false) AS is_new FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL AND ${openToMen('a.id')} ORDER BY lower(a.handle), a.handle`); // L829: small and capital letters together
  return rows.map((r) => ({ handle: r.handle, profession: r.profession, languages: r.languages as string[], bio: r.bio as string | null, how: r.how as string | null, modes: r.session_modes as string[], topics: topicWords(r.topics), isNew: r.is_new === true, verified: true, real: r.real as { name: string; council: string; number: string } | null, man: r.says_man as boolean }));
}

/** N110 (F386): one card at its own address, which can leave the app. So never his real name, council or number, though a man may see them in the list. */
export async function publicPro(handle: string): Promise<{ handle: string; profession: string; languages: string[]; topics: string[]; modes: string[]; bio: string | null } | null> {
  const p = (await listVerifiedExperts()).find((e) => e.handle.toLowerCase() === handle.toLowerCase());
  return p ? { handle: p.handle, profession: p.profession, languages: p.languages, topics: p.topics, modes: p.modes, bio: p.bio } : null;
}

/** N107 (F176): "New here" beside his name for this long, if he said yes. Stand-in, for the operator */
export const NEW_DAYS = 30;
/** null: he has not answered yet. undefined: he is not a checked professional */
export async function announceChoice(me: string): Promise<boolean | null | undefined> {
  return (await getPool('operational').query(`SELECT p.announce FROM operational.expert_profiles p JOIN operational.accounts a ON a.id = p.account_id WHERE a.id = $1 AND a.role = 'expert' AND a.expert_status = 'verified'`, [me])).rows[0]?.announce;
}
/** The 30 days run from his first yes: saying it again never starts them over. */
export async function setAnnounce(me: string, on: boolean): Promise<boolean> {
  const r = await getPool('operational').query(
    `UPDATE operational.expert_profiles p SET announce = $2, announced_at = CASE WHEN $2 THEN COALESCE(p.announced_at, now()) END
       FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND a.role = 'expert' AND a.expert_status = 'verified'`, [me, on]);
  if (r.rowCount) await auditEvent(me, 'expert.announce_set', { on });
  return r.rowCount === 1;
}

/** N49 (F167): what he may change himself after he was checked. Never his profession, his registration or his handle. */
export const EXPERT_LANGUAGES = ['English', 'isiZulu', 'isiXhosa', 'Sesotho', 'Afrikaans', 'Setswana'] as const; // the list on E1
/** F344: what he can help with, in the order men see it. Only from the list; never guessed from his profession */
export const TOPICS = topicCfg.topics, MOST_TOPICS = topicCfg.most;
export const topicWords = (ids: string[]): string[] => TOPICS.filter((t) => ids.includes(t.id)).map((t) => t.label);
export const OWN_WORDS = 300;
export interface OwnProfile { bio: string; how: string; languages: string[]; modes: string[]; topics: string[] }
/** words that would take a man out of the app: a number, a link, an address, a handle elsewhere */
export const leadsOut = (t: string): boolean => /(?:\d[\s().-]?){7,}|https?:|www\.|\S@\S|(?:^|\s)@\w|\b[\w-]+\.(?:co\.za|com|org|net|africa|me)\b|whats\s?app|telegram/i.test(t);
export async function ownProfile(me: string): Promise<(OwnProfile & { profession: string }) | null> {
  const r = (await getPool('operational').query(`SELECT profession, languages, bio, how, session_modes, topics FROM operational.expert_profiles WHERE account_id = $1`, [me])).rows[0];
  return r ? { profession: r.profession, languages: r.languages, bio: r.bio ?? '', how: r.how ?? '', modes: r.session_modes, topics: r.topics } : null;
}
export async function saveOwnProfile(me: string, p: OwnProfile): Promise<{ ok: true } | { ok: false; reason: 'leads_out' | 'too_long' | 'pick_one' | 'topics' | 'not_verified' }> {
  const bio = p.bio.trim(), how = p.how.trim();
  const languages = EXPERT_LANGUAGES.filter((l) => p.languages.includes(l)), modes = ['Call', 'Video', 'Text'].filter((m) => p.modes.includes(m));
  if (bio.length > OWN_WORDS || how.length > OWN_WORDS) return { ok: false, reason: 'too_long' };
  if (leadsOut(bio) || leadsOut(how)) return { ok: false, reason: 'leads_out' };
  const topics = TOPICS.map((t) => t.id).filter((t) => p.topics.includes(t));
  if (topics.length > MOST_TOPICS || p.topics.some((t) => !topics.includes(t))) return { ok: false, reason: 'topics' };
  if (!languages.length || !modes.length) return { ok: false, reason: 'pick_one' };
  const r = await getPool('operational').query(
    `UPDATE operational.expert_profiles p SET bio = NULLIF($2, ''), how = NULLIF($3, ''), languages = $4, session_modes = $5, topics = $6, updated_at = now()
       FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND a.role = 'expert' AND a.expert_status = 'verified'`, [me, bio, how, languages, modes, topics]);
  if (!r.rowCount) return { ok: false, reason: 'not_verified' };
  await auditEvent(me, 'expert.words_saved', {}); // never the words
  return { ok: true };
}

