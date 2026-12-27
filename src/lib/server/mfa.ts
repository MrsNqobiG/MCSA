import { generateSecret, generateURI, verify } from 'otplib';
import { getPool } from './db';
import { mustOpen, open, seal } from './crypto';
import { auditEvent } from './audit';
import { createSession } from './auth';

/**
 * M3.4 — multi-factor authentication for privileged roles (CLAUDE.md §2 [LOCKED]; §4: never
 * hand-rolled auth — TOTP comes from the pinned `otplib` (RFC 6238, no network; §12.3 lifted by the
 * operator, 23 Sep 2026)). The secret is field-encrypted in accounts.mfa_totp_enc. A code from a
 * time-step at or before the last accepted one is refused (replay). Nothing here logs a secret or
 * a code; the audit trail carries the event names only.
 *
 * H5 (accessibility addendum): the code field is `autocomplete="one-time-code"`; the enrolment key
 * is shown as text a person copies — codes are never dictated, and this is one more reason a
 * code-free sign-in method is still owed (proposal, after the cut-off).
 */
const STEP_SECONDS = 30;
const ISSUER = 'MCSA';
const PENDING_TTL_MS = 10 * 60 * 1000;
/** The cookie outlives the token in it, so that a man who took too long is told so, not just sent back (L942). */
export const PENDING_COOKIE_SECONDS = 60 * 60;
/** Which half-state a token is for. It is the token's row reference, so an enrolment token never opens as "passphrase accepted". */
export type PendingKind = 'sign-in' | 'enrolment';

export const stepNow = (): number => Math.floor(Date.now() / 1000 / STEP_SECONDS);

/** Roles that must carry a second factor before any staff surface opens. */
export function mfaRequiredFor(session: NonNullable<App.Locals['session']>): boolean {
  return session.role === 'moderator' || session.role === 'admin' || (session.role === 'expert' && session.expertStatus === 'verified');
}

/** A short-lived, encrypted, httpOnly token for the two half-states (passphrase accepted / enrolment started). */
export function sealPending(kind: PendingKind, payload: Record<string, unknown>): string {
  return seal('auth.mfa_pending', `mfa-pending:${kind}`, JSON.stringify({ ...payload, exp: Date.now() + PENDING_TTL_MS })).toString('base64url');
}
export function openPending<T extends { exp?: number }>(kind: PendingKind, token: string | undefined): T | null {
  if (!token) return null;
  try {
    const obj = JSON.parse(open('auth.mfa_pending', `mfa-pending:${kind}`, Buffer.from(token, 'base64url'))) as T;
    if (!obj.exp || obj.exp < Date.now()) return null;
    return obj;
  } catch { return null; }
}

/** Does he carry a second factor — a 6-digit code (TOTP) or a passkey (L74)? */
export async function hasTotp(accountId: string): Promise<boolean> {
  const { rows } = await getPool('operational').query(`SELECT mfa_totp_enc IS NOT NULL AS on FROM operational.accounts WHERE id = $1`, [accountId]);
  return rows[0]?.on === true;
}

export async function hasMfa(accountId: string): Promise<boolean> {
  // L74: a second factor is a code OR a passkey
  const { rows } = await getPool('operational').query(`SELECT (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id)) AS on FROM operational.accounts a WHERE a.id = $1`, [accountId]);
  return rows[0]?.on === true;
}

/** Start enrolment: a fresh secret (base32) and the otpauth URI. Nothing is stored until the first code proves the app holds it. */
export function beginEnrolment(handle: string): { secret: string; uri: string } {
  const secret = generateSecret();
  return { secret, uri: generateURI({ issuer: ISSUER, label: handle, secret }) };
}

/** Confirm enrolment with a first code; stores the secret encrypted, records the step, ROTATES every session, returns the new session id. */
export async function confirmEnrolment(accountId: string, secret: string, token: string): Promise<{ ok: true; sessionId: string } | { ok: false; reason: string }> {
  const r = await verify({ secret, token: token.replace(/\s+/g, ''), epochTolerance: STEP_SECONDS });
  if (!r.valid) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'enrol' }); return { ok: false, reason: 'bad_code' }; }
  const step = stepNow() + (r.delta ?? 0);
  const op = getPool('operational');
  await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2, mfa_enrolled_at = now(), mfa_last_step = $3 WHERE id = $1`, [accountId, seal('auth.totp_secret', accountId, secret), step]);
  await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]); // privilege change → rotate
  const sessionId = await createSession(accountId);
  await auditEvent(accountId, 'auth.mfa_enrolled', {});
  return { ok: true, sessionId };
}

/** Second step of sign-in: the code for an enrolled account. Refuses a replayed step. Returns a fresh session id. */
export async function completeSignIn(accountId: string, token: string): Promise<{ ok: true; sessionId: string } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const { rows } = await op.query(`SELECT id, mfa_totp_enc, mfa_last_step FROM operational.accounts WHERE id = $1`, [accountId]);
  if (!rows.length || !rows[0].mfa_totp_enc) return { ok: false, reason: 'not_enrolled' };
  try { mustOpen('auth.totp_secret', rows[0].id, rows[0].mfa_totp_enc); } catch (e) { await auditEvent(accountId, 'auth.mfa_unreadable', {}); throw e; } // our fault, so not a failed try of his: the security watch does not count it, and it costs him none of his six
  const secret = open('auth.totp_secret', rows[0].id, rows[0].mfa_totp_enc);
  const last = rows[0].mfa_last_step === null ? undefined : Number(rows[0].mfa_last_step);
  const r = await verify({ secret, token: token.replace(/\s+/g, ''), epochTolerance: STEP_SECONDS, afterTimeStep: last });
  if (!r.valid) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'signin' }); return { ok: false, reason: 'bad_code' }; }
  const step = stepNow() + (r.delta ?? 0);
  // the step advances atomically: two requests racing with the same code cannot both pass
  const upd = await op.query(`UPDATE operational.accounts SET mfa_last_step = $2 WHERE id = $1 AND (mfa_last_step IS NULL OR mfa_last_step < $2)`, [accountId, step]);
  if (!upd.rowCount) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'replay' }); return { ok: false, reason: 'bad_code' }; }
  const sessionId = await createSession(accountId);
  await auditEvent(accountId, 'auth.mfa_ok', {});
  return { ok: true, sessionId };
}
