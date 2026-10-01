import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { getPool, storeConfigured } from './db';
import { auditEvent } from './audit';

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

export async function getSession(sessionId: string | undefined): Promise<SessionInfo | null> {
  if (!sessionId || !storeConfigured('operational')) return null;
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT s.id, a.id AS account_id, a.handle, a.role, a.expert_status, (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id)) AS mfa
       FROM operational.sessions s JOIN operational.accounts a ON a.id = s.account_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [sessionId]
  );
  if (!rows.length) return null;
  const r = rows[0];
  return { id: r.id, accountId: r.account_id, handle: r.handle, role: r.role, expertStatus: r.expert_status ?? 'none', mfaEnrolled: r.mfa === true };
}

export async function signOut(sessionId: string): Promise<void> {
  await getPool('operational').query('DELETE FROM operational.sessions WHERE id = $1', [sessionId]);
}
