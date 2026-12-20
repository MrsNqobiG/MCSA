import { describe, it, expect, beforeAll } from 'vitest';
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
    expect(snap.failOpen.db_connection_dropped).toBeGreaterThanOrEqual(1);
    const again = await pool.query('SELECT pg_backend_pid() AS pid');
    expect(again.rows[0].pid).not.toBe(pid); // a fresh connection answered

    // and a person is told: the investigative background_failures detector carries the count
    const mon = db.getPool('monitor');
    const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg, only: ['background_failures'], metrics: snap });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].summary.dbConnectionsDropped).toBeGreaterThanOrEqual(1);
  });

  it('GC6 (CI gameday, 20 Dec): a connection killed while CHECKED OUT, mid-transaction, never takes the process down', async () => {
    const fatal: unknown[] = [];
    const onFatal = (e: unknown) => fatal.push(e);
    process.on('uncaughtException', onFatal);
    try {
      for (const store of ['operational', 'clinical', 'audit'] as const) {
        if (!db.storeConfigured(store)) continue;
        const client = await db.getPool(store).connect(); // held, as decideReport, a claim or a sweep holds it
        try {
          await client.query('BEGIN');
          const pid = (await client.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
          expect((await owner.query('SELECT pg_terminate_backend($1) AS ok', [pid])).rows[0].ok).toBe(true);
          await new Promise((r) => setTimeout(r, 500)); // the socket closes; the client emits 'error' while held
          await expect(client.query('SELECT 1')).rejects.toBeTruthy(); // the caller is told by the rejected query
        } finally {
          client.release(true); // a broken client is destroyed, never returned to the pool
        }
        expect((await db.getPool(store).query('SELECT 1 AS one')).rows[0].one, store).toBe(1); // a fresh connection answers
      }
      expect(fatal, 'no unhandled error event').toEqual([]);
    } finally {
      process.off('uncaughtException', onFatal);
    }
  });
});
