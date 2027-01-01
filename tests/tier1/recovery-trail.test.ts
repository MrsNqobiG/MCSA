import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L763 — getting back into an account, new recovery codes, and the one-time yes in a crisis. A bug planted in any of these
 * passed every test: a refused code that left no trace, old codes lost when new ones could not be saved, a yes with the
 * wrong time on it. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 recovery-trail SKIPPED: database not configured. Not closable on a skip.');
const PASS = 'correct horse battery', NEXT = 'another horse battery';

describe.skipIf(!HAVE_DB)('recovery and the one-time yes (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let pool: pg.Pool;
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    pool = (await import('../../src/lib/server/db')).getPool('operational') as unknown as pg.Pool;
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  const join = async () => {
    const res = await id.signUp({ handle: 'rt_' + randomBytes(5).toString('hex'), passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const from = Number((await owner.query('SELECT max(id) AS id FROM audit.log WHERE actor = $1', [res.accountId])).rows[0].id);
    return { ...res, trail: async () => (await owner.query('SELECT event_type, meta FROM audit.log WHERE actor = $1 AND id > $2 ORDER BY id', [res.accountId, from])).rows };
  };
  const codesLeft = async (who: string) => (await owner.query('SELECT code_hash FROM operational.recovery_codes WHERE account_id = $1 AND used_at IS NULL ORDER BY id', [who])).rows.map((r) => r.code_hash);

  it('a refused recovery says only no, changes nothing, and a wrong code is on the audit trail', async () => {
    const me = await join();
    const before = await codesLeft(me.accountId);
    expect(await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: '1234567' })).toEqual({ ok: false });
    expect(await id.recoverWithCode({ handle: 'nobody_' + randomBytes(4).toString('hex'), code: me.recoveryCodes[0], newPassphrase: NEXT })).toEqual({ ok: false });
    expect(await me.trail()).toEqual([]);
    expect(await id.recoverWithCode({ handle: me.handle, code: 'AAAA-AAAA-AAAA-AAAA', newPassphrase: NEXT })).toEqual({ ok: false });
    expect(await me.trail()).toEqual([{ event_type: 'auth.recovery_failed', meta: {} }]);
    expect(await codesLeft(me.accountId)).toEqual(before);
    expect(await auth.getSession(me.sessionId)).not.toBeNull();
    expect(await auth.authenticate(me.handle, PASS)).not.toBeNull();
  });

  it('a right code lets him in once, with a new passphrase of eight or more, and is on the trail', async () => {
    const me = await join();
    const back = await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[2], newPassphrase: '12345678' });
    expect(back).toMatchObject({ ok: true, remaining: 4, accountId: me.accountId });
    expect(await me.trail()).toEqual([{ event_type: 'auth.recovered', meta: {} }]);
    expect(await auth.getSession(me.sessionId)).toBeNull();
    expect(await auth.authenticate(me.handle, PASS)).toBeNull();
    expect(await auth.authenticate(me.handle, '12345678')).not.toBeNull();
    expect(await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[2], newPassphrase: NEXT })).toEqual({ ok: false });
  });

  it('one code used twice at the same moment works once', async () => {
    const me = await join();
    const other = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await other.connect();
    try {
      await other.query('BEGIN');
      await other.query('SELECT 1 FROM operational.recovery_codes WHERE account_id = $1 FOR UPDATE', [me.accountId]); // both must reach the last step before either finishes it
      const both = ['first', 'second'].map((n) => id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: `${n} horse battery` }));
      await vi.waitFor(async () => {
        const { rows } = await owner.query(`SELECT count(*)::int n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%recovery_codes SET used_at%'`);
        expect(rows[0].n).toBe(2);
      }, { timeout: 15_000, interval: 50 });
      await other.query('COMMIT');
      const out = await Promise.all(both);
      expect(out.filter((o) => o.ok)).toHaveLength(1);
      expect(out.filter((o) => !o.ok)).toEqual([{ ok: false }]);
    } finally { await other.end(); }
  });

  it('new codes replace the old ones, and that is on the trail', async () => {
    const me = await join();
    const old = await codesLeft(me.accountId);
    const fresh = await id.regenerateRecoveryCodes(me.accountId);
    expect(new Set([...fresh, ...me.recoveryCodes]).size).toBe(10);
    const kept = await codesLeft(me.accountId); // read on another connection: they are really saved
    expect(kept).toHaveLength(5);
    expect(kept.filter((h) => old.includes(h))).toEqual([]);
    expect(await me.trail()).toEqual([{ event_type: 'auth.recovery_codes_regenerated', meta: {} }]);
    expect(await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: NEXT })).toEqual({ ok: false });
    expect((await id.recoverWithCode({ handle: me.handle, code: fresh[0], newPassphrase: NEXT })).ok).toBe(true);
  });

  it('when new codes cannot be saved his old ones still work, he is told, and the connection is given back', async () => {
    const me = await join();
    const before = await codesLeft(me.accountId);
    const real = pool.connect.bind(pool);
    let puts = 0;
    const spy = vi.spyOn(pool, 'connect').mockImplementationOnce((async () => {
      const client = await real();
      const query = client.query.bind(client) as (...a: unknown[]) => unknown;
      client.query = ((...a: unknown[]) => (String(a[0]).startsWith('INSERT INTO operational.recovery_codes') && ++puts === 3 ? Promise.reject(new Error('store gone')) : query(...a))) as never;
      const release = client.release.bind(client);
      client.release = ((...a: []) => { client.query = query as never; client.release = release; release(...a); }) as never;
      return client;
    }) as never);
    try { await expect(id.regenerateRecoveryCodes(me.accountId)).rejects.toThrow('store gone'); } finally { spy.mockRestore(); }
    expect(pool.idleCount).toBe(pool.totalCount);
    await id.saveAvatarRecipe(me.accountId, {}); // whatever uses that connection next must not finish the failed work
    expect(await codesLeft(me.accountId)).toEqual(before);
    expect(await me.trail()).toEqual([]);
    expect((await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: NEXT })).ok).toBe(true);
  });

  it('a yes in the moment keeps the time he said it, within the last day; any other time counts as now', async () => {
    const me = await join();
    const hour = 3600_000, now = Date.now();
    for (const [said, kept] of [[now - 2 * hour, now - 2 * hour], [now - 23 * hour, now - 23 * hour], [now - 48 * hour, now], [now + 5 * hour, now], [null, now]] as const) {
      const ref = randomUUID();
      expect(await id.recordOnceConsent(me.accountId, 'crisis_request_once', ref, said === null ? null : new Date(said))).toBe(true);
      const { rows } = await owner.query('SELECT captured_at FROM operational.consent_records WHERE account_id = $1 AND derived_from = $2', [me.accountId, ref]);
      expect(Math.abs(rows[0].captured_at.getTime() - kept)).toBeLessThan(60_000);
    }
  });

  it('a yes in the moment is on the trail once, marked as one-time; a copy of it writes nothing', async () => {
    const me = await join();
    const ref = randomUUID();
    expect(await id.recordOnceConsent(me.accountId, 'crisis_request_once', ref, null)).toBe(true);
    expect(await id.recordOnceConsent(me.accountId, 'crisis_request_once', ref, null)).toBe(false);
    await expect.poll(() => me.trail()).toEqual([{ event_type: 'consent.changed', meta: { purpose: 'crisis_request_once', granted: true, once: true } }]); // written after, never waited for
    await new Promise((ok) => setTimeout(ok, 300)); expect(await me.trail(), 'nor later, for the copy').toHaveLength(1);
    const said = await owner.query('SELECT w.purpose, length(w.wording) > 0 AS words FROM operational.consent_records r JOIN operational.consent_wordings w ON w.version = r.wording_version WHERE r.derived_from = $1', [ref]);
    expect(said.rows, 'the words he agreed to are kept with it').toEqual([{ purpose: 'crisis_request_once', words: true }]);
  });

  it('no record means no consent, and his avatar is saved as he made it', async () => {
    expect(await id.hasConsent(randomUUID(), 'crisis_features')).toBe(false);
    const me = await join(), other = await join();
    await id.saveAvatarRecipe(me.accountId, { hat: 2, beard: 1 });
    const recipe = async (who: string) => (await owner.query('SELECT avatar_recipe FROM operational.profiles WHERE account_id = $1', [who])).rows[0].avatar_recipe;
    expect(await recipe(me.accountId)).toEqual({ hat: 2, beard: 1 });
    expect(await recipe(other.accountId)).not.toEqual({ hat: 2, beard: 1 });
  });
});
