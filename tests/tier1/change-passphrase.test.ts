import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L1134 (N40): he changes his passphrase in Settings with the one he has. All or nothing; every other sign-in ends. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 change-passphrase SKIPPED: databases not configured. Not closable on a skip.');
const OLD = 'the old passphrase', NEW = 'a new passphrase';

describe.skipIf(!HAVE_DB)('changing his passphrase (Tier 1)', () => {
  let owner: pg.Client, auth: typeof import('../../src/lib/server/auth'), change: typeof import('../../src/lib/server/passphrase')['changePassphrase'];
  const man = async () => {
    const handle = 'cp_' + randomBytes(5).toString('hex'), id = await import('../../src/lib/server/identity');
    expect((await id.signUp({ handle, passphrase: OLD, role: 'member', acks: [true, true, true], consents: [true, false, false, false] } as never)).ok).toBe(true);
    const accountId = (await owner.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id as string;
    await owner.query('DELETE FROM operational.sessions WHERE account_id = $1', [accountId]);
    const here = await auth.createSession(accountId), other = await auth.createSession(accountId);
    return { handle, accountId, here, other, session: { id: here, accountId, handle } };
  };
  const sessions = async (a: string) => (await owner.query('SELECT id FROM operational.sessions WHERE account_id = $1', [a])).rows.map((r) => r.id as string);
  const works = async (h: string, p: string) => (await auth.authenticate(h, p)) !== null;
  beforeAll(async () => {
    // the real limits, whatever the test runner's scale: the SvelteKit env module is mocked (it is read once, at import)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    (await import('../../src/lib/server/db')).getPool('operational'); auth = await import('../../src/lib/server/auth'); change = (await import('../../src/lib/server/passphrase')).changePassphrase;
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('the new one works, the old one does not, and one fresh sign-in is left: the one here', async () => {
    const me = await man(), r = await change(me.session, OLD, NEW);
    if (!r.ok) throw new Error(r.reason);
    expect([me.here, me.other]).not.toContain(r.sessionId);
    expect(await sessions(me.accountId)).toEqual([r.sessionId]);
    expect([await works(me.handle, OLD), await works(me.handle, NEW)]).toEqual([false, true]);
    expect((await owner.query(`SELECT count(*)::int n FROM operational.recovery_codes WHERE account_id = $1 AND used_at IS NULL`, [me.accountId])).rows[0].n, 'his codes still work').toBe(5);
    const trail = (await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'auth.pass%'`, [me.accountId])).rows;
    expect(trail, 'the fact, and nothing he typed').toEqual([{ event_type: 'auth.passphrase_changed', meta: {} }]);
  });
  it.each([['wrong', 'not his at all', NEW, 'passphrase_wrong'], ['missing', '', NEW, 'passphrase_needed'], ['too short', OLD, 'short', 'too_short'], ['too long', OLD, 'x'.repeat(5000), 'too_long'], ['the same one', OLD, OLD, 'same']])('%s: nothing changes', async (_, now, next, reason) => {
    const me = await man();
    expect(await change(me.session, now, next)).toMatchObject({ ok: false, reason });
    expect((await sessions(me.accountId)).sort()).toEqual([me.here, me.other].sort());
    expect(await works(me.handle, OLD)).toBe(true);
  });
  it('someone holding his open phone gets five guesses, and then the right one is refused too', async () => {
    const me = await man();
    for (let i = 0; i < 5; i++) expect(await change(me.session, 'guess ' + i, NEW)).toMatchObject({ reason: 'passphrase_wrong' });
    expect(await change(me.session, OLD, NEW)).toMatchObject({ ok: false, reason: 'rate_limited' });
    expect(await works(me.handle, OLD)).toBe(true);
  });
  it.each([['the passphrase', /SET pass_hash/], ['the old sign-ins', /DELETE FROM operational\.sessions/], ['his new sign-in', /INSERT INTO operational\.sessions/], ['the end of it', /^COMMIT$/]])('%s could not be saved: he keeps his passphrase and stays signed in', async (_, step) => {
    const me = await man(); let failed = 0;
    const real = pg.Client.prototype.query as (...a: unknown[]) => unknown;
    vi.spyOn(pg.Client.prototype, 'query').mockImplementation(function (this: pg.Client, ...a: unknown[]) {
      if (failed || !step.test(String((a[0] as { text?: string })?.text ?? a[0]))) return real.apply(this, a);
      failed++; const cb = a.at(-1); if (typeof cb === 'function') { queueMicrotask(() => cb(new Error('connection lost'))); return undefined; }
      return Promise.reject(new Error('connection lost'));
    } as never);
    await expect(change(me.session, OLD, NEW)).rejects.toThrow('connection lost'); expect(failed).toBe(1); vi.restoreAllMocks();
    expect((await sessions(me.accountId)).sort()).toEqual([me.here, me.other].sort());
    expect(await works(me.handle, OLD)).toBe(true);
  });
  it('two at once: one wins, and only its sign-in is left', async () => {
    const me = await man(), both = await Promise.all([change(me.session, OLD, 'first new one'), change(me.session, OLD, 'second new one')]);
    expect(both.map((r) => r.ok).sort()).toEqual([false, true]);
    expect(await sessions(me.accountId)).toHaveLength(1);
    expect(await works(me.handle, both[0].ok ? 'first new one' : 'second new one')).toBe(true);
  });
  it('a session that has ended meanwhile changes nothing', async () => {
    const me = await man(); await auth.signOut(me.here);
    expect(await change(me.session, OLD, NEW)).toMatchObject({ ok: false, reason: 'signed_out' });
    expect(await works(me.handle, OLD)).toBe(true);
  });
});
