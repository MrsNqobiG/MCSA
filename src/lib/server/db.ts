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

export function getPool(store: Store): pg.Pool {
  const existing = pools.get(store);
  if (existing) return existing;
  const url = urlFor(store);
  if (!url) {
    throw new Error(`store '${store}' is not configured (set PG_URL_${store.toUpperCase()}); ` +
      `the crisis help path does not depend on this and keeps working`);
  }
  const pool = new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 4000, query_timeout: 8000 });
  // L62: PostgreSQL ending an IDLE connection (restart, failover, pg_terminate_backend) makes the
  // pool emit 'error'. Unheard, Node treats it as fatal and the whole server exits. The pool
  // already discards that client and opens a new one on the next query — so: log the store and
  // the code (never a query, parameter or row), count it for the monitor, and carry on.
  const dropped = (err: Error & { code?: string }) => {
    log.error('db_connection_dropped', { store, code: err.code ?? 'unknown' });
    recordFailOpen('db_connection_dropped');
  };
  pool.on('error', dropped);
  // GC6 (CI gameday, 20 Dec): the pool hears only IDLE clients. A client CHECKED OUT (a transaction, a claim, a
  // sweep) whose connection drops emits 'error' on itself; unheard, the whole server exits and help loses its
  // numbers. Every client the pool opens gets the same listener; the holder still learns from its rejected query.
  pool.on('connect', (client) => { client.on('error', dropped); });
  pools.set(store, pool);
  return pool;
}

/** After a failure inside a transaction. One that timed out may still be running there, and whoever gets the connection next would wait
 *  behind it (that can be a request for a person), so it is closed instead of handed back. */
export async function giveBack(client: pg.PoolClient, e: unknown): Promise<void> {
  if (e instanceof Error && /timeout/i.test(e.message)) return client.release(true);
  await client.query('ROLLBACK').then(() => client.release(), () => client.release(true));
}

/** F42: at shutdown only. Waits for queries still running. */
export async function closePools(): Promise<void> {
  await Promise.allSettled([...pools.values()].map((p) => p.end()));
}

export function storeConfigured(store: Store): boolean {
  return Boolean(urlFor(store));
}
