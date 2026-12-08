import { recordFailOpen } from './metrics';

/**
 * L930: the client's address, for rate limits and flood marks only (never stored). With ADDRESS_HEADER set (render.yaml:
 * CF-Connecting-IP), adapter-node THROWS when a request lacks that header (@sveltejs/adapter-server runtime.js:33), which
 * would turn signup into a 500. Every read goes through here instead: a missing or malformed header gives 'unknown', so
 * those requests share one bucket rather than fail. Routes never call getClientAddress() themselves
 * (tests/unit/client-address.test.ts enforces it).
 */
export function clientAddress(event: { getClientAddress: () => string }): string {
  try {
    const a = event.getClientAddress();
    return typeof a === 'string' && a.length > 0 && a.length <= 64 ? a : 'unknown';
  } catch {
    recordFailOpen('address_header_missing'); // L930b: a count only, so 'unknown' traffic is visible; never the request
    return 'unknown';
  }
}
