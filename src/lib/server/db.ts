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
  // L942 (sixteenth review): "Query read timeout" means only that THIS side stopped waiting. The statement may still run, a ROLLBACK
  // would wait behind it, and release() would then hand a busy connection to the next man. So it is closed at once: a ROLLBACK
  // after it fails at once, the pool throws it away, and PostgreSQL takes the open transaction back. For every transaction here.
  pool.on('connect', (client) => {
    client.on('error', dropped);
    (client as { query: unknown }).query = (...a: unknown[]) => {
      const answer = Reflect.apply(Object.getPrototypeOf(client).query, client, a); // looked up at each call, so the driver's own stays the one in charge
      if (answer instanceof Promise) answer.catch((e: unknown) => { if (e instanceof Error && e.message === 'Query read timeout') void client.end().catch(() => {}); });
      return answer;
    };
  });
  pools.set(store, pool);
  return pool;
}

/** F42: at shutdown only. Waits for queries still running. */
export async function closePools(): Promise<void> {
  await Promise.allSettled([...pools.values()].map((p) => p.end()));
}

export function storeConfigured(store: Store): boolean {
  return Boolean(urlFor(store));
}
