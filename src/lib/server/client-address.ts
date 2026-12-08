import { isIP } from 'node:net';
import { recordFailOpen } from './metrics';

/**
 * L930: the client's address, for rate limits and flood marks only (never stored). With ADDRESS_HEADER set (render.yaml:
 * CF-Connecting-IP), adapter-node THROWS when a request lacks that header (@sveltejs/adapter-server runtime.js:33), which
 * would turn signup into a 500. Every read goes through here instead: a missing header, or a value that is not a plain IP
 * address (L930c/d: node:net isIP, and no IPv6 zone id — '%' would let one client mint endless "addresses"), gives
 * 'unknown', so those requests share one bucket rather than fail. Every 'unknown' is counted (client_address_unknown: a
 * number, never the value) and reviewed by the monitor at the first one. Routes never call getClientAddress() themselves
 * (tests/unit/client-address.test.ts enforces it).
 */
export function parseClientAddress(event: { getClientAddress: () => string }): string | null {
  let a: unknown;
  try {
    a = event.getClientAddress();
  } catch {
    return null;
  }
  return typeof a === 'string' && a.length <= 64 && !a.includes('%') && isIP(a) !== 0 ? a : null;
}

/** The address for a limiter bucket or flood mark; 'unknown' (counted) when there is no usable one. */
export function clientAddress(event: { getClientAddress: () => string }): string {
  const a = parseClientAddress(event);
  if (a !== null) return a;
  recordFailOpen('client_address_unknown');
  return 'unknown';
}
