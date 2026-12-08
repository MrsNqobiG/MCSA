import pg from 'pg';
import { env } from './env';
import { log } from './log';
import { recordFailOpen } from './metrics';

/**
 * One connection pool per store, each with its own credential (Gate 0.1).
 * The per-store credentials ARE the isolation enforcement — there is no
 * shared "app" superuser connection anywhere in the app.
 * The crisis card path never touches any of these.
 */
type Store = 'operational' | 'clinical' | 'analytics' | 'audit' | 'channel' | 'monitor';

function urlFor(store: Store): string | undefined {
  const e = env();
  return {
    operational: e.PG_URL_OPERATIONAL,
    clinical: e.PG_URL_CLINICAL,
    analytics: e.PG_URL_ANALYTICS,
    audit: e.PG_URL_AUDIT,
    channel: e.PG_URL_CHANNEL,
    monitor: e.PG_URL_MONITOR
  }[store];
}

const pools = new Map<Store, pg.Pool>();
const probes = new Map<Store, pg.Pool>();
let ended = false;
const refuseAfterShutdown = (store: Store) => {
  // L927b: after shutdown a late caller must not quietly build a pool nothing will close (the process would linger)
  if (ended) throw new Error(`store '${store}' is closed: the server is shutting down`);
};

/** L925c (gate): the client-side cut per store pool. It must not undercut the role's server-side statement_timeout
 * (tools/role-timeouts.mjs), or a role override is dead: the monitor's 60 s chain check would be cut at 8 s. Only the
 * monitor's tick and status use that pool, never the crisis path. Checked in tests/unit/pool-timeouts.test.ts. */
export const queryTimeoutFor = (store: Store): number => (store === 'monitor' ? 65_000 : 8_000);

export function getPool(store: Store): pg.Pool {
  const existing = pools.get(store);
  if (existing) return existing;
  refuseAfterShutdown(store);
  const url = urlFor(store);
  if (!url) {
    throw new Error(`store '${store}' is not configured (set PG_URL_${store.toUpperCase()}); ` +
      `the crisis help path does not depend on this and keeps working`);
  }
  const pool = new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 4000, query_timeout: queryTimeoutFor(store) });
  // L62: PostgreSQL ending an IDLE connection (restart, failover, pg_terminate_backend) makes the
  // pool emit 'error'. Unheard, Node treats it as fatal and the whole server exits. The pool
  // already discards that client and opens a new one on the next query — so: log the store and
  // the error code (never a query, parameter or row), count it for the monitor, and carry on.
  // L922 (CI gameday): a connection killed while a request HOLDS it (pool.connect(), e.g. mid-claim) emits 'error' on the
  // CLIENT, which the pool does not listen to; unheard, the server exited and /help came back without numbers. So every
  // client carries its own listener from the moment it connects, and that is where the drop is logged and counted. The
  // pool re-emits an idle client's error: it still needs a listener (or Node exits), but counts nothing a second time.
  // pg emits 'error' TWICE for one held client (the server's FATAL message, then the socket's end): one drop is counted
  // once, and the listener stays on so the second emission is heard too. The code goes in `reason` (log.ts allows it).
  pool.on('connect', (client: pg.PoolClient) => {
    let heard = false;
    client.on('error', (err: Error & { code?: string }) => {
      if (heard) return;
      heard = true;
      log.error('db_connection_dropped', { store, reason: err.code ?? 'unknown' });
      recordFailOpen('db_connection_dropped');
    });
  });
  pool.on('error', () => { /* heard and counted by the client's own listener above */ });
  pools.set(store, pool);
  return pool;
}

export function storeConfigured(store: Store): boolean {
  return Boolean(urlFor(store));
}

/**
 * L926b (gate): the readiness probe's OWN pool per store — one connection, its connect and query cut at `budgetMs` — so a
 * probe never queues on the app pools that tickets, claims and check-ins use (pg-pool's queue is FIFO and a queued
 * query cannot be withdrawn).
 */
export function probePool(store: Store, budgetMs: number): pg.Pool {
  const existing = probes.get(store);
  if (existing) return existing;
  refuseAfterShutdown(store);
  const url = urlFor(store);
  if (!url) throw new Error(`store '${store}' is not configured`);
  const pool = new pg.Pool({ connectionString: url, max: 1, connectionTimeoutMillis: budgetMs, query_timeout: budgetMs, idleTimeoutMillis: 30_000 });
  pool.on('error', () => { /* an idle probe connection dropped: the next probe opens a new one and reports what it finds */ });
  pool.on('connect', (c: pg.PoolClient) => { c.on('error', () => {}); });
  probes.set(store, pool);
  return pool;
}

/** L927: close every store pool (graceful shutdown); after this, getPool() refuses instead of rebuilding (L927b). */
export async function endPools(): Promise<void> {
  ended = true;
  const all = [...pools.values(), ...probes.values()];
  pools.clear();
  probes.clear();
  await Promise.allSettled(all.map((p) => p.end()));
}
