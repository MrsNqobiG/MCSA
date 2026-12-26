import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L778 — When the audit log cannot be written, and what "Check the chain" really checked. Bugs planted here passed every test: a
 * lost entry that said nothing, a check that counted entries it never looked at, one that could run for ever, and a failed
 * check that kept its connection busy. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 audit-unwritten SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('an entry that could not be written (Tier 1)', () => {
  const secret = 'words-that-must-not-be-logged-' + randomUUID();
  afterEach(() => { vi.doUnmock('../../src/lib/server/db'); vi.doUnmock('../../src/lib/server/audit-queue'); vi.resetModules(); });
  const write = async (db: object) => {
    vi.resetModules();
    const queued = vi.fn();
    vi.doMock('../../src/lib/server/db', () => db);
    vi.doMock('../../src/lib/server/audit-queue', () => ({ enqueueAuditEvent: queued }));
    const { auditEvent } = await import('../../src/lib/server/audit');
    const { log } = await import('../../src/lib/server/log');
    const { snapshotAndReset } = await import('../../src/lib/server/metrics');
    const said = vi.spyOn(log, 'error').mockImplementation(() => {});
    await expect(auditEvent('system', 'test.unwritten', { secret })).resolves.toBeUndefined(); // his path is never blocked
    return { said: said.mock.calls, counted: snapshotAndReset().failOpen as Record<string, number>, queued: queued.mock.calls };
  };

  it('no audit store at all: said, counted, and the store is not touched', async () => {
    const getPool = vi.fn();
    const r = await write({ storeConfigured: () => false, getPool });
    expect(getPool).not.toHaveBeenCalled();
    expect(r.said).toEqual([['audit_store_unavailable', { eventType: 'test.unwritten' }]]);
    expect(r.counted.audit_store_unavailable).toBe(1);
    expect(JSON.stringify(r.said)).not.toContain(secret);
  });

  it('a write that fails: said by its kind only, counted, and kept for later with its words', async () => {
    const r = await write({ storeConfigured: () => true, getPool: () => ({ query: async () => { throw new Error('store gone'); } }) });
    expect(r.said).toEqual([['audit_write_failed', { eventType: 'test.unwritten' }]]);
    expect(r.counted.audit_write_failed).toBe(1);
    expect(r.queued).toEqual([['system', 'test.unwritten', { secret }]]);
  });
});

describe.skipIf(!HAVE_DB)('what the chain check looked at (Tier 1)', () => {
  let chain: typeof import('../../src/lib/server/chain-check');
  let pool: pg.Pool;
  let owner: pg.Client;
  const admin = { accountId: randomUUID(), role: 'admin' };
  beforeAll(async () => {
    vi.resetModules();
    chain = await import('../../src/lib/server/chain-check');
    pool = (await import('../../src/lib/server/db')).getPool('audit') as unknown as pg.Pool;
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
  /** the next walk's connection, with `step` run in the middle of it, just after the chain itself was checked */
  const during = (step: (query: (sql: string) => Promise<pg.QueryResult>) => Promise<void>) => {
    const real = pool.connect.bind(pool);
    vi.spyOn(pool, 'connect').mockImplementationOnce((async () => {
      const client = await real();
      const query = client.query.bind(client) as (...a: unknown[]) => Promise<pg.QueryResult>;
      const release = client.release.bind(client);
      client.query = (async (...a: unknown[]) => { const r = await query(...a); if (((a[0] as { text?: string }).text ?? String(a[0])).includes('verify_chain')) await step(query); return r; }) as never;
      client.release = ((...a: []) => { client.query = query as never; client.release = release; release(...a); }) as never;
      return client;
    }) as never);
  };

  it('an entry written while it runs is not counted as checked; the check can only read, and only for two minutes', async () => {
    const before = (await owner.query('SELECT count(*)::int n FROM audit.log')).rows[0].n;
    const limits: string[] = [];
    during(async (query) => {
      await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ('system', 'test.meanwhile', '{}')`);
      limits.push((await query('SHOW statement_timeout')).rows[0].statement_timeout, (await query('SHOW transaction_read_only')).rows[0].transaction_read_only);
    });
    expect((await chain._walkForTests()).rowsChecked).toBe(before);
    expect(limits).toEqual(['2min', 'on']);
  });

  it('a check that fails says so, is not logged as a check, and gives its connection back clean; the next one works', async () => {
    chain._resetForTests();
    during(async () => { throw new Error('store gone'); });
    await expect(chain.checkChain(admin)).rejects.toThrow('store gone');
    expect(pool.idleCount).toBe(pool.totalCount);
    const open = await owner.query(`SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND state LIKE 'idle in transaction%'`);
    expect(open.rowCount).toBe(0);
    expect((await owner.query(`SELECT 1 FROM audit.log WHERE event_type = 'audit.chain_checked' AND actor = $1`, [admin.accountId])).rowCount).toBe(0);
    expect((await chain.checkChain(admin)).state).toBe('intact');
  });

  it('a check is used again for less than 30 seconds, then the chain is looked at again', async () => {
    chain._resetForTests();
    const t = Date.now();
    vi.useFakeTimers({ toFake: ['Date'], now: t });
    const looked = async (at: number) => { vi.setSystemTime(at); return Date.parse((await chain.checkChain(admin)).checkedAt); };
    expect(await looked(t)).toBe(t);
    expect(await looked(t + 29_999)).toBe(t);
    expect(await looked(t + 30_000)).toBe(t + 30_000);
  });

  it('never checked is "never"; an entry with nothing in it is not called intact', async () => {
    const at = new Date('2026-12-01T10:00:00.000Z');
    const query = vi.spyOn(pool, 'query');
    query.mockResolvedValueOnce({ rows: [] } as never);
    expect(await chain.lastCheck()).toBeNull();
    query.mockResolvedValueOnce({ rows: [{ at, meta: null }] } as never);
    expect(await chain.lastCheck()).toEqual({ at: at.toISOString(), intact: false, rows: 0 });
  });
});
