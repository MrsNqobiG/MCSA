import pg from 'pg';
import { createHmac } from 'node:crypto';
import { env } from './env';
import { log } from './log';
import { recordFailOpen } from './metrics';

/**
 * L95 — Step-up item 4: rate limits shared across every server process (ASVS L84: "rate limits run per process";
 * behind several servers, each process's own Map allowed N× the limit).
 *   - One row per key in operational.rate_buckets, counted in ONE atomic statement (no read-then-write race).
 *   - The key is a keyed hash (HMAC-SHA-256, the server's SESSION_SECRET): a handle, account id or address is never
 *     stored.
 *   - A time budget: 300 ms for auth/write limits (enough for a cold connection); 50 ms when the help path marks a
 *     flood, which must never slow a help request. If the shared store is slow, stalled or down, this process's own
 *     count answers instead — degraded, never "no limit", never a hung request — and the fall-back is counted.
 * L98 (from the L95 security review):
 *   - the help path's flood counting has its OWN pool: a flood of help requests (which are never limited) cannot use
 *     up the connections the auth limits need;
 *   - no queue builds behind a stalled store: once MAX_WAITING queries wait for a pool's connections, further counts
 *     answer locally at once (node-postgres cannot cancel a queued query, so none is added);
 *   - security-critical limits (sign-in codes, recovery, enrolment, sign-up) count at HALF their limit while this
 *     process is counting alone, so losing the shared store makes them stricter, not looser.
 * L99/L100 (from the L98 and L99 security reviews): security-critical keys never share a lane with ordinary traffic,
 * and the two kinds of critical key never share one with each other:
 *   - 'account' lane: sign-in codes and enrolment (mfa:, mfa-enrol:, passkey-enrol:) — reachable only after a correct
 *     passphrase, so outsiders cannot fill it;
 *   - 'unauth' lane: recovery and sign-up (recover:, signup:) — open to anyone, so flooding it touches only itself.
 * L102 (from the L100 review): sign-in codes (mfa:) get a lane of their own — enrolment keys are reachable by any
 * signed-in session, so they must not share it; one key never has more than one query in flight (a single principal
 * cannot fill a lane); and a key already over its limit on this process is refused without asking the store (the
 * limiter is never a free flood tool).
 * A busy or stalled lane is NEVER a blanket refusal (L99 tried that; an outsider flooding recovery could then lock every
 * on-call expert out of signing in — a denial of service on the people the crisis path needs). Critical keys fall
 * back to this process's own count at HALF their limit instead.
 * NEVER applied to the crisis path: help requests are only marked (flood.ts), never refused.
 */
export const LIMIT_BUDGET_MS = 300;
/** queued queries allowed per limiter pool before counts go local without queueing */
export const MAX_WAITING = 4;
const CRITICAL = ['mfa:', 'mfa-enrol:', 'recover:', 'passkey-enrol:', 'signup:'];
type Lane = 'auth' | 'flood' | 'signin' | 'account' | 'unauth';
const pools: Record<Lane, pg.Pool | null> = { auth: null, flood: null, signin: null, account: null, unauth: null };
const ACCOUNT_BOUND = ['mfa-enrol:', 'passkey-enrol:'];
const isCritical = (key: string) => CRITICAL.some((p) => key.startsWith(p));
const laneFor = (key: string): Lane =>
  key.startsWith('mfa:') ? 'signin' : ACCOUNT_BOUND.some((p) => key.startsWith(p)) ? 'account' : isCritical(key) ? 'unauth' : 'auth';
const inflight = new Set<string>();
let queriesIssued = 0;
/** For tests: how many shared-store queries this process has issued. */
export const _queriesIssued = () => queriesIssued;

function limiterPool(lane: Lane): pg.Pool | null {
  const existing = pools[lane];
  if (existing) return existing;
  let url: string | undefined;
  try { url = env().PG_URL_OPERATIONAL; } catch { return null; } // no valid environment (a unit test): this process counts alone
  if (!url) return null;
  const p = new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 1000, query_timeout: 1000, idleTimeoutMillis: 30_000 });
  p.on('error', (err: Error & { code?: string }) => { log.error('limiter_connection_dropped', { code: err.code ?? 'unknown' }); });
  pools[lane] = p;
  return p;
}

/** For tests: the two lanes' pools and their queue depth. Numbers only. */
export function _poolStats() {
  const s = (p: pg.Pool | null) => (p ? { total: p.totalCount, idle: p.idleCount, waiting: p.waitingCount } : null);
  return { auth: s(pools.auth), flood: s(pools.flood), signin: s(pools.signin), account: s(pools.account), unauth: s(pools.unauth), authPool: pools.auth, floodPool: pools.flood, signinPool: pools.signin, accountPool: pools.account, unauthCriticalPool: pools.unauth };
}

const keyHash = (key: string): Buffer => createHmac('sha256', env().SESSION_SECRET).update('mcsa-rate:' + key).digest();

/** The per-process count: the fall-back when the shared store does not answer within the budget. */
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

const BUSY = Symbol('busy');
/** Ask the shared store, unless its pool is already backed up (then: BUSY at once, nothing queued). undefined = no answer. */
function shared<T>(lane: Lane, key: string, run: (p: pg.Pool) => Promise<T>, budgetMs: number): Promise<T | undefined | typeof BUSY> {
  const p = limiterPool(lane);
  if (!p) return Promise.resolve(undefined);
  if (p.waitingCount >= MAX_WAITING) return Promise.resolve(BUSY);
  const flight = lane + '|' + key;
  if (inflight.has(flight)) return Promise.resolve(BUSY); // L102: one query per key at a time
  inflight.add(flight);
  queriesIssued++;
  const q = run(p);
  q.then(() => inflight.delete(flight), () => inflight.delete(flight));
  return withinBudget(q, budgetMs);
}

/** Count one more for `key` in the window; returns the count and whether the shared store answered. */
async function countDetailed(key: string, windowMs: number, budgetMs: number, lane: Lane, overAbove?: number): Promise<{ n: number; shared: boolean; busy: boolean }> {
  const local1 = localCount(key, windowMs, true); // always kept, so a fall-back mid-window still has history
  if (!limiterPool(lane)) return { n: local1, shared: false, busy: false };
  if (overAbove !== undefined && local1 > overAbove) return { n: local1, shared: false, busy: false }; // L102: already over here
  const n = await shared(lane, key, (p) => p.query(
    `INSERT INTO operational.rate_buckets (key_hash, n, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (key_hash) DO UPDATE SET
       n = CASE WHEN operational.rate_buckets.reset_at < now() THEN 1 ELSE operational.rate_buckets.n + 1 END,
       reset_at = CASE WHEN operational.rate_buckets.reset_at < now() THEN now() + make_interval(secs => $2) ELSE operational.rate_buckets.reset_at END
     RETURNING n`,
    [keyHash(key), windowMs / 1000]
  ).then((r) => r.rows[0].n as number), budgetMs);
  if (n === BUSY) { recordFailOpen('limiter_local_fallback'); return { n: local1, shared: false, busy: true }; }
  if (n === undefined) { recordFailOpen('limiter_local_fallback'); return { n: local1, shared: false, busy: false }; }
  return { n: Math.max(n, local1), shared: true, busy: false };
}

/** Count one more for `key` and return the count. Lane 'flood' is the help path's own pool (L98). */
export async function count(key: string, windowMs: number, budgetMs = LIMIT_BUDGET_MS, lane: Lane = 'auth'): Promise<number> {
  return (await countDetailed(key, windowMs, budgetMs, lane)).n;
}

/** L98: while this process counts alone, a security-critical limit is halved (stricter, never looser). */
const effectiveMax = (key: string, max: number, isShared: boolean) =>
  (!isShared && isCritical(key) ? Math.max(1, Math.floor(max / 2)) : max) * multiplier();

/** L96: windows that ended over an hour ago are removed (run once at a time, from the hourly housekeeping). */
export async function purgeRateBuckets(): Promise<number> {
  const { runOnce } = await import('./run-once');
  const run = await runOnce('operational', 'rate-bucket-purge', async (q) => (await q.query(`DELETE FROM operational.rate_buckets WHERE reset_at < now() - interval '1 hour'`)).rowCount ?? 0);
  return run.ran ? run.result : 0;
}

/** Count this attempt; true when it is over `max` in the window. For auth and write endpoints — never the crisis path. */
export async function limited(key: string, max: number, windowMs: number): Promise<boolean> {
  const c = await countDetailed(key, windowMs, LIMIT_BUDGET_MS, laneFor(key), max * multiplier());
  return c.n > effectiveMax(key, max, c.shared);
}

/** L95: the test-only scale on every auth/write limit (env RATE_LIMIT_MULTIPLIER; production refuses it). Default 1. */
function multiplier(): number {
  try { return env().RATE_LIMIT_MULTIPLIER ?? 1; } catch { return 1; }
}

/** Read a bucket WITHOUT counting — for limits on failures, where only a failed attempt is counted (via `limited`). */
export async function overLimit(key: string, max: number): Promise<boolean> {
  const l = localCount(key, 0, false);
  const lane = laneFor(key);
  if (!limiterPool(lane)) return l >= max * multiplier();
  const n = await shared(lane, key, (p) => p.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1 AND reset_at >= now()`, [keyHash(key)]).then((r) => (r.rows[0]?.n as number | undefined) ?? 0), LIMIT_BUDGET_MS);
  if (n === BUSY) return l >= effectiveMax(key, max, false); // this process's own count (critical keys at half)
  return Math.max(n ?? 0, l) >= effectiveMax(key, max, n !== undefined);
}
