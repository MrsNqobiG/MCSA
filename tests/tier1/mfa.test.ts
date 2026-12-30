import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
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
const STEP = 30_000;
/** L749: the clock stands still at `at`, so a code cannot go out of date halfway through a test. Date only: the database keeps real time. */
const holdClock = (at: number) => { vi.useFakeTimers({ toFake: ['Date'], now: at }); };
const stepStart = (n = 0) => (Math.floor(Date.now() / STEP) + n) * STEP;

describe.skipIf(!HAVE_DB || !HAVE_KEY)('multi-factor authentication (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let mfa: typeof import('../../src/lib/server/mfa');
  let authz: typeof import('../../src/lib/server/authz');
  let owner: pg.Client, au: pg.Pool;
  afterEach(() => { vi.useRealTimers(); });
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
    holdClock(Date.now());
    const e = await verifiedExpert();
    const { secret } = mfa.beginEnrolment(e.handle);
    const same = await generate({ secret });
    expect((await mfa.confirmEnrolment(e.accountId, secret, same)).ok).toBe(true);
    expect(await auth.signIn(e.handle, 'correct horse battery')).toBeNull(); // no passphrase-only session for an enrolled account
    const who = await auth.authenticate(e.handle, 'correct horse battery');
    expect(who).toMatchObject({ accountId: e.accountId, mfaEnrolled: true });
    expect(await auth.authenticate(e.handle, 'wrong')).toBeNull();
    expect(await mfa.completeSignIn(e.accountId, '123456')).toEqual({ ok: false, reason: 'bad_code' });
    // the enrolment consumed the current step — the same code cannot open a session again (replay)
    expect(await mfa.completeSignIn(e.accountId, same)).toEqual({ ok: false, reason: 'bad_code' });
    // move the recorded step back one, as if 30 s had passed, and the current code opens a session exactly once
    await owner.query(`UPDATE operational.accounts SET mfa_last_step = mfa_last_step - 1 WHERE id = $1`, [e.accountId]);
    const ok = await mfa.completeSignIn(e.accountId, same);
    expect(ok.ok).toBe(true);
    expect((await auth.getSession((ok as { sessionId: string }).sessionId))?.accountId).toBe(e.accountId);
    expect(await mfa.completeSignIn(e.accountId, same)).toEqual({ ok: false, reason: 'bad_code' }); // replayed
    // the pending token is sealed and expires
    const t = mfa.sealPending('sign-in', { accountId: e.accountId, handle: e.handle });
    expect(t).not.toContain(e.accountId);
    expect(mfa.openPending<{ accountId: string; exp: number }>('sign-in', t)?.accountId).toBe(e.accountId);
    expect(mfa.openPending('sign-in', 'not-a-token')).toBeNull();
    holdClock(mfa.openPending<{ accountId: string; exp: number }>('sign-in', t)!.exp);
    expect(mfa.openPending('sign-in', t), 'its last moment').not.toBeNull();
    holdClock(Date.now() + 1);
    expect(mfa.openPending('sign-in', t), 'and past it: the passphrase again').toBeNull();
  });

  it('L942: the enrolment cookie is no proof of a passphrase: not on the code page, not for a passkey', async () => {
    const e = await verifiedExpert(), set: Record<string, string> = {};
    const session = { id: 's', accountId: e.accountId, handle: e.handle, role: 'expert', expertStatus: 'verified', mfaEnrolled: false };
    const enrol = await import('../../src/routes/mfa/enrol/+page.server'), step = await import('../../src/routes/mfa/+page.server');
    await (enrol.load as unknown as (x: unknown) => Promise<unknown>)({ locals: { session }, cookies: { get: () => undefined, set: (k: string, v: string) => { set[k] = v; } } });
    expect(Object.keys(set)).toEqual(['mcsa_mfa_enrol']);
    const cookies = { get: (k: string) => (k === 'mcsa_mfa' ? set.mcsa_mfa_enrol : undefined), set: () => {}, delete: () => {} };
    const body = new FormData(); body.set('code', '123456');
    const event = { locals: { session: null }, cookies, request: new Request('http://x/mfa', { method: 'POST', body }) };
    for (const go of [step.load, step.actions.default]) await expect((go as unknown as (x: unknown) => Promise<unknown>)(event)).rejects.toMatchObject({ status: 303, location: '/signin?again' });
    await expect((step.load as unknown as (x: unknown) => Promise<unknown>)({ ...event, cookies: { get: () => undefined } }), 'he never started').rejects.toMatchObject({ location: '/signin' });
    for (const path of ['options', 'verify'] as const) {
      const { POST } = await import(`../../src/routes/api/passkeys/signin/${path}/+server.ts`);
      const r: Response = await POST({ ...event, request: new Request('http://x/', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } }), url: new URL('http://x/') });
      expect(r.status, path).toBe(401);
    }
  });

  it('L942: the set-up page from start to end: one key across reloads, his alone, refused codes by name, then a new session', async () => {
    const e = await verifiedExpert(), other = await verifiedExpert(), set: Record<string, string> = {}, opts: Record<string, unknown> = {}, gone: string[] = [];
    const { load, actions } = await import('../../src/routes/mfa/enrol/+page.server');
    const session = (who: typeof e, role = 'expert') => ({ id: who.sid, accountId: who.accountId, handle: who.handle, role, expertStatus: 'verified', mfaEnrolled: false });
    const cookies = { get: (k: string) => set[k], set: (k: string, v: string, o: unknown) => { set[k] = v; opts[k] = o; }, delete: (k: string) => { gone.push(k); delete set[k]; } };
    type Page = { enrolled: boolean; noKey: boolean; uri: string; secret: string };
    const open = (s: unknown) => (load as unknown as (x: unknown) => Promise<Page>)({ locals: { session: s }, cookies });
    const send = (s: unknown, code?: string) => { const body = new FormData(); if (code !== undefined) body.set('code', code); return (actions.default as unknown as (x: unknown) => Promise<{ status: number; data: { message: string } }>)({ locals: { session: s }, cookies, request: new Request('http://x/', { method: 'POST', body }) }); };
    for (const go of [open, send]) {
      await expect(go(null)).rejects.toMatchObject({ status: 303, location: '/signin' });
      await expect(go(session(e, 'member'))).rejects.toMatchObject({ status: 403, body: { message: 'privileged role required' } });
    }
    expect(await send(session(e), '123456'), 'no set-up was started').toMatchObject({ status: 400, data: { message: 'This set-up expired. Reload the page for a fresh key.' } });
    const first = await open(session(e)), key = first.secret.replaceAll(' ', '');
    expect(first).toMatchObject({ enrolled: false, noKey: false }); expect(first.secret).toMatch(/^([A-Z2-7]{4} )+[A-Z2-7]{1,4}$/);
    expect(new URL(first.uri).searchParams.get('secret')).toBe(key);
    expect(opts.mcsa_mfa_enrol).toEqual({ path: '/mfa', httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600 });
    expect(mfa.openPending('enrolment', set.mcsa_mfa_enrol)).toMatchObject({ accountId: e.accountId, secret: key });
    const kept = set.mcsa_mfa_enrol; expect((await open(session(e))).secret, 'a reload shows the same key').toBe(first.secret); expect(set.mcsa_mfa_enrol).toBe(kept);
    expect(await send(session(other), '123456'), 'the next one on this computer').toMatchObject({ status: 400, data: { message: expect.stringContaining('expired') } });
    expect((await open(session(other))).secret, 'gets a key of their own').not.toBe(first.secret); expect(set.mcsa_mfa_enrol).not.toBe(kept); set.mcsa_mfa_enrol = kept;
    for (const bad of [undefined, '12345', 'abcdef', '1234567']) expect(await send(session(e), bad), String(bad)).toMatchObject({ status: 400, data: { message: 'Enter the 6-digit code your app shows for MCSA.' } });
    const right = await generate({ secret: key }), wrong = String((Number(right) + 1) % 1_000_000).padStart(6, '0');
    expect(await send(session(e), wrong)).toMatchObject({ status: 400, data: { message: 'That code did not match. Check the key was copied exactly, wait for the next code, and try again.' } });
    expect(gone).toEqual([]);
    await expect(send(session(e), ` ${await generate({ secret: key })} `)).rejects.toMatchObject({ status: 303, location: '/signin/next' });
    expect([gone, 'mcsa_mfa_enrol' in set]).toEqual([['mcsa_mfa_enrol'], false]); expect(await auth.getSession(set.mcsa_session)).toMatchObject({ accountId: e.accountId, mfaEnrolled: true });
    expect(await open(session(e))).toEqual({ enrolled: true, noKey: false, uri: '', secret: '' });
    // too many tries
    const third = await verifiedExpert(), tries = 8 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1); await open(session(third)); for (let i = 0; i < tries; i++) expect((await send(session(third), 'x')).status).toBe(400);
    expect(await send(session(third), 'x')).toMatchObject({ status: 429, data: { message: 'Too many tries. Wait ten minutes.' } });
  });

  it('L942: his second factor can\'t be opened: he is told it is our fault, no try is used up, and it is on record', async () => {
    const e = await verifiedExpert(), { secret } = mfa.beginEnrolment(e.handle);
    expect((await mfa.confirmEnrolment(e.accountId, secret, await generate({ secret }))).ok).toBe(true);
    await owner.query(`UPDATE operational.accounts SET mfa_totp_enc = $2 WHERE id = $1`, [e.accountId, randomBytes(60)]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { actions } = await import('../../src/routes/mfa/+page.server'), body = new FormData(); body.set('code', '123456');
    const token = mfa.sealPending('sign-in', { accountId: e.accountId, handle: e.handle });
    const tries = 6 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1) + 2; // more than the wrong codes he is allowed
    for (let i = 0; i < tries; i++) {
      const r = await (actions.default as unknown as (x: unknown) => Promise<{ status: number; data: { message: string; recover: boolean } }>)({ request: new Request('http://x/mfa', { method: 'POST', body }), cookies: { get: () => token, set: () => {}, delete: () => {} } });
      expect([r.status, r.data.message, r.data.recover], 'and the page shows the way to them').toEqual([503, expect.stringContaining('sign in with one of your recovery codes'), true]);
    }
    vi.restoreAllMocks();
    // a real wrong code still counts: six, then five minutes' wait
    const other = await verifiedExpert(), second = mfa.beginEnrolment(other.handle);
    expect((await mfa.confirmEnrolment(other.accountId, second.secret, await generate({ secret: second.secret }))).ok).toBe(true);
    const his = mfa.sealPending('sign-in', { accountId: other.accountId, handle: other.handle }), wrong = new FormData(); wrong.set('code', '1234567');
    const go = () => (actions.default as unknown as (x: unknown) => Promise<{ status: number; data?: { message: string } }>)({ request: new Request('http://x/mfa', { method: 'POST', body: wrong }), cookies: { get: () => his, set: () => {}, delete: () => {} } });
    expect(await go(), 'seven digits: told to enter six, and it costs no try').toMatchObject({ status: 400, data: { message: expect.stringContaining('Enter the 6-digit code') } });
    wrong.set('code', String((Number(await generate({ secret: second.secret })) + 1) % 1e6).padStart(6, '0').replace(/^.../, '$& ')); // typed with a space, as apps show it
    const allowed = 6 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1); // test runs widen every limit
    const statuses: number[] = []; for (let i = 0; i <= allowed; i++) statuses.push((await go()).status);
    expect((await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type = 'auth.mfa_failed'`, [other.accountId])).rows[0].n, 'each was a real try').toBe(allowed);
    expect(statuses).toEqual([...Array(allowed).fill(400), 429]);
    const ev = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'auth.mfa_unreadable'`, [e.accountId])).rows;
    expect(ev).toEqual(Array(tries).fill({ meta: {} }));
    expect((await au.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'auth.mfa_failed'`, [e.accountId])).rowCount, 'our fault never counts as his wrong code').toBe(0);
  });

  it('a used code stays refused in the next step, where a slightly late code would still be taken; the next code opens one session', async () => {
    holdClock(stepStart(1) - 1); // the last millisecond of a step
    const e = await verifiedExpert();
    const { secret } = mfa.beginEnrolment(e.handle);
    const used = await generate({ secret });
    expect((await mfa.confirmEnrolment(e.accountId, secret, used)).ok).toBe(true);
    holdClock(Date.now() + 1); // the next step starts: the case that failed by chance on 23 Dec
    const next = await generate({ secret });
    expect(next).not.toBe(used);
    expect(await mfa.completeSignIn(e.accountId, used)).toEqual({ ok: false, reason: 'bad_code' });
    expect((await mfa.completeSignIn(e.accountId, next)).ok).toBe(true);
    for (const at of [0, STEP]) {
      holdClock(Date.now() + at);
      for (const code of [used, next]) expect(await mfa.completeSignIn(e.accountId, code)).toEqual({ ok: false, reason: 'bad_code' });
    }
  });

  it('a code typed with spaces, a code one step late, and an account with no second factor', async () => {
    holdClock(stepStart(1));
    const e = await verifiedExpert(), { secret } = mfa.beginEnrolment(e.handle), spaced = (c: string) => ` ${c.slice(0, 3)}  ${c.slice(3)} `;
    expect(await mfa.completeSignIn(e.accountId, '123456')).toEqual({ ok: false, reason: 'not_enrolled' });
    expect(await mfa.completeSignIn('00000000-0000-4000-8000-000000000000', '123456')).toEqual({ ok: false, reason: 'not_enrolled' });
    const early = await generate({ secret });
    holdClock(Date.now() + STEP); // typed a little late: the step it belongs to is recorded, not the one it is now
    expect((await mfa.confirmEnrolment(e.accountId, secret, spaced(early))).ok).toBe(true);
    const step = async () => Number((await owner.query(`SELECT mfa_last_step FROM operational.accounts WHERE id = $1`, [e.accountId])).rows[0].mfa_last_step);
    expect(await step()).toBe(mfa.stepNow() - 1);
    expect((await mfa.completeSignIn(e.accountId, spaced(await generate({ secret })))).ok).toBe(true);
    await owner.query(`UPDATE operational.accounts SET mfa_last_step = NULL WHERE id = $1`, [e.accountId]);
    expect((await mfa.completeSignIn(e.accountId, await generate({ secret }))).ok, 'no step on record yet').toBe(true);
  });

  it('what goes on record: a wrong code, a used one, a yes; a late code records its own step, so the next one still works', async () => {
    holdClock(stepStart(1));
    const e = await verifiedExpert(), { secret } = mfa.beginEnrolment(e.handle);
    expect((await mfa.confirmEnrolment(e.accountId, secret, await generate({ secret }))).ok).toBe(true);
    const events = async () => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'auth.mfa%' ORDER BY id`, [e.accountId])).rows.map((r) => [r.event_type, r.meta]);
    const before = (await events()).length;
    holdClock(Date.now() + STEP); const late = await generate({ secret });
    holdClock(Date.now() + STEP); const now = await generate({ secret });
    expect((await mfa.completeSignIn(e.accountId, late)).ok).toBe(true);
    expect(Number((await owner.query(`SELECT mfa_last_step FROM operational.accounts WHERE id = $1`, [e.accountId])).rows[0].mfa_last_step)).toBe(mfa.stepNow() - 1);
    expect((await mfa.completeSignIn(e.accountId, late)).ok, 'used').toBe(false);
    expect((await mfa.completeSignIn(e.accountId, now)).ok).toBe(true);
    expect((await events()).slice(before)).toEqual([['auth.mfa_ok', {}], ['auth.mfa_failed', { phase: 'signin' }], ['auth.mfa_ok', {}]]);
  });

  it('one code sent twice at the same moment opens one session, not two', async () => {
    holdClock(stepStart());
    const e = await verifiedExpert();
    const { secret } = mfa.beginEnrolment(e.handle);
    expect((await mfa.confirmEnrolment(e.accountId, secret, await generate({ secret }))).ok).toBe(true);
    holdClock(Date.now() + STEP);
    const code = await generate({ secret });
    // hold his row until both have checked the code and are waiting to record it, so they truly overlap
    const holder = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await holder.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [e.accountId]);
      const both = Promise.all([mfa.completeSignIn(e.accountId, code), mfa.completeSignIn(e.accountId, code)]);
      await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'UPDATE operational.accounts SET mfa_last_step%'`)).rows[0].n, { timeout: 10_000 }).toBe(2);
      await holder.query('COMMIT');
      const [no] = (await both).filter((r) => !r.ok);
      expect([(await both).filter((r) => r.ok).length, no]).toEqual([1, { ok: false, reason: 'bad_code' }]);
      expect((await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'auth.mfa_failed'`, [e.accountId])).rows).toEqual([{ meta: { phase: 'replay' } }]);
    } finally { await holder.end(); }
  });
});
