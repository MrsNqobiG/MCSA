import pg from 'pg';
import { createHmac } from 'node:crypto';
import { env } from './env';
import { log } from './log';
import { recordFailOpen } from './metrics';

/**
 * L94 — Step-up item 4: rate limits shared across every server process (ASVS L84: "rate limits run per process";
 * behind several servers, each process's own Map allowed N× the limit).
 *   - One row per key in operational.rate_buckets, counted in ONE atomic statement (no read-then-write race).
 *   - The key is a keyed hash (HMAC-SHA-256, the server's SESSION_SECRET): a handle, account id or address is never
 *     stored.
 *   - Its own tiny pool, never the sign-in pool (plan guardrail G4: a burst of limit checks must not starve sessions).
 *   - A small time budget (300 ms for auth/write limits: enough for a cold connection; 50 ms when the help path marks a
 *     flood, which must never slow a help request). If the shared store is slow, stalled or down, this process's own
 *     count answers instead:
 *     degraded (per process, as before L94), never "no limit", never a hung request. The fall-back is counted for the
 *     monitor.
 * NEVER applied to the crisis path: help requests are only marked (flood.ts), never refused.
 */
/** auth/write limits: covers a cold connection on a fresh process (a 50 ms budget fell back on every first call — L95 test) */
export const LIMIT_BUDGET_MS = 300;
let pool: pg.Pool | null = null;
function limiterPool(): pg.Pool | null {
  if (pool) return pool;
  let url: string | undefined;
  try { url = env().PG_URL_OPERATIONAL; } catch { return null; } // no valid environment (a unit test): this process counts alone
  if (!url) return null;
  pool = new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 1000, query_timeout: 1000, idleTimeoutMillis: 30_000 });
  pool.on('error', (err: Error & { code?: string }) => { log.error('limiter_connection_dropped', { code: err.code ?? 'unknown' }); });
  return pool;
}

const keyHash = (key: string): Buffer => createHmac('sha256', env().SESSION_SECRET).update('mcsa-rate:' + key).digest();

/** The pre-L94 per-process count: the fall-back when the shared store does not answer within the budget. */
const local = new Map<string, { n: number; reset: number }>();
function localCount(key: string, windowMs: number, add: boolean): number {
  const now = Date.now();
  const b = local.get(key);
  if (!b || now > b.reset) { if (!add) return 0; local.set(key, { n: 1, reset: now + windowMs }); return 1; }
  if (add) b.n++;
  return b.n;
}

function withinBudget<T>(p: Promise<T>, budgetMs: number): Promise<T | undefined> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(undefined), budgetMs);
    p.then((v) => { clearTimeout(t); resolve(v); }, () => { clearTimeout(t); resolve(undefined); });
  });
}

/** Count one more for `key` in the window and return the count (shared if possible, else this process's). */
export async function count(key: string, windowMs: number, budgetMs = LIMIT_BUDGET_MS): Promise<number> {
  const local1 = localCount(key, windowMs, true); // always kept, so a fall-back mid-window still has history
  const p = limiterPool();
  if (!p) return local1;
  const shared = await withinBudget(
    p.query(
      `INSERT INTO operational.rate_buckets (key_hash, n, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2))
       ON CONFLICT (key_hash) DO UPDATE SET
         n = CASE WHEN operational.rate_buckets.reset_at < now() THEN 1 ELSE operational.rate_buckets.n + 1 END,
         reset_at = CASE WHEN operational.rate_buckets.reset_at < now() THEN now() + make_interval(secs => $2) ELSE operational.rate_buckets.reset_at END
       RETURNING n`,
      [keyHash(key), windowMs / 1000]
    ).then((r) => r.rows[0].n as number),
    budgetMs
  );
  if (shared === undefined) { recordFailOpen('limiter_local_fallback'); return local1; }
  return Math.max(shared, local1);
}

/** L96: windows that ended over an hour ago are removed (run once at a time, from the hourly housekeeping). */
export async function purgeRateBuckets(): Promise<number> {
  const { runOnce } = await import('./run-once');
  const run = await runOnce('operational', 'rate-bucket-purge', async (q) => (await q.query(`DELETE FROM operational.rate_buckets WHERE reset_at < now() - interval '1 hour'`)).rowCount ?? 0);
  return run.ran ? run.result : 0;
}

/** Count this attempt; true when it is over `max` in the window. For auth and write endpoints — never the crisis path. */
export async function limited(key: string, max: number, windowMs: number): Promise<boolean> {
  return (await count(key, windowMs)) > max * multiplier();
}

/** L95: the test-only scale on every auth/write limit (env RATE_LIMIT_MULTIPLIER; production refuses it). Default 1. */
function multiplier(): number {
  try { return env().RATE_LIMIT_MULTIPLIER ?? 1; } catch { return 1; }
}

/** Read a bucket WITHOUT counting — for limits on failures, where only a failed attempt is counted (via `limited`). */
export async function overLimit(key: string, max: number): Promise<boolean> {
  const l = localCount(key, 0, false);
  const p = limiterPool();
  if (!p) return l >= max;
  const shared = await withinBudget(
    p.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1 AND reset_at >= now()`, [keyHash(key)]).then((r) => (r.rows[0]?.n as number | undefined) ?? 0),
    LIMIT_BUDGET_MS
  );
  return Math.max(shared ?? 0, l) >= max * multiplier();
}
