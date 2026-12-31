import { generate } from 'otplib';
import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { createHash, randomBytes } from 'node:crypto';

/**
 * L763 — how long a sign-in lasts, and what the audit trail says about it. No test read either: a session that ended after
 * seconds, or a wrong passphrase that left no trace, passed them all. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 session-life SKIPPED: database not configured. Not closable on a skip.');
const PASS = 'correct horse battery';

describe.skipIf(!HAVE_DB)('a session and its trail (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  const join = async () => {
    const handle = 'ses_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const hours = async (session: string) => Number((await owner.query('SELECT extract(epoch FROM expires_at - now()) / 3600 AS h FROM operational.sessions WHERE id = $1', [session])).rows[0].h);

  it('every way in gives twelve hours, the same as the cookie: sign-up, sign-in and a recovery code', async () => {
    const me = await join();
    const signedIn = await auth.signIn(me.handle, PASS);
    const sessions = [me.sessionId, signedIn!];
    for (const s of sessions) expect(Math.abs((await hours(s)) - 12)).toBeLessThan(0.05);
    const back = await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: 'another horse battery' });
    if (!back.ok) throw new Error('recovery failed');
    expect(Math.abs((await hours(back.sessionId)) - 12)).toBeLessThan(0.05);
    const cookie: { maxAge?: number }[] = [];
    (await import('../../src/lib/server/http')).setSessionCookie({ set: (_n: string, _v: string, o: { maxAge?: number }) => { cookie.push(o); } } as never, back.sessionId, 'made_up_man');
    expect(cookie[0].maxAge).toBe(12 * 60 * 60);
    expect(cookie[0], 'never readable by a script, never sent in the clear or from another site').toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
  });

  it('F283: whoever a sign-in lets in is named on the phone in the same answer, and never before his second step is done', async () => {
    const jar = () => { const set: Record<string, string> = {}, how: Record<string, Record<string, unknown>> = {}; return { how, set: (n: string, v: string, o: Record<string, unknown> = {}) => { set[n] = v; how[n] = o; }, get: (n: string) => set[n], delete: (n: string) => { delete set[n]; }, names: () => Object.keys(set).sort(), all: set }; };
    const post = async (action: unknown, cookies: ReturnType<typeof jar>, fields: Record<string, string>, locals: unknown = {}) => {
      const body = new FormData(); for (const [k, v] of Object.entries(fields)) body.set(k, v);
      return (action as (e: unknown) => Promise<unknown>)({ request: new Request('https://x/', { method: 'POST', body }), cookies, locals }).catch((e) => e);
    };
    const signin = (await import('../../src/routes/signin/+page.server')).actions.default, second = (await import('../../src/routes/mfa/+page.server')).actions.default, mfa = await import('../../src/lib/server/mfa');
    const tag = (h: string) => createHash('sha256').update('mcsa-whose|' + h.toLowerCase()).digest('hex').slice(0, 16);

    const me = await join(), mine = jar(); await post(signin, mine, { handle: me.handle, passphrase: PASS });
    expect(mine.names()).toEqual(['mcsa_here', 'mcsa_named', 'mcsa_session']); expect(mine.all.mcsa_named).toBe(tag(me.handle));
    const bad = jar(); await post(signin, bad, { handle: me.handle, passphrase: 'not his passphrase' }); expect(bad.names()).toEqual([]);

    const he = await join(), { secret } = mfa.beginEnrolment(he.handle); expect((await mfa.confirmEnrolment(he.accountId, secret, await generate({ secret }))).ok).toBe(true);
    await owner.query('UPDATE operational.accounts SET mfa_last_step = NULL WHERE id = $1', [he.accountId]); // so the test need not wait for the next code
    const his = jar(); await post(signin, his, { handle: he.handle, passphrase: PASS }); expect(his.names(), 'the passphrase alone names nobody').toEqual(['mcsa_mfa']);
    // the half-way cookie outlives the ten minutes of what is in it, so that he is told he took too long; and no script, plain connection or other site gets it
    expect(his.how.mcsa_mfa).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax' }); expect(his.how.mcsa_mfa.maxAge).toBeGreaterThan(10 * 60);
    const code = await generate({ secret }); await post(second, his, { code: code === '000000' ? '000001' : '000000' }); expect(his.names(), 'nor does a wrong code').toEqual(['mcsa_mfa']);
    await post(second, his, { code }); expect(his.names()).toEqual(['mcsa_here', 'mcsa_named', 'mcsa_session']); expect(his.all.mcsa_named).toBe(tag(he.handle));

    // setting up the code renews his session: he is named there too, and a wrong code changes nothing
    const enrol = (await import('../../src/routes/mfa/enrol/+page.server')).actions.default, she = await join(), key = mfa.beginEnrolment(she.handle).secret, hers = jar();
    hers.set('mcsa_mfa_enrol', mfa.sealPending('enrolment', { accountId: she.accountId, secret: key }));
    const locals = { session: { accountId: she.accountId, handle: she.handle, role: 'moderator', verificationState: 'verified' } }, right = await generate({ secret: key });
    await post(enrol, hers, { code: right === '000000' ? '000001' : '000000' }, locals); expect(hers.names()).toEqual(['mcsa_mfa_enrol']);
    await post(enrol, hers, { code: right }, locals); expect(hers.names()).toEqual(['mcsa_here', 'mcsa_named', 'mcsa_session']); expect(hers.all.mcsa_named).toBe(tag(she.handle));
  });

  it('a session past its time is nobody', async () => {
    const me = await join();
    expect((await auth.getSession(me.sessionId))?.accountId).toBe(me.accountId);
    await owner.query(`UPDATE operational.sessions SET expires_at = now() - interval '1 second' WHERE id = $1`, [me.sessionId]);
    expect(await auth.getSession(me.sessionId)).toBeNull();
  });

  it('a wrong passphrase and a sign-in are each on the audit trail once, with nothing he typed', async () => {
    const me = await join();
    const trail = async () => (await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type <> ALL($2) ORDER BY id`, [me.accountId, seen])).rows;
    const seen = (await owner.query('SELECT DISTINCT event_type FROM audit.log WHERE actor = $1', [me.accountId])).rows.map((r) => r.event_type);
    expect(seen).not.toContain('auth.signin');
    expect(await auth.signIn(me.handle, 'wrong wrong wrong')).toBeNull();
    expect(await trail()).toEqual([{ event_type: 'auth.failed', meta: {} }]);
    expect(await auth.signIn(me.handle, PASS)).toBeTruthy();
    expect(await trail()).toEqual([{ event_type: 'auth.failed', meta: {} }, { event_type: 'auth.signin', meta: {} }]);
  });
});
