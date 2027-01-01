import { signupClosed } from './data-mode';
import type pg from 'pg';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { getPool } from './db';
import { env } from './env';
import { auditEvent } from './audit';
import { onceRef } from './once-ref';
import { createSession, MAX_PASSPHRASE } from './auth';
import { ACK_PURPOSES, SWITCH_PURPOSES, ONCE_PURPOSES, ALL_PURPOSES, wordings, type Purpose } from './consent-wording';

/**
 * Pseudonymous identity + consent (Gate 0.4 as revised; Data-Lifecycle types 1 & 3).
 * No real name, no phone, no email required. Five one-time recovery codes, shown once,
 * stored only as argon2id hashes. Consent is append-only history.
 */
import { HANDLE_RE } from './handle';
export { canonicalHandle } from './handle';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L lookalikes

function newRecoveryCode(): string {
  const bytes = randomBytes(16);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-');
}
const normaliseCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

export type SignUpResult =
  | { ok: true; accountId: string; handle: string; sessionId: string; recoveryCodes: string[] }
  | { ok: false; reason: 'bad_handle' | 'weak_passphrase' | 'long_passphrase' | 'attestation_required' | 'special_consent_required' | 'handle_taken' | 'signup_closed' };

export async function signUp(input: {
  handle: string;
  passphrase: string;
  role: 'member' | 'expert';
  acks: boolean[];
  consents: boolean[];
}): Promise<SignUpResult> {
  if (signupClosed()) return { ok: false, reason: 'signup_closed' }; // L821: a second lock behind the route's
  if (!HANDLE_RE.test(input.handle)) return { ok: false, reason: 'bad_handle' };
  if (input.passphrase.length < 8) return { ok: false, reason: 'weak_passphrase' };
  if (input.passphrase.length > MAX_PASSPHRASE) return { ok: false, reason: 'long_passphrase' };
  // AGE_POLICY gate: under 18_PLUS the 18+ attestation is mandatory. (INCLUDE_16_17 would
  // need the competent-person path — not enabled; it needs counsel sign-off first.)
  if (env().AGE_POLICY !== '18_PLUS') throw new Error('AGE_POLICY INCLUDE_16_17 path is not enabled');
  if (input.acks[0] !== true || input.acks[1] !== true) return { ok: false, reason: 'attestation_required' };
  if (input.acks[2] !== true) return { ok: false, reason: 'special_consent_required' };

  const passHash = await argon2.hash(input.passphrase, { type: argon2.argon2id });
  const codes = Array.from({ length: 5 }, newRecoveryCode);
  const codeHashes = await Promise.all(codes.map((c) => argon2.hash(normaliseCode(c), { type: argon2.argon2id })));
  const sessionId = randomBytes(32).toString('base64url');
  const w = wordings();

  const client = await getPool('operational').connect();
  let accountId: string;
  try {
    await client.query('BEGIN');
    const acc = await client.query(
      `INSERT INTO operational.accounts (handle, pass_hash, role, expert_status)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [input.handle, passHash, input.role, input.role === 'expert' ? 'pending' : 'none']
    );
    accountId = acc.rows[0].id;
    for (const h of codeHashes) {
      await client.query('INSERT INTO operational.recovery_codes (account_id, code_hash) VALUES ($1, $2)', [accountId, h]);
    }
    const grants: [Purpose, boolean][] = [
      ...ACK_PURPOSES.map((p, i) => [p, input.acks[i] === true] as [Purpose, boolean]),
      ...SWITCH_PURPOSES.map((p, i) => [p, input.consents[i] === true] as [Purpose, boolean])
    ];
    for (const [purpose, granted] of grants) {
      const word = w.get(purpose)!;
      await client.query(
        `INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`,
        [word.version, purpose, word.wording]
      );
      await client.query(
        `INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, $2, $3, $4)`,
        [accountId, purpose, granted, word.version]
      );
    }
    await client.query('INSERT INTO operational.profiles (account_id) VALUES ($1)', [accountId]);
    await client.query('INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, $3)', [
      sessionId, accountId, new Date(Date.now() + SESSION_TTL_MS)
    ]);
    await client.query('COMMIT');
    // audit AFTER commit: events only — purpose + granted, never content
    for (const [purpose, granted] of grants) await auditEvent(accountId, 'consent.changed', { purpose, granted });
    await auditEvent(accountId, 'account.created', { role: input.role });
  } catch (e: unknown) {
    await client.query('ROLLBACK').catch(() => {});
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'handle_taken' };
    throw e;
  } finally {
    client.release();
  }
  return { ok: true, accountId, handle: input.handle, sessionId, recoveryCodes: codes };
}

const MAX_QUEUED_SECONDS = 366 * 24 * 3600;
/**
 * Record one answer (append-only). SG2, for an answer that comes from his phone:
 *   clientRef      — one answer is one record: a copy sent again after a lost reply writes nothing;
 *   queuedSeconds  — how long it waited on the phone; captured_at is when he gave it, `at` is when we got it;
 *   wordingVersion — the words his phone showed. Kept if we published them for this purpose; otherwise our words of today
 *                    with a note that his phone's were not known (never a claim that he saw these).
 * A late YES never undoes a NO he gave after it. A NO always takes effect. A YES whose time is not known, or too old to be true, never turns a
 * switch on: it may lie before a no, or before he joined (the handle can have been somebody else's). His phone tells him which switch is still
 * off, so he can say it again. A NO like that is dated when we got it, and says so.
 * `also` (F70): something that must be saved with the answer or not at all; it runs in the same transaction.
 */
export async function recordConsent(accountId: string, purpose: string, granted: boolean, phone: { clientRef?: string; queuedSeconds?: number; ageUnknown?: boolean; wordingVersion?: string } = {}, also?: (client: pg.PoolClient) => Promise<unknown>): Promise<void> {
  if (!(ALL_PURPOSES as readonly string[]).includes(purpose)) throw new Error(`unknown consent purpose: ${purpose}`);
  const word = wordings().get(purpose as Purpose)!;
  const queued = phone.queuedSeconds;
  const unknown = queued === undefined ? phone.ageUnknown === true : queued > MAX_QUEUED_SECONDS; // not known, or it cannot be true
  const waited = unknown ? 0 : queued ?? 0;
  const client = await getPool('operational').connect();
  let stored = false;
  try {
    await client.query('BEGIN');
    // one answer at a time per man, so two copies, or a yes and a no, arriving together are decided in order
    await client.query(`SELECT 1 FROM operational.accounts WHERE id = $1 FOR NO KEY UPDATE`, [accountId]);
    await client.query(
      `INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`,
      [word.version, purpose, word.wording]
    );
    const shown = phone.wordingVersion;
    const known = shown === undefined || shown === word.version
      || Boolean((await client.query(`SELECT 1 FROM operational.consent_wordings WHERE version = $1 AND purpose = $2`, [shown, purpose])).rowCount);
    const kept = queued !== undefined || unknown;
    const notes = [!kept ? '' : unknown ? 'queued on device, wait not known' : `queued on device ${queued}s`, known ? '' : 'words on his phone not known'].filter(Boolean).join('; ');
    const r = await client.query(
      `INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version, captured_at, source, derived_from, client_ref)
       SELECT $1, $2, $3, $4, now() - make_interval(secs => $5), $6, $7, $8
        WHERE NOT ($3 AND ($9 OR EXISTS (SELECT 1 FROM operational.consent_records c
                WHERE c.account_id = $1 AND c.purpose = $2 AND NOT c.granted AND c.captured_at > now() - make_interval(secs => $5))))
       ON CONFLICT (account_id, client_ref) WHERE client_ref IS NOT NULL DO NOTHING`,
      [accountId, purpose, granted, known && shown ? shown : word.version, waited, kept ? 'offline_queue' : 'app', notes || null, phone.clientRef ?? null, unknown]
    );
    if (also) await also(client);
    await client.query('COMMIT');
    stored = Boolean(r.rowCount);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  if (stored) await auditEvent(accountId, 'consent.changed', { purpose, granted });
}

/** Has he said no to this after that moment? */
export async function saidNoSince(accountId: string, purpose: Purpose, at: Date, but?: string): Promise<boolean> {
  return Boolean((await getPool('operational').query('SELECT 1 FROM operational.consent_records WHERE account_id = $1 AND purpose = $2 AND NOT granted AND captured_at > $3 AND client_ref IS DISTINCT FROM $4::uuid LIMIT 1', [accountId, purpose, at.toISOString(), but ?? null])).rowCount);
}

/**
 * L133 (N2): a Yes asked in the moment, for ONE request, identified by the request's own clientRef (required). At most
 * one row per answer: one per (account, request), and one more for each time he was asked again because of a no of his in between, enforced by a unique index (migration 0030) so the in-app attempt and the queue flush
 * racing with the same request still write one. captured_at is when he said Yes (the phone's tap time, bounded: not in the future, not older than a phone may keep it),
 * not when a kept copy finally arrived. A time we can't use is not made up: it is dated when it came, and `source` says so. Returns whether a row was written (the audit event only then).
 */
export async function recordOnceConsent(accountId: string, purpose: 'crisis_request_once', ref: string, askedAt: Date | null, ageUnknown = false, shown?: string): Promise<boolean> {
  const word = wordings().get(purpose)!, key = onceRef(accountId, ref); // never the request's own reference: the ticket has that
  const op = getPool('operational');
  await op.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`, [word.version, purpose, word.wording]);
  const ago = askedAt === null ? 0 : Date.now() - askedAt.getTime(), unknown = ageUnknown || ago < 0 || ago > (MAX_QUEUED_SECONDS + 60) * 1000; // a minute: his wait was read a moment before this
  const at = unknown || !askedAt ? new Date() : askedAt;
  // as recordConsent: the words his phone showed, if we published them; else ours of today, and the record says that his are not known
  const known = shown !== undefined && (shown === word.version || Boolean((await op.query(`SELECT 1 FROM operational.consent_wordings WHERE version = $1 AND purpose = $2`, [shown, purpose])).rowCount));
  // One whose time nobody knows counts from when it came, as the server takes it: an old one sent again after a later no is written down once more, since it is relied on once more.
  // the no that lies between his last yes to this request and this one, if there is one: it keeps the two apart, however often either is sent
  const no = (await op.query(
    `SELECT n.id FROM operational.consent_records n WHERE n.account_id = $1 AND n.purpose = 'crisis_features' AND NOT n.granted AND n.captured_at <= $3
        AND n.captured_at > (SELECT max(y.captured_at) FROM operational.consent_records y WHERE y.account_id = $1 AND y.purpose = $2 AND split_part(y.derived_from, '#', 1) = ANY($4::text[]))
      ORDER BY n.captured_at DESC, n.id DESC LIMIT 1`, [accountId, purpose, at.toISOString(), [key, ref]])).rows[0]?.id, mark = no === undefined ? '' : `#${no}`;
  const { rowCount } = await op.query(
    `INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version, captured_at, derived_from, source)
     SELECT $1, $2, true, $3, $4, $5, $6 WHERE NOT EXISTS (SELECT 1 FROM operational.consent_records WHERE account_id = $1 AND purpose = $2 AND derived_from = $7)
     ON CONFLICT (account_id, purpose, derived_from) WHERE purpose = 'crisis_request_once' AND derived_from IS NOT NULL DO NOTHING`,
    [accountId, purpose, known ? shown : word.version, at.toISOString(), key + mark, `asked-in-the-moment${known ? '' : ', words on his phone not known'}${unknown ? ', time not known' : ''}`, ref + mark] // $7: one written down before the eighteenth review
  );
  if (rowCount) await auditEvent(accountId, 'consent.changed', { purpose, granted: true, once: true });
  return Boolean(rowCount);
}

/** Current state per purpose. A once-only Yes (L133) is never a standing consent, so it is not part of this view. */
export async function currentConsents(accountId: string): Promise<Record<string, boolean>> {
  const { rows } = await getPool('operational').query(
    `SELECT DISTINCT ON (purpose) purpose, granted FROM operational.consent_records
      WHERE account_id = $1 AND purpose <> ALL($2::text[]) ORDER BY purpose, id DESC`,
    [accountId, [...ONCE_PURPOSES]]
  );
  return Object.fromEntries(rows.map((r) => [r.purpose, r.granted]));
}

/**
 * L709 (s11(2)(b)): his LATEST special_info_feelings record — the current grant state, the wording version he actually
 * agreed to (the s11 proof, from his own row, not the current copy hash), and when. Drives the privacy-centre control
 * that lets him see, withdraw and give this special-information consent again. null when he has no such record.
 */
export async function feelingsConsent(accountId: string): Promise<{ granted: boolean; wordingVersion: string; at: string } | null> {
  const { rows } = await getPool('operational').query(
    `SELECT granted, wording_version AS "wordingVersion", at
       FROM operational.consent_records WHERE account_id = $1 AND purpose = 'special_info_feelings' ORDER BY id DESC LIMIT 1`,
    [accountId]
  );
  return rows[0] ? { granted: rows[0].granted, wordingVersion: rows[0].wordingVersion, at: new Date(rows[0].at).toISOString() } : null;
}

/** Withdrawal propagates because every health-data path asks THIS, live, every time. */
export async function hasConsent(accountId: string, purpose: Purpose): Promise<boolean> {
  const { rows } = await getPool('operational').query(
    `SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = $2 ORDER BY id DESC LIMIT 1`,
    [accountId, purpose]
  );
  return rows.length > 0 && rows[0].granted === true;
}

export async function recoverWithCode(input: { handle: string; code: string; newPassphrase: string }): Promise<{ ok: true; remaining: number; accountId: string; sessionId: string } | { ok: false }> {
  if (input.newPassphrase.length < 8 || input.newPassphrase.length > MAX_PASSPHRASE) return { ok: false }; // before his code is used
  const op = getPool('operational');
  const acc = await op.query('SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)', [input.handle]);
  if (!acc.rows.length) {
    await argon2.hash(input.code); // constant-ish time
    return { ok: false };
  }
  const accountId: string = acc.rows[0].id;
  const codes = await op.query('SELECT id, code_hash FROM operational.recovery_codes WHERE account_id = $1 AND used_at IS NULL', [accountId]);
  let matched: string | null = null;
  for (const c of codes.rows) {
    if (await argon2.verify(c.code_hash, normaliseCode(input.code))) { matched = c.id; break; }
  }
  if (!matched) {
    await auditEvent(accountId, 'auth.recovery_failed', {});
    return { ok: false };
  }
  // F297: the code, the passphrase and the old sign-ins together, or none of them. In steps, a fault after the first used up his code and left his
  // passphrase as it was: with his last code he was locked out for good
  const passHash = await argon2.hash(input.newPassphrase, { type: argon2.argon2id });
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    const burned = await client.query('UPDATE operational.recovery_codes SET used_at = now() WHERE id = $1 AND used_at IS NULL', [matched]);
    if (!burned.rowCount) { await client.query('ROLLBACK'); return { ok: false }; } // lost a race: the code was just used
    await client.query('UPDATE operational.accounts SET pass_hash = $2 WHERE id = $1', [accountId, passHash]);
    await client.query('DELETE FROM operational.sessions WHERE account_id = $1', [accountId]); // revoke everything
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(accountId, 'auth.recovered', {});
  // he proved possession of a code: every old session is dead, this fresh one is his
  const sessionId = await createSession(accountId);
  return { ok: true, remaining: codes.rows.length - 1, accountId, sessionId };
}

/** Replace every unused code with five new ones, shown once (Gate 0.4: prompted when he is down to one). */
export async function regenerateRecoveryCodes(accountId: string): Promise<string[]> {
  const codes = Array.from({ length: 5 }, newRecoveryCode);
  const hashes = await Promise.all(codes.map((c) => argon2.hash(normaliseCode(c), { type: argon2.argon2id })));
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM operational.recovery_codes WHERE account_id = $1', [accountId]);
    for (const h of hashes) await client.query('INSERT INTO operational.recovery_codes (account_id, code_hash) VALUES ($1, $2)', [accountId, h]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(accountId, 'auth.recovery_codes_regenerated', {});
  return codes;
}

export async function saveAvatarRecipe(accountId: string, recipe: Record<string, number>): Promise<void> {
  await getPool('operational').query(
    `UPDATE operational.profiles SET avatar_recipe = $2, updated_at = now() WHERE account_id = $1`,
    [accountId, JSON.stringify(recipe)]
  );
}
