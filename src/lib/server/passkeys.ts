import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse
} from '@simplewebauthn/server';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { getPool } from './db';
import { auditEvent } from './audit';
import { createSession } from './auth';

/**
 * L74 — passkeys (WebAuthn) for STAFF, a second factor beside the 6-digit code (operator, 1 Oct 2026:
 * dependency approved; staff only). Every cryptographic check is @simplewebauthn/server's (pinned;
 * CLAUDE.md §4: never hand-rolled auth). What this module adds is the bookkeeping the library leaves to
 * the app, each a security property with a test:
 *   - a challenge is SINGLE USE and expires in five minutes (consumed with DELETE … RETURNING);
 *   - a credential answers only for the account it belongs to;
 *   - the signature counter never goes backwards (atomic UPDATE; the library also refuses a regression);
 *   - user verification (fingerprint, face, screen lock) is REQUIRED, not just presence;
 *   - enrolling rotates every session, like TOTP enrolment (mfa.ts);
 *   - the audit log carries event names and ids only — never a key, challenge or response.
 */
export type RelyingParty = { rpID: string; origin: string; name: string };
type Purpose = 'register' | 'authenticate';

/** The relying party is this site as the browser sees it: hostname and origin of the request. */
export const relyingParty = (url: URL): RelyingParty => ({ rpID: url.hostname, origin: url.origin, name: 'MCSA' });

async function storeChallenge(accountId: string, purpose: Purpose, challenge: string): Promise<void> {
  const op = getPool('operational');
  await op.query(`DELETE FROM operational.webauthn_challenges WHERE account_id = $1 AND (purpose = $2 OR expires_at < now())`, [accountId, purpose]);
  await op.query(`INSERT INTO operational.webauthn_challenges (account_id, purpose, challenge) VALUES ($1, $2, $3)`, [accountId, purpose, challenge]);
}

/** Take the pending challenge ONCE: deleted as it is read, and only if it has not expired. */
async function consumeChallenge(accountId: string, purpose: Purpose): Promise<string | null> {
  const { rows } = await getPool('operational').query(
    `DELETE FROM operational.webauthn_challenges WHERE account_id = $1 AND purpose = $2 RETURNING challenge, expires_at > now() AS live`,
    [accountId, purpose]
  );
  const live = rows.find((r) => r.live);
  return live ? (live.challenge as string) : null;
}

async function credentialsOf(accountId: string) {
  return (await getPool('operational').query(`SELECT id, public_key, counter, transports FROM operational.webauthn_credentials WHERE account_id = $1`, [accountId])).rows as
    { id: string; public_key: Buffer; counter: string; transports: string[] }[];
}

export async function hasPasskey(accountId: string): Promise<boolean> {
  return (await credentialsOf(accountId)).length > 0;
}

export async function registrationOptions(accountId: string, handle: string, rp: RelyingParty) {
  const existing = await credentialsOf(accountId);
  const options = await generateRegistrationOptions({
    rpName: rp.name,
    rpID: rp.rpID,
    userName: handle, // his pseudonymous handle — never a real name
    attestationType: 'none',
    excludeCredentials: existing.map((c) => ({ id: c.id, transports: c.transports })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' }
  });
  await storeChallenge(accountId, 'register', options.challenge);
  return options;
}

export async function verifyRegistration(accountId: string, response: RegistrationResponseJSON, rp: RelyingParty): Promise<{ ok: true; sessionId: string } | { ok: false; reason: string }> {
  const challenge = await consumeChallenge(accountId, 'register');
  if (!challenge) return { ok: false, reason: 'expired' };
  let result;
  try {
    result = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: rp.origin, expectedRPID: rp.rpID, requireUserVerification: true });
  } catch { result = null; }
  if (!result?.verified) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'passkey_enrol' }); return { ok: false, reason: 'not_verified' }; }
  const { credential } = result.registrationInfo;
  const op = getPool('operational');
  await op.query(
    `INSERT INTO operational.webauthn_credentials (id, account_id, public_key, counter, transports) VALUES ($1, $2, $3, $4, $5)`,
    [credential.id, accountId, Buffer.from(credential.publicKey), credential.counter, credential.transports ?? []]
  );
  await op.query(`UPDATE operational.accounts SET mfa_enrolled_at = COALESCE(mfa_enrolled_at, now()) WHERE id = $1`, [accountId]);
  await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]); // privilege change → rotate
  const sessionId = await createSession(accountId);
  await auditEvent(accountId, 'auth.passkey_enrolled', {});
  return { ok: true, sessionId };
}

/** Options for the second sign-in step; null when he has no passkey. */
export async function authenticationOptions(accountId: string, rp: RelyingParty) {
  const creds = await credentialsOf(accountId);
  if (!creds.length) return null;
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    allowCredentials: creds.map((c) => ({ id: c.id, transports: c.transports })),
    userVerification: 'required'
  });
  await storeChallenge(accountId, 'authenticate', options.challenge);
  return options;
}

export async function verifyAuthentication(accountId: string, response: AuthenticationResponseJSON, rp: RelyingParty): Promise<{ ok: true; sessionId: string } | { ok: false; reason: string }> {
  const challenge = await consumeChallenge(accountId, 'authenticate');
  if (!challenge) return { ok: false, reason: 'expired' };
  const cred = (await credentialsOf(accountId)).find((c) => c.id === response.id); // HIS credential, or nothing
  if (!cred) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'passkey' }); return { ok: false, reason: 'unknown_credential' }; }
  let result;
  try {
    result = await verifyAuthenticationResponse({
      response, expectedChallenge: challenge, expectedOrigin: rp.origin, expectedRPID: rp.rpID, requireUserVerification: true,
      credential: { id: cred.id, publicKey: new Uint8Array(cred.public_key), counter: Number(cred.counter), transports: cred.transports }
    });
  } catch { result = null; }
  if (!result?.verified) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'passkey' }); return { ok: false, reason: 'not_verified' }; }
  const next = result.authenticationInfo.newCounter;
  // the counter moves forward atomically; an authenticator that always reports 0 relies on the single-use challenge instead
  const upd = await getPool('operational').query(
    `UPDATE operational.webauthn_credentials SET counter = $2, last_used_at = now() WHERE id = $1 AND account_id = $3 AND (counter < $2 OR (counter = 0 AND $2 = 0))`,
    [cred.id, next, accountId]
  );
  if (!upd.rowCount) { await auditEvent(accountId, 'auth.mfa_failed', { phase: 'passkey_counter' }); return { ok: false, reason: 'counter' }; }
  const sessionId = await createSession(accountId);
  await auditEvent(accountId, 'auth.passkey_ok', {});
  return { ok: true, sessionId };
}
