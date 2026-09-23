/**
 * Process-local counters for the monitor (Block M; resilience addendum LF1). Status classes and
 * fail-open counts only — no path parameters, no bodies, no identifiers, no event content. Reset
 * every time the monitor reads them, so each monitoring tick sees one window.
 */
let ticketEndpoint = { requests: 0, errors: 0 };

/** The places the code deliberately swallows an error so a man's path continues (LF2 inventory). */
export type FailOpen = 'audit_write_failed' | 'audit_store_unavailable' | 'sweep_failed' | 'deletion_sweep_failed' | 'monitor_tick_failed' | 'ensure_rooms_failed';
const FAIL_OPEN: FailOpen[] = ['audit_write_failed', 'audit_store_unavailable', 'sweep_failed', 'deletion_sweep_failed', 'monitor_tick_failed', 'ensure_rooms_failed'];
const fresh = () => Object.fromEntries(FAIL_OPEN.map((k) => [k, 0])) as Record<FailOpen, number>;
let failOpen = fresh();

/** Called from hooks.server.ts for POST /api/crisis/tickets only. 5xx counts as an error. */
export function recordTicketEndpoint(status: number): void {
  ticketEndpoint.requests++;
  if (status >= 500) ticketEndpoint.errors++;
}

/** A fail-open path fired: count it (LF1). The count is the only thing kept — never what was lost. */
export function recordFailOpen(name: FailOpen): void {
  failOpen[name]++;
}

export function snapshotAndReset(): { ticketEndpoint: { requests: number; errors: number }; failOpen: Record<FailOpen, number> } {
  const snap = { ticketEndpoint, failOpen };
  ticketEndpoint = { requests: 0, errors: 0 };
  failOpen = fresh();
  return snap;
}
