import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { createHash, createSign, generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto';
import { isoCBOR } from '@simplewebauthn/server/helpers';

/**
 * L802: a whole passkey enrolment and sign-in against the server, with real signatures from a pretend device (the older
 * tests stop before the signature). What it must refuse: no fingerprint or screen lock, another site, another man's key,
 * a changed signature, a counter that goes back. Real database, synthetic accounts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 passkeys-ceremony SKIPPED: database not configured. Not closable on a skip.');

const RP = { rpID: 'localhost', origin: 'http://localhost:4173', name: 'MCSA' };
const PRESENT = 0x01, VERIFIED = 0x04, NEW_KEY = 0x40;
type Bend = { origin?: string; rpID?: string; flags?: number; count?: number; key?: KeyObject };

/** what a phone or a security key does, in software */
class Device {
  id = randomBytes(16);
  keys = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  get credId() { return this.id.toString('base64url'); }
  private client = (type: string, challenge: string, origin: string) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  private head(b: Bend, flags: number) {
    const count = Buffer.alloc(4); count.writeUInt32BE(b.count ?? 0);
    return Buffer.concat([createHash('sha256').update(b.rpID ?? RP.rpID).digest(), Buffer.from([b.flags ?? flags]), count]);
  }
  enrol(challenge: string, b: Bend = {}) {
    const { x, y } = this.keys.publicKey.export({ format: 'jwk' });
    const cose = isoCBOR.encode(new Map<number, number | Uint8Array>([[1, 2], [3, -7], [-1, 1], [-2, new Uint8Array(Buffer.from(x!, 'base64url'))], [-3, new Uint8Array(Buffer.from(y!, 'base64url'))]]));
    const size = Buffer.alloc(2); size.writeUInt16BE(this.id.length);
    const authData = new Uint8Array(Buffer.concat([this.head(b, PRESENT | VERIFIED | NEW_KEY), Buffer.alloc(16), size, this.id, cose]));
    const attestation = isoCBOR.encode(new Map<string, unknown>([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData]]) as never);
    return { id: this.credId, rawId: this.credId, type: 'public-key', clientExtensionResults: {}, response: {
      clientDataJSON: this.client('webauthn.create', challenge, b.origin ?? RP.origin).toString('base64url'), attestationObject: Buffer.from(attestation).toString('base64url'), transports: ['internal'] } } as never;
  }
  answer(challenge: string, b: Bend = {}) {
    const data = this.head(b, PRESENT | VERIFIED), client = this.client('webauthn.get', challenge, b.origin ?? RP.origin);
    const signature = createSign('sha256').update(data).update(createHash('sha256').update(client).digest()).sign(b.key ?? this.keys.privateKey);
    return { id: this.credId, rawId: this.credId, type: 'public-key', clientExtensionResults: {}, response: {
      clientDataJSON: client.toString('base64url'), authenticatorData: data.toString('base64url'), signature: signature.toString('base64url') } } as never;
  }
}

describe.skipIf(!HAVE_DB)('staff passkeys, the whole way (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let pk: typeof import('../../src/lib/server/passkeys');
  let auth: typeof import('../../src/lib/server/auth');
  let op: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    pk = await import('../../src/lib/server/passkeys');
    auth = await import('../../src/lib/server/auth');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([op.end(), au.end()]); };
  });
  const join = async () => {
    const handle = 'PC_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { accountId: r.accountId, handle, sessionId: r.sessionId };
  };
  type Man = Awaited<ReturnType<typeof join>>;
  const enrol = async (a: Man, d = new Device(), b: Bend = {}) => ({ d, r: await pk.verifyRegistration(a.accountId, d.enrol((await pk.registrationOptions(a.accountId, a.handle, RP)).challenge, b), RP) });
  const signIn = async (a: Man, d: Device, b: Bend = {}) => pk.verifyAuthentication(a.accountId, d.answer((await pk.authenticationOptions(a.accountId, RP))!.challenge, b), RP);
  const enrolled = async () => { const a = await join(); const { d, r } = await enrol(a); expect(r.ok).toBe(true); return { a, d }; };
  const key = async (d: Device) => (await op.query(`SELECT account_id, counter::int, transports, last_used_at FROM operational.webauthn_credentials WHERE id = $1`, [d.credId])).rows[0];
  const audit = async (a: Man) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'auth.%' AND event_type NOT IN ('auth.signup', 'auth.signin') ORDER BY chain_seq`, [a.accountId])).rows;

  it('the site a key belongs to is the address the browser shows', () => {
    expect(pk.relyingParty(new URL('https://app.example.test:8443/mfa?x=1'))).toEqual({ rpID: 'app.example.test', origin: 'https://app.example.test:8443', name: 'MCSA' });
  });

  it('enrolling saves the key as his, ends every older session and gives him a new one', async () => {
    const a = await join();
    const options = await pk.registrationOptions(a.accountId, a.handle, RP);
    expect(options).toMatchObject({ rp: { id: 'localhost', name: 'MCSA' }, user: { name: a.handle }, attestation: 'none', excludeCredentials: [], authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' } });
    const d = new Device();
    const r = await pk.verifyRegistration(a.accountId, d.enrol(options.challenge), RP);
    expect(r).toEqual({ ok: true, sessionId: expect.any(String) });
    expect(await key(d)).toMatchObject({ account_id: a.accountId, counter: 0, transports: ['internal'] });
    expect(await pk.hasPasskey(a.accountId)).toBe(true);
    expect(await auth.getSession(a.sessionId)).toBeNull();
    expect(await auth.getSession((r as { sessionId: string }).sessionId)).toMatchObject({ accountId: a.accountId, mfaEnrolled: true });
    expect((await op.query(`SELECT mfa_enrolled_at IS NOT NULL AS at FROM operational.accounts WHERE id = $1`, [a.accountId])).rows[0].at).toBe(true);
    expect(await audit(a)).toEqual([{ event_type: 'auth.passkey_enrolled', meta: {} }]);
    expect((await pk.registrationOptions(a.accountId, a.handle, RP)).excludeCredentials).toEqual([{ id: d.credId, transports: ['internal'], type: 'public-key' }]);
  });

  it('enrolling is refused without a fingerprint or screen lock, from another site, or with an old question; nothing is saved', async () => {
    const a = await join();
    for (const bend of [{ flags: PRESENT | NEW_KEY }, { origin: 'https://evil.example.test' }, { rpID: 'evil.example.test' }]) {
      const { d, r } = await enrol(a, new Device(), bend);
      expect(r, JSON.stringify(bend)).toEqual({ ok: false, reason: 'not_verified' });
      expect(await key(d)).toBeUndefined();
    }
    const options = await pk.registrationOptions(a.accountId, a.handle, RP);
    expect(await pk.verifyRegistration(a.accountId, new Device().enrol(randomBytes(32).toString('base64url')), RP)).toEqual({ ok: false, reason: 'not_verified' });
    expect(await pk.verifyRegistration(a.accountId, new Device().enrol(options.challenge), RP)).toEqual({ ok: false, reason: 'expired' }); // one try per question
    expect(await pk.hasPasskey(a.accountId)).toBe(false);
    expect((await auth.getSession(a.sessionId))?.accountId).toBe(a.accountId); // and he is still signed in as before
    expect(await audit(a)).toEqual(Array(4).fill({ event_type: 'auth.mfa_failed', meta: { phase: 'passkey_enrol' } }));
  });

  it('signing in with the key opens a session, once, and remembers how far its counter is', async () => {
    const { a, d } = await enrolled();
    const options = (await pk.authenticationOptions(a.accountId, RP))!;
    expect(options).toMatchObject({ rpId: 'localhost', userVerification: 'required', allowCredentials: [{ id: d.credId, transports: ['internal'], type: 'public-key' }] });
    const answer = d.answer(options.challenge, { count: 5 });
    const r = await pk.verifyAuthentication(a.accountId, answer, RP);
    expect(r).toEqual({ ok: true, sessionId: expect.any(String) });
    expect((await auth.getSession((r as { sessionId: string }).sessionId))?.accountId).toBe(a.accountId);
    expect(await key(d)).toMatchObject({ counter: 5, last_used_at: expect.any(Date) });
    expect((await audit(a)).at(-1)).toEqual({ event_type: 'auth.passkey_ok', meta: {} });
    expect(await pk.verifyAuthentication(a.accountId, answer, RP)).toEqual({ ok: false, reason: 'expired' });
  });

  it('a key that always counts 0 works again and again; one whose counter stands still or goes back is refused', async () => {
    const { a, d } = await enrolled();
    for (let i = 0; i < 2; i++) expect((await signIn(a, d)).ok).toBe(true);
    expect((await signIn(a, d, { count: 7 })).ok).toBe(true);
    for (const count of [7, 6, 0]) expect((await signIn(a, d, { count })).ok, String(count)).toBe(false);
    expect((await key(d)).counter).toBe(7);
    expect((await signIn(a, d, { count: 8 })).ok).toBe(true);
  });

  it('two answers with the same count at the same moment: the one that comes second is refused', async () => {
    const { a, d } = await enrolled();
    const options = (await pk.authenticationOptions(a.accountId, RP))!;
    const holder = await op.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT 1 FROM operational.webauthn_credentials WHERE id = $1 FOR UPDATE`, [d.credId]);
      const late = pk.verifyAuthentication(a.accountId, d.answer(options.challenge, { count: 3 }), RP);
      await expect.poll(async () => (await op.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'UPDATE operational.webauthn_credentials%'`)).rows[0].n, { timeout: 5000 }).toBe(1);
      await holder.query(`UPDATE operational.webauthn_credentials SET counter = 3 WHERE id = $1`, [d.credId]);
      await holder.query('COMMIT');
      expect(await late).toEqual({ ok: false, reason: 'counter' });
    } finally { holder.release(); }
    expect((await audit(a)).at(-1)).toEqual({ event_type: 'auth.mfa_failed', meta: { phase: 'passkey_counter' } });
  });

  it('signing in is refused without a fingerprint or screen lock, from another site, with a changed signature, or with another man\'s key', async () => {
    const { a, d } = await enrolled(), other = await enrolled();
    const bends: Bend[] = [{ flags: PRESENT }, { origin: 'https://evil.example.test' }, { rpID: 'evil.example.test' }, { key: other.d.keys.privateKey }];
    for (const bend of bends) expect(await signIn(a, d, { count: 1, ...bend }), Object.keys(bend).join()).toEqual({ ok: false, reason: 'not_verified' });
    expect(await signIn(a, other.d, { count: 1 })).toEqual({ ok: false, reason: 'unknown_credential' });
    expect((await audit(a)).slice(1)).toEqual(Array(5).fill({ event_type: 'auth.mfa_failed', meta: { phase: 'passkey' } }));
    expect((await key(d)).counter).toBe(0);
    expect((await signIn(a, d, { count: 1 })).ok).toBe(true); // the man himself is not locked out
  });

  it('a question asked for signing in cannot be used to enrol, and a new one replaces the old', async () => {
    const { a, d } = await enrolled();
    const first = (await pk.authenticationOptions(a.accountId, RP))!.challenge;
    expect(await pk.verifyRegistration(a.accountId, new Device().enrol(first), RP)).toEqual({ ok: false, reason: 'expired' });
    await pk.authenticationOptions(a.accountId, RP);
    expect((await op.query(`SELECT count(*)::int AS n FROM operational.webauthn_challenges WHERE account_id = $1`, [a.accountId])).rows[0].n).toBe(1);
    expect(await pk.verifyAuthentication(a.accountId, d.answer(first), RP)).toEqual({ ok: false, reason: 'not_verified' });
  });
});
