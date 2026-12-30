import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { getPool, storeConfigured } from './db';
import { auditEvent } from './audit';
import { canonicalHandle } from './handle';
import { guardedAttempt, peek } from './ratelimit';
import { isIdle, LIMIT_SQL, type Idle } from './staff-idle';

/** the count already includes this attempt (it reserved first) — so its place is the current count */
const reservedPlace = (key: string) => peek(key);

/**
 * Minimal pseudonymous auth (Gate 0.4). Sessions: opaque CSPRNG id in an httpOnly
 * cookie, backed by operational.sessions, rotated on sign-in and privilege change.
 * Sign-up UI lands in M2 — M1 needs sign-in + server-side role checks so the expert
 * claim surface is actually authorised (UI hiding is never access control).
 */
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

export type SessionInfo = NonNullable<App.Locals['session']>;

/** Step one of sign-in: the passphrase. Says whether a second factor is enrolled; creates NO session for an enrolled account. */
export async function authenticate(handle: string, passphrase: string): Promise<{ accountId: string; handle: string; mfaEnrolled: boolean } | null> {
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT a.id, a.handle, a.pass_hash, a.role, (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id)) AS mfa FROM operational.accounts a WHERE lower(a.handle) = lower($1)`, // L74: a code OR a passkey
    [handle]
  );
  if (!rows.length) {
    await argon2.hash(passphrase); // constant-ish time: hash anyway
    return null;
  }
  const acc = rows[0];
  if (!(await argon2.verify(acc.pass_hash, passphrase))) {
    await auditEvent(acc.id, 'auth.failed', {});
    return null;
  }
  return { accountId: acc.id, handle: acc.handle, mfaEnrolled: acc.mfa === true };
}

/**
 * L112 — the passphrase step (operator decision 8 Nov 2026: "delay staff, lock members"; from the independent review).
 *  - Members, and unknown handles (so existence never shows): five failures in 15 minutes lock the handle — on the
 *    shared limiter, reserved before the check (a burst cannot get past five), refunded on success.
 *  - Staff (an account with a second factor): never locked out here — an outsider who knows an on-call expert's handle
 *    must not be able to keep him from signing in during a crisis. Recent failures only add a short delay, capped;
 *    the second factor (6 tries / 5 min, L105) stays the hard limit. Accepted by the operator: the response pattern can
 *    show which handles are staff (expert handles are public in the directory anyway).
 *  - A handle that cannot exist fails at once: no limiter key, no hash.
 */
/** F238: the longest passphrase, wherever one is set or asked for again. One he could set but not confirm would lock him out of his own rights */
export const MAX_PASSPHRASE = 200;
export const MEMBER_PASSPHRASE_TRIES = 5;
export const PASSPHRASE_WINDOW_MS = 15 * 60 * 1000;
export const STAFF_DELAY_CAP_MS = 4000;
const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
type Who = { accountId: string; handle: string; mfaEnrolled: boolean };

async function hasSecondFactor(canon: string): Promise<boolean> {
  const { rows } = await getPool('operational').query(
    `SELECT (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id)) AS mfa
       FROM operational.accounts a WHERE lower(a.handle) = $1`, [canon]);
  return rows[0]?.mfa === true;
}

export async function passphraseStep(handle: string, passphrase: string, opts: { sleep?: (ms: number) => Promise<void> } = {})
  : Promise<{ kind: 'bad' } | { kind: 'limited' } | { kind: 'ok'; who: Who }> {
  const canon = canonicalHandle(handle);
  if (!canon) return { kind: 'bad' };
  if (await hasSecondFactor(canon)) {
    // L115 (from the L112 review): each attempt RESERVES its place in the count before it waits, so a burst of
    // simultaneous guesses is delayed too (the k-th waits for its own place); a success gives its place back.
    // Never refused: the reservation limit is unreachable.
    const g = await guardedAttempt(`signin-staff:${canon}`, Number.MAX_SAFE_INTEGER, PASSPHRASE_WINDOW_MS, async () => {
      const before = (await reservedPlace(`signin-staff:${canon}`)) - 1; // attempts counted before this one
      const delay = before > 0 ? Math.min(250 * 2 ** (before - 1), STAFF_DELAY_CAP_MS) : 0;
      if (delay) await (opts.sleep ?? realSleep)(delay);
      const who = await authenticate(canon, passphrase);
      return who ? { ok: true as const, who } : { ok: false as const };
    });
    if (g.limited || !g.result.ok) return { kind: 'bad' };
    return { kind: 'ok', who: g.result.who };
  }
  const g = await guardedAttempt(`signin:${canon}`, MEMBER_PASSPHRASE_TRIES, PASSPHRASE_WINDOW_MS, async () => {
    const who = await authenticate(canon, passphrase);
    return who ? { ok: true as const, who } : { ok: false as const };
  });
  if (g.limited) return { kind: 'limited' };
  return g.result.ok ? { kind: 'ok', who: g.result.who } : { kind: 'bad' };
}

/** Passphrase-only sign-in — for accounts WITHOUT a second factor. An enrolled account gets no session here (M3.4). */
export async function signIn(handle: string, passphrase: string): Promise<string | null> {
  const who = await authenticate(handle, passphrase);
  if (!who || who.mfaEnrolled) return null;
  const id = await createSession(who.accountId);
  await auditEvent(who.accountId, 'auth.signin', {});
  return id;
}

/** Mint a fresh opaque session id (sessions rotate: a new id on every sign-in / recovery). */
export async function createSession(accountId: string): Promise<string> {
  const id = randomBytes(32).toString('base64url');
  await getPool('operational').query('INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, $3)', [
    id,
    accountId,
    new Date(Date.now() + SESSION_TTL_MS)
  ]);
  return id;
}

/** X-12: a sign-in nobody used for too long is no sign-in, wherever it is read. Reading it is not using it (staff-idle.ts `seen`). */
export const getSession = async (sessionId: string | undefined): Promise<SessionInfo | null> => (await readSession(sessionId)).session;

export async function readSession(sessionId: string | undefined): Promise<{ session: SessionInfo | null; idle: Idle | null; ended: boolean }> {
  if (!sessionId || !storeConfigured('operational')) return { session: null, idle: null, ended: false };
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT s.id, a.id AS account_id, a.handle, a.role, a.expert_status, (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id)) AS mfa,
            ${LIMIT_SQL} AS idle_limit, extract(epoch FROM now() - s.seen_at)::float8 AS quiet
       FROM operational.sessions s JOIN operational.accounts a ON a.id = s.account_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [sessionId]
  );
  if (!rows.length) return { session: null, idle: null, ended: false };
  const r = rows[0], idle: Idle = { limit: r.idle_limit, quiet: r.quiet, staff: r.role !== 'member' };
  if (isIdle(idle)) return { session: null, idle, ended: true };
  return { session: { id: r.id, accountId: r.account_id, handle: r.handle, role: r.role, expertStatus: r.expert_status ?? 'none', mfaEnrolled: r.mfa === true }, idle, ended: false };
}

export async function signOut(sessionId: string): Promise<void> {
  await getPool('operational').query('DELETE FROM operational.sessions WHERE id = $1', [sessionId]);
}
