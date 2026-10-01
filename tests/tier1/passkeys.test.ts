import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L74 — the bookkeeping around staff passkeys that the library leaves to the app (the cryptographic
 * ceremony itself is exercised for real in tests/e2e/passkeys.spec.ts with Chromium's virtual
 * authenticator). Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 passkeys SKIPPED: database not configured. Not closable on a skip.');

const RP = { rpID: 'localhost', origin: 'http://localhost:4173', name: 'MCSA' };

describe.skipIf(!HAVE_DB)('staff passkeys — server bookkeeping (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let pk: typeof import('../../src/lib/server/passkeys');
  let mfa: typeof import('../../src/lib/server/mfa');
  let auth: typeof import('../../src/lib/server/auth');
  let op: pg.Pool, au: pg.Pool;

  const join = async () => {
    const handle = 'PK_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  // a stored credential with a throwaway public key: enough for every check that happens BEFORE signature verification
  const fakeCredential = async (accountId: string) => {
    const credId = randomBytes(16).toString('base64url');
    await op.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key) VALUES ($1, $2, $3)`, [credId, accountId, randomBytes(77)]);
    return credId;
  };
  const bogus = (credId: string) => ({ id: credId, rawId: credId, type: 'public-key', response: { clientDataJSON: 'e30', authenticatorData: 'AA', signature: 'AA' }, clientExtensionResults: {} }) as never;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    pk = await import('../../src/lib/server/passkeys');
    mfa = await import('../../src/lib/server/mfa');
    auth = await import('../../src/lib/server/auth');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([op.end(), au.end()]); };
  });

  it('a challenge is single use: the second try finds none', async () => {
    const a = await join();
    const credId = await fakeCredential(a.accountId);
    expect(await pk.authenticationOptions(a.accountId, RP)).not.toBeNull();
    expect((await pk.verifyAuthentication(a.accountId, bogus(credId), RP)).ok).toBe(false); // consumed (and refused)
    expect(await pk.verifyAuthentication(a.accountId, bogus(credId), RP)).toEqual({ ok: false, reason: 'expired' });
  });

  it('an expired challenge is refused', async () => {
    const a = await join();
    const credId = await fakeCredential(a.accountId);
    await pk.authenticationOptions(a.accountId, RP);
    await op.query(`UPDATE operational.webauthn_challenges SET expires_at = now() - interval '1 second' WHERE account_id = $1`, [a.accountId]);
    expect(await pk.verifyAuthentication(a.accountId, bogus(credId), RP)).toEqual({ ok: false, reason: 'expired' });
  });

  it('a passkey answers only for its own account', async () => {
    const owner = await join(), other = await join();
    const theirs = await fakeCredential(owner.accountId);
    await fakeCredential(other.accountId);
    await pk.authenticationOptions(other.accountId, RP);
    expect(await pk.verifyAuthentication(other.accountId, bogus(theirs), RP)).toEqual({ ok: false, reason: 'unknown_credential' });
  });

  it('no passkey → no options (the code is the only second step)', async () => {
    const a = await join();
    expect(await pk.authenticationOptions(a.accountId, RP)).toBeNull();
    expect(await pk.hasPasskey(a.accountId)).toBe(false);
  });

  it('a passkey alone counts as a second factor everywhere: hasMfa, the session, and NO passphrase-only sign-in', async () => {
    const a = await join();
    expect(await mfa.hasMfa(a.accountId)).toBe(false);
    await fakeCredential(a.accountId);
    expect(await mfa.hasMfa(a.accountId)).toBe(true);
    expect(await mfa.hasTotp(a.accountId)).toBe(false);
    expect((await auth.authenticate(a.handle, 'correct horse battery'))?.mfaEnrolled).toBe(true);
    expect(await auth.signIn(a.handle, 'correct horse battery')).toBeNull(); // must go through the second step
  });

  it('registration options store a challenge and exclude the passkeys he already has', async () => {
    const a = await join();
    const existing = await fakeCredential(a.accountId);
    const opts = await pk.registrationOptions(a.accountId, a.handle, RP);
    expect((opts.excludeCredentials ?? []).map((c) => c.id)).toContain(existing);
    expect(opts.authenticatorSelection?.userVerification).toBe('required');
    expect((await op.query(`SELECT 1 FROM operational.webauthn_challenges WHERE account_id = $1 AND purpose = 'register'`, [a.accountId])).rowCount).toBe(1);
  });

  it('failures are audited by event name only — never a challenge, key or response', async () => {
    const a = await join();
    const credId = await fakeCredential(a.accountId);
    await pk.authenticationOptions(a.accountId, RP);
    const { rows: [{ challenge }] } = await op.query(`SELECT challenge FROM operational.webauthn_challenges WHERE account_id = $1`, [a.accountId]);
    await pk.verifyAuthentication(a.accountId, bogus(credId), RP);
    const rows = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1`, [a.accountId])).rows;
    expect(rows.some((r) => r.event_type === 'auth.mfa_failed')).toBe(true);
    const all = JSON.stringify(rows);
    expect(all).not.toContain(challenge);
    expect(all).not.toContain(credId);
  });
});
