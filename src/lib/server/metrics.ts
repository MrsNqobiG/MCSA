/**
 * Process-local counters for the monitor (Block M; resilience addendum LF1, AD1). Status classes,
 * fail-open counts and audit-queue counts only — no path parameters, no bodies, no identifiers,
 * no event content. Window counters reset every time the monitor reads them; the audit-queue
 * counters are cumulative (they are the report's "buffered / replayed / lost" counts).
 */
let ticketEndpoint = { requests: 0, errors: 0 };

/** The places the code deliberately swallows an error so a man's path continues (LF2 inventory). */
export type FailOpen = 'audit_write_failed' | 'audit_store_unavailable' | 'sweep_failed' | 'deletion_sweep_failed' | 'monitor_tick_failed' | 'ensure_rooms_failed' | 'audit_drain_failed' | 'db_connection_dropped' | 'limiter_local_fallback' | 'rate_bucket_purge_failed' | 'decrypt_guard_unavailable' | 'refusal_write_failed';
const FAIL_OPEN: FailOpen[] = ['audit_write_failed', 'audit_store_unavailable', 'sweep_failed', 'deletion_sweep_failed', 'monitor_tick_failed', 'ensure_rooms_failed', 'audit_drain_failed', 'db_connection_dropped', 'limiter_local_fallback', 'rate_bucket_purge_failed', 'decrypt_guard_unavailable', 'refusal_write_failed']; // L401: a refused staff-page try that could not be written (reviewed, never paged). L352: the decryption guard could not count
const fresh = () => Object.fromEntries(FAIL_OPEN.map((k) => [k, 0])) as Record<FailOpen, number>;
let failOpen = fresh();

/** AD2: load-shedding counts per tier — a window copy for the monitor and a cumulative copy for /api/health. Names only, never a path. */
export type ShedTier = 'decorative' | 'feed_reactions' | 'everything_else';
const SHED_TIERS: ShedTier[] = ['decorative', 'feed_reactions', 'everything_else'];
const freshShed = () => Object.fromEntries(SHED_TIERS.map((k) => [k, 0])) as Record<ShedTier, number>;
let shedWindow = freshShed();
const shedTotal = freshShed();
let lagGauge: () => { eventLoopLagMs: number; maxLagMs: number } = () => ({ eventLoopLagMs: 0, maxLagMs: 0 });
export function recordShed(tier: ShedTier): void { shedWindow[tier]++; shedTotal[tier]++; }
export function setLagGauge(fn: typeof lagGauge): void { lagGauge = fn; }
/** For /api/health: cumulative shed counts since the process started, and the measured lag. Numbers only. */
export function loadStatus(): { eventLoopLagMs: number; maxLagMs: number; shed: Record<ShedTier, number> } { return { ...lagGauge(), shed: { ...shedTotal } }; }

/** AD1: cumulative audit-queue counts, plus a gauge (depth, oldest age) the queue module registers. */
const auditQueue = { buffered: 0, replayed: 0, lost: 0, overflow: 0, folded: 0, overflowLost: 0 }; // overflowLost (L401): a damaged line or a disk refusal in the refusal segment: reviewed, never paged // overflow: refused staff tries queued to their own file (L395); folded: refused tries COUNTED instead because that file had no room (L398, operator 30 Nov)
let auditQueueGauge: () => { depth: number; oldestAgeSeconds: number; overflowDepth: number; overflowOldestAgeSeconds: number } = () => ({ depth: 0, oldestAgeSeconds: 0, overflowDepth: 0, overflowOldestAgeSeconds: 0 });
export function auditQueueCount(kind: 'buffered' | 'replayed' | 'lost' | 'overflow' | 'folded' | 'overflowLost'): void { auditQueue[kind]++; }
export function setAuditQueueGauge(fn: typeof auditQueueGauge): void { auditQueueGauge = fn; }

/** Called from hooks.server.ts for POST /api/crisis/tickets only. 5xx counts as an error. */
export function recordTicketEndpoint(status: number): void {
  ticketEndpoint.requests++;
  if (status >= 500) ticketEndpoint.errors++;
}

/** A fail-open path fired: count it (LF1). The count is the only thing kept — never what was lost. */
export function recordFailOpen(name: FailOpen): void {
  failOpen[name]++;
}

export type MetricsSnapshot = {
  ticketEndpoint: { requests: number; errors: number };
  failOpen: Record<FailOpen, number>;
  /** depth/oldestAgeSeconds: the MAIN queue (crisis side, may page); overflow*: refused staff tries only (L398: never pages) */
  auditQueue: { buffered: number; replayed: number; lost: number; overflow: number; folded: number; overflowLost: number; depth: number; oldestAgeSeconds: number; overflowDepth: number; overflowOldestAgeSeconds: number };
  load: { eventLoopLagMs: number; maxLagMs: number; shed: Record<ShedTier, number> };
};
export function snapshotAndReset(): MetricsSnapshot {
  const snap = { ticketEndpoint, failOpen, auditQueue: { ...auditQueue, ...auditQueueGauge() }, load: { ...lagGauge(), shed: shedWindow } };
  ticketEndpoint = { requests: 0, errors: 0 };
  failOpen = fresh();
  shedWindow = freshShed();
  return snap;
}
