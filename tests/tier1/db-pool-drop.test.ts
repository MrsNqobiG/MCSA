import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * L62 — found 30 Sep in a local e2e log: when PostgreSQL ends an IDLE pooled connection (a restart,
 * a failover, an operator's pg_terminate_backend — "terminating connection due to administrator
 * command"), node-postgres emits 'error' on the pool. Nothing listened, so Node treated it as an
 * unhandled 'error' event and the WHOLE SERVER PROCESS EXITED. The help card lives in the phone's
 * cache and survives that; every other request, and the Tier-1 broadcast/sweep, did not.
 *
 * Written first. Real database: the owner terminates the pool's idle backend, the way a restart
 * would. The server must: stay up; count the drop (numbers, never content); answer the next query
 * on a fresh connection; and the monitor's background_failures detector must surface it.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR);
if (!HAVE_DB) console.error('TIER-1 db-pool-drop SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a dropped database connection never takes the server down (L62)', () => {
  let db: typeof import('../../src/lib/server/db');
  let metrics: typeof import('../../src/lib/server/metrics');
  let owner: pg.Client;

  beforeAll(async () => {
    db = await import('../../src/lib/server/db');
    metrics = await import('../../src/lib/server/metrics');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });

  it('every store pool listens for errors', () => {
    for (const store of ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'] as const) {
      if (!db.storeConfigured(store)) continue;
      expect(db.getPool(store).listenerCount('error'), store).toBeGreaterThanOrEqual(1);
    }
  });

  it('the idle connection is killed from the database side: counted, the process lives, the next query works', async () => {
    const pool = db.getPool('operational');
    metrics.snapshotAndReset();
    const pid = (await pool.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number; // client returns to the pool idle
    const killed = (await owner.query('SELECT pg_terminate_backend($1) AS ok', [pid])).rows[0].ok;
    expect(killed).toBe(true);
    // give the pool time to notice the socket closing (the 'error' event is asynchronous)
    await new Promise((r) => setTimeout(r, 500));
    const snap = metrics.snapshotAndReset();
    expect(snap.failOpen.db_connection_dropped).toBe(1); // L922: one drop, counted once
    const again = await pool.query('SELECT pg_backend_pid() AS pid');
    expect(again.rows[0].pid).not.toBe(pid); // a fresh connection answered

    // and a person is told: the investigative background_failures detector carries the count
    const mon = db.getPool('monitor');
    const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg, only: ['background_failures'], metrics: snap });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].summary.dbConnectionsDropped).toBeGreaterThanOrEqual(1);
  });

  // L922 (CI gameday, 7 Dec): a connection killed while a request HOLDS it (pool.connect(), mid-claim) emits 'error' on the
  // CLIENT, not the pool — the pool only listens to idle clients. Unheard, the server process exited and /help came back
  // without numbers. Every client the pool opens must carry its own listener.
  it('a connection killed while checked out is heard too: counted, the process lives, the next query works', async () => {
    const pool = db.getPool('operational');
    const client = await pool.connect();
    metrics.snapshotAndReset();
    const pid = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
    expect(client.listenerCount('error'), 'the held client listens for errors').toBeGreaterThanOrEqual(1);
    const errors: unknown[] = [];
    const onUncaught = (e: unknown) => errors.push(e);
    process.on('uncaughtException', onUncaught);
    try {
      expect((await owner.query('SELECT pg_terminate_backend($1) AS ok', [pid])).rows[0].ok).toBe(true);
      await new Promise((r) => setTimeout(r, 500));
    } finally {
      process.off('uncaughtException', onUncaught);
      client.release(true); // a broken client is destroyed, never returned
    }
    expect(errors).toEqual([]);
    // pg emits 'error' twice for a held client (FATAL message, then socket end): still ONE drop for the person reading it
    expect(metrics.snapshotAndReset().failOpen.db_connection_dropped).toBe(1);
    expect((await pool.query('SELECT 1 AS ok')).rows[0].ok).toBe(1);
  });

  // L922 (gate): gameday's case — the backend dies WHILE a query runs on a held client. The query rejects (the caller's
  // own catch answers), the process lives, the drop is counted once, and the error code reaches the log.
  it('a connection killed mid-query on a held client: the query rejects, the process lives, counted once with its code', async () => {
    const pool = db.getPool('operational');
    const client = await pool.connect();
    metrics.snapshotAndReset();
    const pid = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
    const errors: unknown[] = [];
    const onUncaught = (e: unknown) => errors.push(e);
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(' ')); });
    process.on('uncaughtException', onUncaught);
    try {
      // the outcome is captured at once (as a request handler's own await would): the rejection can land before the
      // terminate call returns, and an unheard rejection would be reported by vitest, not by this test (CI, f7cfe1b)
      const running = client.query('SELECT pg_sleep(5)').then(() => null, (e: unknown) => e);
      await new Promise((r) => setTimeout(r, 200));
      expect((await owner.query('SELECT pg_terminate_backend($1) AS ok', [pid])).rows[0].ok).toBe(true);
      expect(await running, 'the running query rejects').toBeTruthy();
      await new Promise((r) => setTimeout(r, 500));
    } finally {
      process.off('uncaughtException', onUncaught);
      spy.mockRestore();
      client.release(true);
    }
    expect(errors).toEqual([]);
    expect(metrics.snapshotAndReset().failOpen.db_connection_dropped).toBe(1);
    const drop = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((j) => j?.msg === 'db_connection_dropped');
    expect(drop, 'the drop is logged').toBeTruthy();
    expect(typeof drop.reason).toBe('string');
    expect(Object.keys(drop).filter((k) => k.startsWith('_dropped_'))).toEqual([]);
    expect((await pool.query('SELECT 1 AS ok')).rows[0].ok).toBe(1);
  });
});
