import { isIP } from 'node:net';
import { recordFailOpen } from './metrics';

/**
 * L930: the client's address, for rate limits and flood marks only (never stored). With ADDRESS_HEADER set (render.yaml:
 * CF-Connecting-IP), adapter-node THROWS when a request lacks that header (@sveltejs/adapter-server runtime.js:33), which
 * would turn signup into a 500. Every read goes through here instead: a missing header, or a value that is not an IP
 * address (L930c: node:net isIP), gives 'unknown', so those requests share one bucket rather than fail. Every 'unknown' is
 * counted (client_address_unknown: a number, never the value), so the shared bucket is visible to the monitor. Routes
 * never call getClientAddress() themselves (tests/unit/client-address.test.ts enforces it).
 */
export function clientAddress(event: { getClientAddress: () => string }): string {
  let a: unknown;
  try {
    a = event.getClientAddress();
  } catch {
    a = null;
  }
  if (typeof a === 'string' && a.length <= 64 && isIP(a) !== 0) return a;
  recordFailOpen('client_address_unknown');
  return 'unknown';
}
