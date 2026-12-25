import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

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
    (await import('../../src/lib/server/http')).setSessionCookie({ set: (_n: string, _v: string, o: { maxAge?: number }) => { cookie.push(o); } } as never, back.sessionId);
    expect(cookie[0].maxAge).toBe(12 * 60 * 60);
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
