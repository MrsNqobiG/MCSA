import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * L819 (operator, 17 Dec: "you recommend one"; recommended: 8 s a statement, 15 s for an open transaction doing nothing).
 * The app's own 8 s limit only stops WAITING: the database went on with the statement, so a request that had already
 * answered "failed" could still write, even after a man's data was deleted. Now the database itself ends it.
 * Real database: each connection is asked for the limits it is really running under.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_MONITOR);
if (!HAVE_DB) console.error('TIER-1 db-server-timeouts SKIPPED: database not configured. Not closable on a skip.');

type Q = { query: (sql: string) => Promise<{ rows: Record<string, string>[] }> };
const limits = async (q: Q) => [
  (await q.query('SHOW statement_timeout')).rows[0].statement_timeout,
  (await q.query('SHOW idle_in_transaction_session_timeout')).rows[0].idle_in_transaction_session_timeout
];
const queryMs = (arg: unknown) => (typeof arg === 'object' && arg ? (arg as { query_timeout?: number }).query_timeout : undefined);

describe.skipIf(!HAVE_DB)('the database itself ends what runs too long (L819)', () => {
  let db: typeof import('../../src/lib/server/db');
  beforeAll(async () => { db = await import('../../src/lib/server/db'); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('every store: 8 s for a statement, 15 s for an open transaction doing nothing', async () => {
    for (const store of ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'] as const)
      if (db.storeConfigured(store)) expect(await limits(db.getPool(store)), store).toEqual(['8s', '15s']);
  });

  it('the attempt counter has its own connections, and the same limits', async () => {
    const rl = await import('../../src/lib/server/ratelimit');
    await rl.limited('l819:' + Date.now(), 5, 60_000);
    const s = rl._poolStats();
    const opened = [s.authPool, s.floodPool, s.signinPool].filter((p): p is pg.Pool => !!p);
    expect(opened.length).toBeGreaterThan(0);
    for (const p of opened) expect(await limits(p)).toEqual(['8s', '15s']);
  });

  it('a background job may wait on another store for 2 minutes, and its connection goes back as it was', async () => {
    const { runOnce } = await import('../../src/lib/server/run-once');
    const inside = await runOnce('operational', 'l819', (q) => limits(q));
    expect(inside).toEqual({ ran: true, result: ['8s', '2min'] });
    expect(await limits(db.getPool('operational'))).toEqual(['8s', '15s']);
  });

  it('the admin\'s chain check really gets its 2 minutes: the app no longer stops waiting at 8 s', async () => {
    const { _walkForTests } = await import('../../src/lib/server/chain-check');
    const spy = vi.spyOn(pg.Client.prototype, 'query');
    await _walkForTests();
    const long = spy.mock.calls.map(([a]) => a as unknown).filter((a) => /verify_chain|FROM audit\.log/.test(typeof a === 'string' ? a : (a as { text?: string })?.text ?? ''));
    expect(long).toHaveLength(2);
    for (const a of long) expect(queryMs(a)).toBeGreaterThan(120_000);
  });

  it('the monitor\'s own walk of the chain gets the same room, then the usual limit is back', async () => {
    const client = await db.getPool('monitor').connect();
    try {
      await client.query('BEGIN');
      let during: string[] = [], waits: number | undefined;
      const q = async (sql: string | pg.QueryConfig, params?: unknown[]) => {
        if (typeof sql !== 'string' && /audit_chain_broken_at/.test(sql.text)) { during = await limits(client); waits = queryMs(sql); }
        return client.query(sql as string, params);
      };
      await runDetectors({ q, now: new Date(), cfg, metrics: null, only: ['audit_chain_broken'] });
      expect(during[0]).toBe('2min');
      expect(waits).toBeGreaterThan(120_000);
      expect((await limits(client))[0]).toBe('8s');
    } finally { await client.query('ROLLBACK').catch(() => {}); client.release(); }
  });

  // review of L819: the evidence pack walked the chain a second time under the usual 8 s. With a long log that ended the
  // whole round, the tamper alert with it: the one time it matters.
  const slowWalk = (onWalk: () => void) => {
    const real = pg.Client.prototype.query as (...a: unknown[]) => unknown;
    return vi.spyOn(pg.Client.prototype, 'query').mockImplementation(function (this: pg.Client, ...a: unknown[]) {
      const c = a[0] as string | { text?: string; query_timeout?: number };
      const text = typeof c === 'string' ? c : c?.text ?? '';
      if (!/SELECT monitor\.audit_chain_broken_at/.test(text)) return real.apply(this, a);
      onWalk();
      // a walk that takes a minute: it fails unless this one was given the time, and it finds entry 41 changed
      return queryMs(c)! > 60_000 ? real.call(this, 'SELECT 41::bigint AS broken, 41::bigint AS id') : Promise.reject(new Error('canceling statement due to statement timeout'));
    } as never);
  };
  const owner = async (sql: string) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(sql)).rows; } finally { await c.end(); } };
  const clear = () => owner(`DELETE FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'; DELETE FROM monitor.incidents WHERE detector = 'audit_chain_broken'; DELETE FROM monitor.alerts WHERE detector = 'audit_chain_broken'`);

  it('a changed log that takes a minute to walk: the alert AND the evidence pack are kept, from one walk', async () => {
    const { monitorTick } = await import('../../src/lib/server/monitor');
    await clear();
    let walks = 0;
    slowWalk(() => { walks++; });
    try {
      await monitorTick();
      expect(await owner(`SELECT count(*)::int n FROM monitor.alerts WHERE detector = 'audit_chain_broken'`)).toEqual([{ n: 1 }]);
      expect(await owner(`SELECT affected_record_ids AS ids FROM monitor.evidence_packs WHERE trigger = 'audit_chain_broken'`)).toEqual([{ ids: [{ auditLogId: 41 }] }]);
      expect(walks).toBe(1);
    } finally { vi.restoreAllMocks(); await clear(); }
  });

  it('no other alert waits for the walk: they are saved, and the round\'s lock is free, before it starts', async () => {
    const { monitorTick } = await import('../../src/lib/server/monitor');
    let free: Promise<unknown> | null = null;
    slowWalk(() => { free ??= owner(`SELECT pg_try_advisory_xact_lock(hashtext('mcsa.job.monitor-tick')) AS free`); });
    try { await monitorTick(); expect(await free).toEqual([{ free: true }]); }
    finally { vi.restoreAllMocks(); await clear(); }
  });
});
