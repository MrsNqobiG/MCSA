import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { encryptField, decryptField } from './crypto';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { beforeDecrypt } from './decrypt-guard';

/**
 * M3 — experts (E1–E3 + human verification). OPERATIONAL store only.
 *
 * Rules this module keeps (CLAUDE.md §2/§4; staff-trust addendum v1):
 *  - the registration number is stored encrypted and is NEVER returned by a member-visible
 *    function (`listVerifiedExperts` selects handle, profession, languages, their own words and the ways they offer — nothing else);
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

export type ProfileInput = { profession: string; years: string; registration: string; languages: string[] };

/**
 * L1147: what a person checked stays as they checked it. The account's row is held while its details or papers change, and a verified account
 * can change neither; decideVerification holds the same row, so a change and a decision can't pass each other.
 */
async function whileUnchecked<T>(accountId: string, change: (c: PoolClient) => Promise<T>): Promise<T | { ok: false; reason: string }> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    const acc = (await client.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1 FOR UPDATE`, [accountId])).rows[0];
    const no = !acc || acc.role !== 'expert' ? 'not_expert' : acc.expert_status === 'verified' ? 'already_verified' : null;
    if (no) { await client.query('ROLLBACK'); return { ok: false, reason: no }; }
    const done = await change(client);
    await client.query('COMMIT');
    return done;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
/** Changes whenever the details or a paper do: the reviewer's page carries it, and the decision must match it. */
const SEEN = `md5(p.updated_at::text || coalesce((SELECT string_agg(c.id::text, ',' ORDER BY c.kind) FROM operational.expert_credentials c WHERE c.account_id = p.account_id), ''))`;

export async function saveProfile(accountId: string, p: ProfileInput): Promise<{ ok: true } | { ok: false; reason: string }> {
  const res = await whileUnchecked(accountId, async (op) => { await op.query(
    `INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages, registration_number_enc, updated_at)
     VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (account_id) DO UPDATE SET profession = EXCLUDED.profession, years_band = EXCLUDED.years_band, languages = EXCLUDED.languages,
       registration_number_enc = EXCLUDED.registration_number_enc, updated_at = now()`,
    [accountId, p.profession, p.years, p.languages, p.registration ? encryptField(p.registration) : null]
  ); return { ok: true as const }; });
  if (res.ok) await auditEvent(accountId, 'expert.profile_saved', {}); // never the values
  return res;
}

/** F231 (s24): his papers on the disk; the database rows go with his account, the files do not. Throws when the disk refuses. */
export const forgetPapers = (accountId: string): void => fs.rmSync(path.join(credentialDir(), accountId), { recursive: true, force: true });

export async function addCredential(accountId: string, kind: CredentialKind, originalName: string, buf: Buffer)
  : Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  if (!(CREDENTIAL_KINDS as readonly string[]).includes(kind)) return { ok: false, reason: 'bad_kind' };
  if (buf.length === 0 || buf.length > MAX_CREDENTIAL_BYTES) return { ok: false, reason: 'bad_size' };
  const ext = (originalName.split('.').pop() ?? '').toLowerCase();
  const claimed = MIME_BY_EXT[ext];
  const actual = sniff(buf);
  if (!claimed || !actual || claimed !== actual) return { ok: false, reason: 'bad_type' };
  const id = randomUUID();
  const rel = path.join(accountId, `${id}.${ext === 'jpeg' ? 'jpg' : ext}`);
  const abs = path.join(credentialDir(), rel);
  const sha256 = createHash('sha256').update(buf).digest('hex');
  let prev: { storage_path: string } | undefined;
  const res = await whileUnchecked(accountId, async (op) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf, { mode: 0o600 });
  // one current document per kind: the previous row (and file) is replaced, never silently kept twice
  prev = (await op.query(`SELECT storage_path FROM operational.expert_credentials WHERE account_id = $1 AND kind = $2`, [accountId, kind])).rows[0];
  await op.query(
    `INSERT INTO operational.expert_credentials (id, account_id, kind, original_name, mime, bytes, sha256, storage_path)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (account_id, kind) DO UPDATE SET id = EXCLUDED.id, original_name = EXCLUDED.original_name, mime = EXCLUDED.mime,
       bytes = EXCLUDED.bytes, sha256 = EXCLUDED.sha256, storage_path = EXCLUDED.storage_path, uploaded_at = now()`,
    [id, accountId, kind, originalName.slice(0, 200), actual, buf.length, sha256, rel]
  );
  return { ok: true as const, id };
  }).catch((e) => { fs.rmSync(abs, { force: true }); throw e; });
  if (!res.ok) return res;
  if (prev?.storage_path && prev.storage_path !== rel) { try { fs.unlinkSync(path.join(credentialDir(), prev.storage_path)); } catch { /* already gone */ } }
  await auditEvent(accountId, 'expert.credential_uploaded', { kind, bytes: buf.length }); // never the name
  return { ok: true, id };
}

/** "Submit for review": all three documents must be attached. Status stays pending (it already is). */
export async function submitForReview(accountId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const n = (await op.query(`SELECT count(*)::int n FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows[0].n;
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
  const docs = (await op.query(`SELECT kind FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows.map((r) => r.kind as CredentialKind);
  const last = (await op.query(`SELECT decision, decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at DESC LIMIT 1`, [accountId])).rows[0] ?? null;
  return { status: acc.expert_status as 'none' | 'pending' | 'verified' | 'declined', hasProfile: !!prof, submittedAt: prof?.submitted_at ?? null, attached: docs, decidedAt: last?.decided_at ?? null };
}

const ON_LIST = `a.role = 'expert' AND a.expert_status IN ('pending', 'declined') AND p.submitted_at IS NOT NULL`;
/** L794: everyone on that list, however many it shows. */
export async function pendingExpertCount(): Promise<number> {
  return (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id WHERE ${ON_LIST}`)).rows[0].n;
}

/** L794: those waiting come first: a declined man stays on the list, and must never push a new one off it. For the verification staff page: who is waiting, with a profile summary and the documents' metadata. Nothing is decrypted here (L362): the verifier reveals one registration number at a time with revealRegistration(). */
export async function pendingExperts() {
  const op = getPool('operational');
  const rows = (await op.query(
    `SELECT a.id, a.handle, a.expert_status, p.profession, p.years_band, p.languages, p.registration_number_enc, p.submitted_at, ${SEEN} AS seen
       FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE ${ON_LIST}
      ORDER BY (a.expert_status = 'pending') DESC, p.submitted_at LIMIT 50`)).rows;
  const out = [];
  for (const r of rows) {
    const docs = (await op.query(`SELECT id, kind, mime, bytes, uploaded_at FROM operational.expert_credentials WHERE account_id = $1 ORDER BY kind`, [r.id])).rows;
    out.push({ accountId: r.id, handle: r.handle, status: r.expert_status, profession: r.profession, years: r.years_band, languages: r.languages,
      hasRegistration: r.registration_number_enc != null, submittedAt: r.submitted_at, seen: r.seen as string, documents: docs }); // L362: nothing decrypted here
  }
  return out;
}

/** Streams one credential file to verification staff. The caller has already authorised and audits the read. */
/**
 * L362 — the verifier reveals ONE expert's registration number (to phone the council), through the decryption guard:
 * logged before the answer with the queue's reason, counted in the same per-account rate as help-request reads (a hold
 * stops it), refused during a lockdown (no break-glass: this is not the care path). Only verification staff, only an
 * expert waiting for review.
 */
export async function revealRegistration(staff: { accountId: string; role: string }, accountId: string, why: string): Promise<{ ok: true; registration: string } | { ok: false; reason: 'forbidden' | 'reason_required' | 'not_found' | 'held' | 'lockdown' | 'unavailable' }> {
  if (staff.role !== 'moderator' && staff.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const reason = (why ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  if (!/^[0-9a-f-]{36}$/i.test(accountId)) return { ok: false, reason: 'not_found' };
  const row = (await getPool('operational').query(
    `SELECT p.registration_number_enc FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE a.id = $1 AND a.role = 'expert' AND a.expert_status IN ('pending', 'declined') AND p.submitted_at IS NOT NULL`, [accountId])).rows[0];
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
export async function decideVerification(staff: { accountId: string; role: string }, accountId: string, decision: 'verified' | 'declined', note: string, seen?: string)
  : Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!['moderator', 'admin'].includes(staff.role)) return { ok: false, reason: 'forbidden' };
  if (!note.trim() || note.length > 300) return { ok: false, reason: 'note_required' };
  const op = getPool('operational');
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    const acc = (await client.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1 FOR UPDATE`, [accountId])).rows[0];
    if (!acc || acc.role !== 'expert') { await client.query('ROLLBACK'); return { ok: false, reason: 'not_expert' }; }
    if (seen !== undefined && !(await client.query(`SELECT 1 FROM operational.expert_profiles p WHERE p.account_id = $1 AND p.submitted_at IS NOT NULL AND ${SEEN} = $2`, [accountId, seen])).rowCount) {
      await client.query('ROLLBACK'); return { ok: false, reason: 'changed' }; // L1147: not what the reviewer had on the page
    }
    await client.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note) VALUES ($1, $2, $3, $4)`, [accountId, staff.accountId, decision, note.trim()]);
    await client.query(`UPDATE operational.accounts SET expert_status = $2 WHERE id = $1`, [accountId, decision]);
    await client.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]); // sessions rotate on any privilege change (§2)
    if (decision === 'verified') await client.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, false) ON CONFLICT (account_id) DO NOTHING`, [accountId]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(staff.accountId, decision === 'verified' ? 'expert.verified' : 'expert.declined', { accountId, reason: note.trim().slice(0, 200) });
  void notify(accountId, 'System', decision === 'verified' ? lines.verified() : lines.declined(), null, 'expert_file');
  return { ok: true };
}

/** N49 (L1148): what a verified professional may change about what men see. The parts a person checked are not among them (L1147). */
export const EXPERT_LANGUAGES = ['English', 'isiZulu', 'isiXhosa', 'Sesotho', 'Afrikaans', 'Setswana'] as const; // E1's own list
export type Shown = { how: string; languages: string[]; modes: string[] };
export type ShownWhy = 'language' | 'mode' | 'long' | 'contact' | 'not_verified';
const CONTACT = /(?:\d[ ().-]?){7,}|@|https?:|www\.|\b[a-z0-9-]+\.(?:co|com|org|net|me|za|link|app)\b/i;
export async function shownProfile(accountId: string): Promise<(Shown & { profession: string }) | null> {
  const r = (await getPool('operational').query(`SELECT profession, coalesce(how_i_work, '') AS how, languages, modes FROM operational.expert_profiles WHERE account_id = $1`, [accountId])).rows[0];
  return r ?? null;
}
export async function saveShown(accountId: string, s: Shown): Promise<{ ok: true } | { ok: false; reason: ShownWhy }> {
  const how = s.how.replace(/\r\n/g, '\n').trim(), now = await shownProfile(accountId), modes = ['Call', 'Video', 'Text'].filter((m) => s.modes.includes(m));
  const languages = [...new Set([...EXPERT_LANGUAGES, ...(now?.languages ?? [])])].filter((l) => s.languages.includes(l));
  const no: ShownWhy | null = !languages.length ? 'language' : !modes.length ? 'mode' : how.length > 400 ? 'long' : CONTACT.test(how) ? 'contact' : null;
  if (no) return { ok: false, reason: no };
  const r = await getPool('operational').query(
    `UPDATE operational.expert_profiles p SET how_i_work = $2, languages = $3, modes = $4, updated_at = now() FROM operational.accounts a
      WHERE p.account_id = $1 AND a.id = p.account_id AND a.role = 'expert' AND a.expert_status = 'verified'`, [accountId, how || null, languages, modes]);
  if (!r.rowCount) return { ok: false, reason: 'not_verified' };
  await auditEvent(accountId, 'expert.shown_saved', {}); // never the words
  return { ok: true };
}

/** A22/A23 — what MEMBERS may see of an expert: handle, profession, languages, how they work, the ways they offer, the outlined badge. Never a name, never a registration.
 *  All of them, by name (L823): the page and search have only this list, so a man cut from its end could never be found. Each is let in by a person, so it stays short. */
export async function listVerifiedExperts() {
  const { rows } = await getPool('operational').query(
    `SELECT a.handle, p.profession, p.languages, p.how_i_work AS how, p.modes FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL ORDER BY lower(a.handle), a.handle`); // L829: small and capital letters together
  return rows.map((r) => ({ handle: r.handle, profession: r.profession, languages: r.languages as string[], how: r.how as string | null, modes: r.modes as string[], verified: true }));
}
