/**
 * Process-local counters for the monitor (Block M; resilience addendum LF1, AD1). Status classes,
 * fail-open counts and audit-queue counts only — no path parameters, no bodies, no identifiers,
 * no event content. Window counters reset every time the monitor reads them; the audit-queue
 * counters are cumulative (they are the report's "buffered / replayed / lost" counts).
 */
let ticketEndpoint = { requests: 0, errors: 0 };

/** The places the code deliberately swallows an error so a man's path continues (LF2 inventory). */
export type FailOpen = 'audit_write_failed' | 'audit_store_unavailable' | 'sweep_failed' | 'deletion_sweep_failed' | 'monitor_tick_failed' | 'ensure_rooms_failed' | 'audit_drain_failed';
const FAIL_OPEN: FailOpen[] = ['audit_write_failed', 'audit_store_unavailable', 'sweep_failed', 'deletion_sweep_failed', 'monitor_tick_failed', 'ensure_rooms_failed', 'audit_drain_failed'];
const fresh = () => Object.fromEntries(FAIL_OPEN.map((k) => [k, 0])) as Record<FailOpen, number>;
let failOpen = fresh();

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
};
export function snapshotAndReset(): MetricsSnapshot {
  const snap = { ticketEndpoint, failOpen, auditQueue: { ...auditQueue, ...auditQueueGauge() } };
  ticketEndpoint = { requests: 0, errors: 0 };
  failOpen = fresh();
  return snap;
}
