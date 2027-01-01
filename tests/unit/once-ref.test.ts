import { createHmac, randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** L949 (eighteenth review): what ties his Yes to one request, in his consent record. Nobody who reads both stores may find the request by it. */
const SECRET = 'synthetic-only-secret-0123456789abcdef';
const load = async (secret = SECRET) => { vi.resetModules(); vi.doMock('../../src/lib/server/env', () => ({ env: () => ({ SESSION_SECRET: secret }) })); return (await import('../../src/lib/server/once-ref')).onceRef; };
afterEach(() => { vi.doUnmock('../../src/lib/server/env'); vi.resetModules(); });
describe('the request a Yes belongs to, as his record keeps it', () => {
  it('a fixed mark, and a keyed number of the account and the request: neither stands in it', async () => {
    const of = await load(), a = randomUUID(), ref = randomUUID(), key = of(a, ref);
    expect(key).toBe('once-' + createHmac('sha256', SECRET).update(`mcsa-once-consent|${a}|${ref}`).digest('hex').slice(0, 32)); expect(key).toMatch(/^once-[0-9a-f]{32}$/); for (const id of [a, ref]) expect(key).not.toContain(id.slice(0, 8));
  });
  it('the same however often it is sent, in big letters or small; another for another man, another request and another secret', async () => {
    const of = await load(), a = 'aaaaaaaa-0000-4000-8000-00000000000a', ref = 'bbbbbbbb-0000-4000-8000-00000000000b', key = of(a, ref);
    expect([of(a, ref), of(a.toUpperCase(), ref), of(a, ref.toUpperCase())]).toEqual([key, key, key]);
    expect(new Set([key, of(ref, ref), of(a, a), of(ref, a), (await load(SECRET + '1'))(a, ref)]).size).toBe(5);
  });
});
