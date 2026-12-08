import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';

/**
 * L925 (backend audit gap 4): every store's login role carries SERVER-side timeouts (tools/provision-db.mjs), so a query
 * the app stopped waiting for (client query_timeout 8 s) does not keep running and holding locks. Real database.
 */
const STORES = ['PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_MONITOR'];
const HAVE_DB = Boolean(process.env.PG_URL_OWNER && STORES.every((s) => process.env[s]));
if (!HAVE_DB) console.error('TIER-1 role-timeouts SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('store roles carry server-side timeouts (L925)', () => {
  let owner: pg.Client;
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); });
  afterAll(async () => { await owner.end(); });

  it('each store login role has statement, idle-in-transaction and lock timeouts set', async () => {
    for (const s of STORES) {
      const user = decodeURIComponent(new URL(process.env[s]!).username);
      const cfg: string[] = (await owner.query('SELECT rolconfig FROM pg_roles WHERE rolname = $1', [user])).rows[0]?.rolconfig ?? [];
      // L925b: the monitor only reads; its chain walk is linear in the audit log, so its role gets 60 s
      const statement = s === 'PG_URL_MONITOR' ? 'statement_timeout=60s' : 'statement_timeout=10s';
      expect(cfg, s).toEqual(expect.arrayContaining([statement, 'idle_in_transaction_session_timeout=30s', 'lock_timeout=5s']));
    }
  });

  it('the server itself cancels a statement over the limit on a store connection (not only the client)', async () => {
    const c = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await c.connect();
    try {
      expect((await c.query('SHOW statement_timeout')).rows[0].statement_timeout).toBe('10s');
      await c.query("SET statement_timeout = '300ms'"); // the role default is 10 s; shortened here to keep the test fast
      await expect(c.query('SELECT pg_sleep(2)')).rejects.toThrow(/canceling statement due to statement timeout/);
    } finally { await c.end(); }
  });

  it('a transaction left idle is ended by the server, releasing what it held', async () => {
    const c = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await c.connect();
    const gone = new Promise((r) => c.on('error', r));
    expect((await c.query('SHOW idle_in_transaction_session_timeout')).rows[0].idle_in_transaction_session_timeout).toBe('30s');
    await c.query("SET idle_in_transaction_session_timeout = '300ms'");
    await c.query('BEGIN');
    const err = await Promise.race([gone, new Promise((r) => setTimeout(() => r(null), 5000))]) as { code?: string } | null;
    await c.end().catch(() => {});
    expect(err?.code).toBe('25P03'); // idle_in_transaction_session_timeout
  });

  // L925b (gate): the lock limit was only asserted as a setting; here the server gives up the wait itself
  it('the server gives up a lock wait at the lock timeout (55P03), on a store connection', async () => {
    const c = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await c.connect();
    await owner.query('SELECT pg_advisory_lock(925, 2)');
    try {
      expect((await c.query('SHOW lock_timeout')).rows[0].lock_timeout).toBe('5s');
      await c.query("SET lock_timeout = '300ms'"); // the role default is 5 s; shortened here to keep the test fast
      const t0 = Date.now();
      await expect(c.query('SELECT pg_advisory_lock(925, 2)')).rejects.toMatchObject({ code: '55P03' });
      expect(Date.now() - t0).toBeLessThan(2_000);
    } finally { await owner.query('SELECT pg_advisory_unlock(925, 2)'); await c.end(); }
  });
});
