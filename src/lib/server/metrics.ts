/**
 * Process-local counters for the monitor (Block M; resilience addendum LF1, AD1). Status classes,
 * fail-open counts and audit-queue counts only — no path parameters, no bodies, no identifiers,
 * no event content. Window counters reset every time the monitor reads them; the audit-queue
 * counters are cumulative (they are the report's "buffered / replayed / lost" counts).
 */
let ticketEndpoint = { requests: 0, errors: 0 };

/** The places the code deliberately swallows an error so a man's path continues (LF2 inventory). */
export type FailOpen = 'audit_write_failed' | 'audit_store_unavailable' | 'sweep_failed' | 'deletion_sweep_failed' | 'monitor_tick_failed' | 'ensure_rooms_failed' | 'audit_drain_failed' | 'db_connection_dropped' | 'limiter_local_fallback' | 'rate_bucket_purge_failed' | 'decrypt_guard_unavailable' | 'expert_queue_failed' | 'expert_page_part_failed' | 'session_lookup_failed' | 'session_answer_failed' | 'sign_out_failed' | 'detector_failed' | 'press_not_noted' | 'yes_not_noted';
const FAIL_OPEN: FailOpen[] = ['audit_write_failed', 'audit_store_unavailable', 'sweep_failed', 'deletion_sweep_failed', 'monitor_tick_failed', 'ensure_rooms_failed', 'audit_drain_failed', 'db_connection_dropped', 'limiter_local_fallback', 'rate_bucket_purge_failed', 'decrypt_guard_unavailable', 'expert_queue_failed', 'expert_page_part_failed', 'session_lookup_failed', 'session_answer_failed', 'sign_out_failed', 'detector_failed', 'press_not_noted', 'yes_not_noted']; // L352: the decryption guard could not count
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
const auditQueue = { buffered: 0, replayed: 0, lost: 0 };
let auditQueueGauge: () => { depth: number; oldestAgeSeconds: number } = () => ({ depth: 0, oldestAgeSeconds: 0 });
export function auditQueueCount(kind: 'buffered' | 'replayed' | 'lost'): void { auditQueue[kind]++; }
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
  auditQueue: { buffered: number; replayed: number; lost: number; depth: number; oldestAgeSeconds: number };
  load: { eventLoopLagMs: number; maxLagMs: number; shed: Record<ShedTier, number> };
};
/** A tick that failed has told nobody what it had counted: the counts of its window go back, and the next tick sees them with its own. */
export function putBack(snap: MetricsSnapshot): void {
  ticketEndpoint.requests += snap.ticketEndpoint.requests; ticketEndpoint.errors += snap.ticketEndpoint.errors;
  for (const [k, n] of Object.entries(snap.failOpen)) failOpen[k as keyof typeof failOpen] += n as number;
  for (const [k, n] of Object.entries(snap.load.shed)) shedWindow[k as keyof typeof shedWindow] += n as number;
}
export function snapshotAndReset(): MetricsSnapshot {
  const snap = { ticketEndpoint, failOpen, auditQueue: { ...auditQueue, ...auditQueueGauge() }, load: { ...lagGauge(), shed: shedWindow } };
  ticketEndpoint = { requests: 0, errors: 0 };
  failOpen = fresh();
  shedWindow = freshShed();
  return snap;
}
