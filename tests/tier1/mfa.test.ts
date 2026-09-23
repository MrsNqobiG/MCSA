import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { generate } from 'otplib';

/**
 * M3.4 (Tier 1, written first) — MFA on privileged roles. Real database. Proves: an enrolled
 * account gets NO session from a passphrase alone; the right code opens one; a wrong code and a
 * replayed code are refused; enrolment rotates every session; the secret is not stored in clear;
 * unenrolled staff are sent to enrol by the authorisation layer; a member is never asked.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
const HAVE_KEY = /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '');
if (!HAVE_DB || !HAVE_KEY) console.error('TIER-1 mfa SKIPPED: database/key not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB || !HAVE_KEY)('multi-factor authentication (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let mfa: typeof import('../../src/lib/server/mfa');
  let authz: typeof import('../../src/lib/server/authz');
  let owner: pg.Client, au: pg.Pool;
  const handle = () => 'mfa_' + randomBytes(4).toString('hex');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    mfa = await import('../../src/lib/server/mfa');
    authz = await import('../../src/lib/server/authz');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await owner.end(); await au.end(); };
  });

  async function verifiedExpert() {
    const h = handle();
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: ALL, consents: [true, true, false, false] });
    const sid = (res as { sessionId: string }).sessionId;
    const s = (await auth.getSession(sid))!;
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, sid, accountId: s.accountId };
  }

  it('unenrolled verified staff are sent to enrol; a member is never asked', async () => {
    const e = await verifiedExpert();
    const s = (await auth.getSession(e.sid))!;
    expect(s.mfaEnrolled).toBe(false);
    expect(authz.needsMfaEnrolment(s)).toBe(true);
    expect(mfa.mfaRequiredFor(s)).toBe(true);
    let redirected: unknown = null;
    try { authz.requireStaff({ session: s }, ['expert']); } catch (x) { redirected = x; }
    expect((redirected as { status?: number; location?: string })?.status).toBe(303);
    expect((redirected as { location?: string })?.location).toBe('/mfa/enrol');
    const m = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL, consents: [true, true, false, false] });
    const ms = (await auth.getSession((m as { sessionId: string }).sessionId))!;
    expect(mfa.mfaRequiredFor(ms)).toBe(false);
    expect(authz.needsMfaEnrolment(ms)).toBe(false);
  });

  it('enrolment needs a real first code, stores the secret encrypted, rotates every session', async () => {
    const e = await verifiedExpert();
    const { secret, uri } = mfa.beginEnrolment(e.handle);
    expect(uri).toMatch(/^otpauth:\/\/totp\//);
    expect(uri).toContain(encodeURIComponent(e.handle));
    expect(await mfa.confirmEnrolment(e.accountId, secret, '000000')).toEqual({ ok: false, reason: 'bad_code' });
    expect(await mfa.hasMfa(e.accountId)).toBe(false);
    const ok = await mfa.confirmEnrolment(e.accountId, secret, await generate({ secret }));
    expect(ok.ok).toBe(true);
    expect(await mfa.hasMfa(e.accountId)).toBe(true);
    expect(await auth.getSession(e.sid)).toBeNull(); // the pre-enrolment session is gone
    const fresh = await auth.getSession((ok as { sessionId: string }).sessionId);
    expect(fresh?.mfaEnrolled).toBe(true);
    expect(authz.needsMfaEnrolment(fresh)).toBe(false);
    const row = (await owner.query(`SELECT mfa_totp_enc, mfa_enrolled_at FROM operational.accounts WHERE id = $1`, [e.accountId])).rows[0];
    expect(row.mfa_enrolled_at).toBeTruthy();
    expect(Buffer.from(row.mfa_totp_enc).toString('latin1')).not.toContain(secret);
    const ev = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'auth.mfa%' ORDER BY id`, [e.accountId])).rows;
    expect(ev.map((r) => r.event_type)).toEqual(['auth.mfa_failed', 'auth.mfa_enrolled']);
    expect(JSON.stringify(ev)).not.toContain(secret);
  });

  it('after enrolment: passphrase alone gives no session; the code does; wrong and replayed codes are refused', async () => {
    const e = await verifiedExpert();
    const { secret } = mfa.beginEnrolment(e.handle);
    await mfa.confirmEnrolment(e.accountId, secret, await generate({ secret }));
    expect(await auth.signIn(e.handle, 'correct horse battery')).toBeNull(); // no passphrase-only session for an enrolled account
    const who = await auth.authenticate(e.handle, 'correct horse battery');
    expect(who).toMatchObject({ accountId: e.accountId, mfaEnrolled: true });
    expect(await auth.authenticate(e.handle, 'wrong')).toBeNull();
    expect(await mfa.completeSignIn(e.accountId, '123456')).toEqual({ ok: false, reason: 'bad_code' });
    // the enrolment consumed the current step — the same code cannot open a session again (replay)
    const same = await generate({ secret });
    expect(await mfa.completeSignIn(e.accountId, same)).toEqual({ ok: false, reason: 'bad_code' });
    // move the recorded step back one, as if 30 s had passed, and the current code opens a session exactly once
    await owner.query(`UPDATE operational.accounts SET mfa_last_step = mfa_last_step - 1 WHERE id = $1`, [e.accountId]);
    const ok = await mfa.completeSignIn(e.accountId, same);
    expect(ok.ok).toBe(true);
    expect((await auth.getSession((ok as { sessionId: string }).sessionId))?.accountId).toBe(e.accountId);
    expect(await mfa.completeSignIn(e.accountId, same)).toEqual({ ok: false, reason: 'bad_code' }); // replayed
    // the pending token is sealed and expires
    const t = mfa.sealPending({ accountId: e.accountId, handle: e.handle });
    expect(t).not.toContain(e.accountId);
    expect(mfa.openPending<{ accountId: string; exp: number }>(t)?.accountId).toBe(e.accountId);
    expect(mfa.openPending('not-a-token')).toBeNull();
  });
});
