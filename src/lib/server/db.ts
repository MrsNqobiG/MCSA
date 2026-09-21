import pg from 'pg';
import { env } from './env';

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
  pools.set(store, pool);
  return pool;
}

export function storeConfigured(store: Store): boolean {
  return Boolean(urlFor(store));
}
