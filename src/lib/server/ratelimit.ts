import pg from 'pg';
import { createHmac, randomBytes } from 'node:crypto';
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
 * L104 (from the L102 review and an independent review of the first L104 draft): an attempt made while its key's
 * query is still in flight JOINS that query's answer (no second query) and is added to the shared bucket as one delta
 * when the query settles, so every counted attempt reaches the bucket. It is never refused just for being concurrent:
 * the first draft did that, and on a slow store an on-call expert's next sign-in step was refused after zero failures.
 * The per-process map sweeps its expired entries. L106 (from the L104 review): it also has a HARD cap that no kind of key
 * can pass, and it never evicts a window that is still open (eviction let an attacker reset a counter by flooding fresh
 * keys). The cap is PER KEY CLASS (sign-in codes, enrolment, recovery and sign-up, ordinary, help-flood), each its own
 * map, so flooding one class cannot use up the room another needs: invented recovery handles fill only the recovery map,
 * and the sign-in-code map can only be filled by holders of a valid passphrase. At a class's cap a NEW key is not
 * tracked in the map. L111 (from the L106 review): it is COUNTED instead in that class's small fixed-size sketch (two
 * keyed-hash rows, the smaller count wins; a collision can only make a limit stricter, and the per-process key means
 * nobody can aim collisions at a victim). So at the cap nothing is refused for being untracked and nothing slips through
 * uncounted. The sketch, and the overflow count a key carries into the map when room frees up, are FALL-BACK figures:
 * used only when the store gives no answer, never to override a live shared count (a pre-commit review found that an
 * outsider could inflate the sketch and get honest first recovery attempts refused, and genuine help requests marked
 * as a flood, with the store healthy). Recovery, sign-up and beacons each have their own map. A full map sweeps at most
 * once a second (a flood of misses cannot turn every request into a full scan). Existing counters are never affected.
 * A busy or stalled lane is NEVER a blanket refusal (L99 tried that; an outsider flooding recovery could then lock every
 * on-call expert out of signing in — a denial of service on the people the crisis path needs). Critical keys fall
 * back to this process's own count at HALF their limit instead.
 * NEVER applied to the crisis path: help requests are only marked (flood.ts), never refused.
 */
export const LIMIT_BUDGET_MS = 300;
/** queued queries allowed per limiter pool before counts go local without queueing */
export const MAX_WAITING = 4;
const CRITICAL = ['mfa:', 'mfa-enrol:', 'recover:', 'passkey-enrol:', 'signup:', 'signin:', 'confirm:']; // L112: + member passphrases
type Lane = 'auth' | 'flood' | 'signin' | 'account' | 'unauth';
const pools: Record<Lane, pg.Pool | null> = { auth: null, flood: null, signin: null, account: null, unauth: null };
const ACCOUNT_BOUND = ['mfa-enrol:', 'passkey-enrol:', 'confirm:']; // SG3: his passphrase again, only ever for a signed-in account
const isCritical = (key: string) => CRITICAL.some((p) => key.startsWith(p));
const laneFor = (key: string): Lane =>
  key.startsWith('mfa:') ? 'signin' : ACCOUNT_BOUND.some((p) => key.startsWith(p)) ? 'account' : isCritical(key) ? 'unauth' : 'auth';
/** L104: the query each key has in flight, so a concurrent attempt joins it instead of issuing another */
const inflight = new Map<string, Promise<number>>();
/** L104: attempts counted while their key's query was in flight, added to the bucket when it settles */
/** expires: set on a delta re-queued after a failed flush — after it, the window it was counted in has closed */
type Pending = { delta: number; hash: Buffer; windowSecs: number; lane: Lane; landed: Promise<string | null>; resolve: (d: string | null) => void; expires?: number };
const pendingDelta = new Map<string, Pending>();
function pendingFor(hash: Buffer, windowSecs: number, lane: Lane): Pending {
  let resolve!: (d: string | null) => void;
  const landed = new Promise<string | null>((r) => { resolve = r; });
  return { delta: 0, hash, windowSecs, lane, landed, resolve };
}
const newPending = (key: string, windowSecs: number, lane: Lane) => pendingFor(keyHash(key), windowSecs, lane);
/** L111: re-queued deltas are capped (beyond it the count is dropped — losable by design) and expire with their window */
let pendingCap = 10_000;
export const _setPendingCap = (n: number) => { pendingCap = n; };
export const _pendingSize = () => pendingDelta.size;
function sweepPending(now: number) {
  for (const [k, d] of pendingDelta) if (d.expires !== undefined && now > d.expires && !inflight.has(k)) pendingDelta.delete(k);
}
let refundsIssued = 0;
/** For tests: how many refunds this process has sent to the shared store. */
export const _refundsIssued = () => refundsIssued;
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
  const dropped = (err: Error & { code?: string }) => { log.error('limiter_connection_dropped', { code: err.code ?? 'unknown' }); };
  p.on('error', dropped);
  p.on('connect', (client) => { client.on('error', dropped); }); // GC6: a held client's drop must not end the process either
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
/** n: this process's own attempts in the window; prior: the overflow count it carried in (fall-back only, L111) */
type Window = { n: number; reset: number; prior: number };
/** own: exact attempts seen here (safe beside a live shared answer); fallback: what to decide on when counting alone */
type LocalCount = { own: number; fallback: number; untracked: boolean };
/** L106/L111: one map per key class, each with its own cap */
type KeyClass = 'auth' | 'beacon' | 'flood' | 'signin' | 'account' | 'recover' | 'signup' | 'passphrase';
const CLASSES: KeyClass[] = ['auth', 'beacon', 'flood', 'signin', 'account', 'recover', 'signup', 'passphrase'];
const locals = Object.fromEntries(CLASSES.map((c) => [c, new Map<string, Window>()])) as Record<KeyClass, Map<string, Window>>;
const classOf = (key: string): KeyClass =>
  key.startsWith('help-flood:') ? 'flood' : key.startsWith('beacon:') ? 'beacon' : key.startsWith('recover:') ? 'recover'
  : key.startsWith('signin:') || key.startsWith('signin-staff:') ? 'passphrase' // L112: its own map — invented handles fill only it
  : key.startsWith('signup:') ? 'signup' : laneFor(key) === 'signin' ? 'signin' : laneFor(key) === 'account' ? 'account' : 'auth';
const mapFor = (key: string) => locals[classOf(key)];

/** L111: the overflow sketch — per class, two rows of SKETCH_WIDTH windowed counters, indexed by a keyed hash */
let SKETCH_WIDTH = 4096;
const sketchSeed = randomBytes(32);
const newSketches = () => Object.fromEntries(CLASSES.map((c) => [c, [0, 1].map(() => ({ n: new Uint32Array(SKETCH_WIDTH), reset: new Float64Array(SKETCH_WIDTH) }))])) as Record<KeyClass, { n: Uint32Array; reset: Float64Array }[]>;
let sketches = newSketches();
/** For tests: a narrower sketch, so saturation can be reached quickly. */
export const _setSketchWidth = (w: number) => { SKETCH_WIDTH = w; sketches = newSketches(); };
function sketchSlots(key: string): number[] {
  const h = createHmac('sha256', sketchSeed).update(key).digest();
  return [h.readUInt32BE(0) % SKETCH_WIDTH, h.readUInt32BE(4) % SKETCH_WIDTH];
}
function sketchCount(key: string, windowMs: number, add: boolean, now: number): number {
  const rows = sketches[classOf(key)];
  const slots = sketchSlots(key);
  let min = Infinity;
  rows.forEach((row, r) => {
    const i = slots[r];
    if (now > row.reset[i]) { if (!add) { min = Math.min(min, 0); return; } row.n[i] = 0; row.reset[i] = now + windowMs; }
    if (add && row.n[i] < 0xffffffff) row.n[i]++;
    min = Math.min(min, row.n[i]);
  });
  return min;
}
const lastFullSweep: Partial<Record<KeyClass, number>> = {};
/** L104: expired windows are swept every SWEEP_EVERY new entries (and hourly). L106: a hard cap, never an eviction. */
const SWEEP_EVERY = 1000;
let localCap = 100_000; // per class
/** For tests: a smaller cap. */
export const _setLocalCap = (n: number) => { localCap = n; };
let insertsSinceSweep = 0;
/** Counted in this process alone, never written down: for a phone's report that a request is stuck. A row in the shared store would hold the second it
 *  came, which the report itself leaves out. So with several servers the limit is per server. */
export const limitedHere = (key: string, limit: number, windowMs: number): boolean => localCount(key, windowMs, true).fallback > limit;
export function sweepLocal(now = Date.now()): number {
  insertsSinceSweep = 0;
  let size = 0;
  for (const c of CLASSES) size += sweepClass(c, now);
  sweepPending(now);
  return size;
}
function sweepClass(c: KeyClass, now: number): number {
  sweepsRun++;
  const m = locals[c];
  for (const [k, b] of m) if (now > b.reset) m.delete(k);
  return m.size;
}
/** For tests: entries currently held in this process. */
export const _localSize = () => Object.values(locals).reduce((s, m) => s + m.size, 0);
/** For tests: entries per class, and how many class sweeps have run. */
export const _classSizes = () => Object.fromEntries(CLASSES.map((c) => [c, locals[c].size])) as Record<KeyClass, number>;
let sweepsRun = 0;
export const _sweepsRun = () => sweepsRun;
function localCount(key: string, windowMs: number, add: boolean): LocalCount {
  const now = Date.now();
  const cls = classOf(key);
  const local = locals[cls];
  const b = local.get(key);
  if (b && now <= b.reset) {
    if (add) b.n++;
    return { own: b.n, fallback: b.n + b.prior, untracked: false };
  }
  if (!b && local.size >= localCap) {
    // L111: full — sweep this class at most once a second, then count an overflow key in the class sketch
    if (now - (lastFullSweep[cls] ?? 0) > 1000) { lastFullSweep[cls] = now; sweepClass(cls, now); }
    if (local.size >= localCap) {
      const s = sketchCount(key, windowMs, add, now);
      // the help path's flood mark fails toward UNMARKED: a sketch collision must never label a genuine request
      return { own: add ? 1 : 0, fallback: cls === 'flood' ? (add ? 1 : 0) : s, untracked: true };
    }
  }
  if (!add) return { own: 0, fallback: b || cls === 'flood' ? 0 : sketchCount(key, windowMs, false, now), untracked: false };
  // L111: a key that was counted in the sketch while the map was full carries that count in — for fall-back use only
  const prior = cls === 'flood' ? 0 : sketchCount(key, windowMs, false, now);
  local.set(key, { n: 1, reset: now + windowMs, prior });
  if (++insertsSinceSweep >= SWEEP_EVERY) { insertsSinceSweep = 0; sweepClass(cls, now); }
  return { own: 1, fallback: 1 + prior, untracked: false };
}

function withinBudget<T>(p: Promise<T>, budgetMs: number): Promise<T | undefined> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(undefined), budgetMs);
    p.then((v) => { clearTimeout(t); resolve(v); }, () => { clearTimeout(t); resolve(undefined); });
  });
}

type Answer = { kind: 'shared' | 'joined'; n: number } | { kind: 'busy' | 'none' };
const UPSERT = `INSERT INTO operational.rate_buckets (key_hash, n, reset_at) VALUES ($1, $3, now() + make_interval(secs => $2))
     ON CONFLICT (key_hash) DO UPDATE SET
       n = CASE WHEN operational.rate_buckets.reset_at < now() THEN $3 ELSE operational.rate_buckets.n + $3 END,
       reset_at = CASE WHEN operational.rate_buckets.reset_at < now() THEN now() + make_interval(secs => $2) ELSE operational.rate_buckets.reset_at END
     RETURNING n, reset_at::text AS reset_at`; // L107: exact text — a JS Date would drop the microseconds
/** L105/L107: a refund lowers the count of exactly the window its reservation landed in, never below zero */
const REFUND = `UPDATE operational.rate_buckets SET n = greatest(n - 1, 0) WHERE key_hash = $1 AND reset_at = $2::timestamptz`;
function flushPending(flight: string) {
  const d = pendingDelta.get(flight);
  if (!d) return;
  pendingDelta.delete(flight);
  const p = limiterPool(d.lane);
  if (!p || d.delta <= 0) { d.resolve(null); return; }
  p.query(UPSERT, [d.hash, d.windowSecs, d.delta]).then((r) => d.resolve(r.rows[0].reset_at as string), () => {
    // L111: the attempts are not dropped — they go back in the queue for this key's next query (their refunds, if
    // any, are given up: an honest man may lose a try, never the reverse)
    d.resolve(null);
    const existing = pendingDelta.get(flight);
    if (!existing && pendingDelta.size >= pendingCap) { sweepPending(Date.now()); if (pendingDelta.size >= pendingCap) return; } // bounded
    const again = existing ?? pendingFor(d.hash, d.windowSecs, d.lane); // a real landed promise for later joiners
    again.delta += d.delta;
    again.expires = Math.max(again.expires ?? 0, Date.now() + d.windowSecs * 1000);
    pendingDelta.set(flight, again);
  });
}
/**
 * Ask the shared store. A key with a query already in flight JOINS it (no second query — L102/L104). A pool already
 * backed up answers 'busy' at once, nothing queued. 'none' = no answer within the budget.
 */
async function shared(lane: Lane, key: string, run: (p: pg.Pool) => Promise<number>, budgetMs: number): Promise<Answer> {
  const p = limiterPool(lane);
  if (!p) return { kind: 'none' };
  const flight = lane + '|' + key;
  const existing = inflight.get(flight);
  if (existing) {
    const n = await withinBudget(existing, budgetMs);
    return n === undefined ? { kind: 'none' } : { kind: 'joined', n };
  }
  if (p.waitingCount >= MAX_WAITING) return { kind: 'busy' };
  queriesIssued++;
  const q = run(p);
  inflight.set(flight, q);
  const done = () => { if (inflight.get(flight) === q) inflight.delete(flight); flushPending(flight); };
  q.then(done, done);
  const n = await withinBudget(q, budgetMs);
  return n === undefined ? { kind: 'none' } : { kind: 'shared', n };
}

/** Count one more for `key` in the window; returns the count and whether the shared store answered. */
type Counted = { n: number; shared: boolean; untracked: boolean; landed: Promise<string | null>; localReset: number | undefined };
const NOWHERE = Promise.resolve(null);
async function countDetailed(key: string, windowMs: number, budgetMs: number, lane: Lane, overAbove?: number): Promise<Counted> {
  const lc = localCount(key, windowMs, true); // always kept, so a fall-back mid-window still has history
  const { untracked } = lc;
  const localReset = mapFor(key).get(key)?.reset; // L107: the local window this attempt was counted in
  if (!limiterPool(lane)) return { n: lc.fallback, shared: false, untracked, landed: NOWHERE, localReset };
  // L102: already over here on this process's OWN attempts (never on fall-back figures — L111)
  if (overAbove !== undefined && lc.own > overAbove) return { n: lc.own, shared: false, untracked, landed: NOWHERE, localReset };
  const flight = lane + '|' + key;
  let mine = 0;
  let landed: Promise<string | null> = NOWHERE;
  const own: { row?: Promise<{ n: number; reset_at: string }> } = {}; // set when this attempt runs its own UPSERT
  // L111: attempts already queued for this key (a re-queued failed flush) are not in the store's answer yet — count them
  if (!inflight.has(flight)) mine = pendingDelta.get(flight)?.delta ?? 0;
  if (inflight.has(flight)) {
    // L104: this attempt joins the in-flight query and reaches the shared bucket as a delta when that query settles
    const d = pendingDelta.get(flight) ?? newPending(key, windowMs / 1000, lane);
    d.delta++; pendingDelta.set(flight, d);
    mine = d.delta; // the in-flight answer plus the attempts queued behind it, this one included
    landed = d.landed; // L107: the window this delta lands in, once its flush is confirmed
  }
  const a = await shared(lane, key, (p) => {
    const row = p.query(UPSERT, [keyHash(key), windowMs / 1000, 1]).then((r) => r.rows[0] as { n: number; reset_at: string });
    own.row = row;
    return row.then((x) => x.n);
  }, budgetMs);
  // L107: the window this attempt's increment landed in — known only once the store confirms it (null if it never does)
  if (own.row) landed = own.row.then((x) => x.reset_at, () => null);
  // a live answer decides, together with this process's own exact attempts — never the fall-back figures (L111)
  if (a.kind === 'shared' || a.kind === 'joined') return { n: Math.max(a.n + mine, lc.own), shared: true, untracked, landed, localReset };
  recordFailOpen('limiter_local_fallback');
  return { n: lc.fallback, shared: false, untracked, landed, localReset };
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
  sweepLocal(); // this process's own map (every process runs this; only the table purge is run-once)
  const { runOnce } = await import('./run-once');
  const run = await runOnce('operational', 'rate-bucket-purge', async (q) => (await q.query(`DELETE FROM operational.rate_buckets WHERE reset_at < now() - interval '1 hour'`)).rowCount ?? 0);
  return run.ran ? run.result : 0;
}

/** Count this attempt; true when it is over `max` in the window. For auth and write endpoints — never the crisis path. */
export async function limited(key: string, max: number, windowMs: number): Promise<boolean> {
  const c = await countDetailed(key, windowMs, LIMIT_BUDGET_MS, laneFor(key), max * multiplier());
  return c.n > effectiveMax(key, max, c.shared);
}

/**
 * L105 (from the independent review): a failure-only limit checked BEFORE verification but counted AFTER it let a fast
 * burst of guesses all pass the check before the 6th failure was visible. Now the attempt is RESERVED first (counted
 * atomically, shared when the store answers); over the limit → refused without running the check; a success refunds
 * its reservation, so an honest sign-in still never uses the budget. A refused attempt is refunded too: only checked
 * failures count. If a refund cannot reach the store, an honest man loses one try in that window — never the reverse.
 */
export async function guardedAttempt<T extends { ok: boolean }>(key: string, max: number, windowMs: number, attempt: () => Promise<T>): Promise<{ limited: true } | { limited: false; result: T }> {
  const c = await countDetailed(key, windowMs, LIMIT_BUDGET_MS, laneFor(key), max * multiplier());
  if (c.n > effectiveMax(key, max, c.shared)) { refund(key, c); return { limited: true }; }
  let result: T;
  try { result = await attempt(); } catch (e) { refund(key, c); throw e; } // an error is not a failed guess
  if (result.ok) refund(key, c);
  return { limited: false, result };
}

/**
 * Give back one counted attempt for `key` (L105). L107 (from the L105 review): only what was APPLIED, in the SAME window —
 * locally only if the local window is still the one it was counted in; in the shared store only after the store
 * confirmed the increment, and only into the window it landed in. An increment that never landed is never refunded.
 */
function refund(key: string, c: Counted): void {
  const b = mapFor(key).get(key);
  if (b && b.n > 0 && b.reset === c.localReset) b.n--;
  const lane = laneFor(key);
  void c.landed.then((reset) => {
    const p = limiterPool(lane);
    if (!reset || !p) return; // nothing landed (or no store): nothing to give back there
    refundsIssued++;
    return p.query(REFUND, [keyHash(key), reset]).catch(() => { /* an honest man loses one try in that window — never the reverse */ });
  });
}

/** L95: the test-only scale on every auth/write limit (env RATE_LIMIT_MULTIPLIER; production refuses it). Default 1. */
function multiplier(): number {
  try { return env().RATE_LIMIT_MULTIPLIER ?? 1; } catch { return 1; }
}

/** L112: how many attempts are counted for `key` right now, without counting one (shared when it answers). */
export async function peek(key: string): Promise<number> {
  const l = localCount(key, 0, false);
  const lane = laneFor(key);
  if (!limiterPool(lane)) return l.fallback;
  const a = await shared(lane, key, (p) => p.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1 AND reset_at >= now()`, [keyHash(key)]).then((r) => (r.rows[0]?.n as number | undefined) ?? 0), LIMIT_BUDGET_MS);
  return a.kind === 'shared' || a.kind === 'joined' ? Math.max(a.n, l.own) : l.fallback;
}

/** Read a bucket WITHOUT counting — for limits on failures, where only a failed attempt is counted (via `limited`). */
export async function overLimit(key: string, max: number): Promise<boolean> {
  const l = localCount(key, 0, false);
  const lane = laneFor(key);
  if (!limiterPool(lane)) return l.fallback >= max * multiplier();
  const a = await shared(lane, key, (p) => p.query(`SELECT n FROM operational.rate_buckets WHERE key_hash = $1 AND reset_at >= now()`, [keyHash(key)]).then((r) => (r.rows[0]?.n as number | undefined) ?? 0), LIMIT_BUDGET_MS);
  if (a.kind === 'shared' || a.kind === 'joined') return Math.max(a.n, l.own) >= effectiveMax(key, max, true);
  return l.fallback >= effectiveMax(key, max, false); // counting alone (critical keys at half)
}
