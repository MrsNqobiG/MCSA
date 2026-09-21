/**
 * Process-local request counters for the monitor (Block M). Status classes only — no path
 * parameters, no bodies, no identifiers. Reset every time the monitor reads them, so each
 * monitoring tick sees one window.
 */
let ticketEndpoint = { requests: 0, errors: 0 };

/** Called from hooks.server.ts for POST /api/crisis/tickets only. 5xx and timeouts count as errors. */
export function recordTicketEndpoint(status: number): void {
  ticketEndpoint.requests++;
  if (status >= 500) ticketEndpoint.errors++;
}

export function snapshotAndReset(): { ticketEndpoint: { requests: number; errors: number } } {
  const snap = { ticketEndpoint };
  ticketEndpoint = { requests: 0, errors: 0 };
  return snap;
}
