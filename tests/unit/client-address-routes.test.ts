import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * L930b (gate): with ADDRESS_HEADER set and the header missing, adapter-node's getClientAddress throws. Each route that
 * reads the address must still answer normally, keyed on 'unknown' (one shared bucket), never a 500.
 */
const limited = vi.fn(async (_key: string) => false);
const floodMark = vi.fn(async (_source: string) => null as string | null);
vi.mock('$lib/server/ratelimit', () => ({ limited: (k: string) => limited(k) }));
vi.mock('$lib/server/db', () => ({ storeConfigured: () => true, getPool: () => ({ query: async () => ({ rows: [] }) }) }));
vi.mock('$lib/server/identity', () => ({ signUp: async () => ({ ok: true, sessionId: 's', handle: 'h', recoveryCodes: [] }) }));
vi.mock('$lib/server/http', () => ({ setSessionCookie: () => {} }));
vi.mock('$lib/server/flood', () => ({ floodMark: (s: string) => floodMark(s) }));
vi.mock('$lib/server/triage', () => ({ raiseTicket: async () => ({ ticketId: 't', tier: 1, broadcast: false }) }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: async () => ({ ok: true, raisedBy: null }) }));
vi.mock('$lib/server/queued-by', () => ({ queuedByMismatch: () => false, NOT_YOURS: {} }));
vi.mock('$lib/server/alert-outbox', () => ({ requestTick: () => {} }));
const missing = () => { throw new Error('Address header was specified with ADDRESS_HEADER=cf-connecting-ip but is absent from request'); };
const req = (body: unknown) => new Request('http://x/', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

beforeEach(() => { limited.mockClear(); floodMark.mockClear(); });

describe('routes with the address header missing (L930b)', () => {
  it("signup answers normally, limited on 'signup:unknown'", async () => {
    const { POST } = await import('../../src/routes/api/auth/signup/+server');
    const r = await POST({ request: req({ handle: 'synthetic1', passphrase: 'p', acks: [true, true, true], consents: [false, false, false, false] }), cookies: {}, getClientAddress: missing } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(200);
    expect(limited).toHaveBeenCalledWith('signup:unknown');
  });
  it("the net beacon answers normally, limited on 'beacon:unknown'", async () => {
    const { POST } = await import('../../src/routes/api/telemetry/net/+server');
    const r = await POST({ request: req({ event: 'help_fetch_failed', deviceClass: 'other' }), getClientAddress: missing } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(200);
    expect((await r.json()).ok).toBe(true);
    expect(limited).toHaveBeenCalledWith('beacon:unknown');
  });
  it("a crisis ticket is raised; the flood mark sees 'unknown'", async () => {
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
    const r = await POST({ request: req({ source: 'help', hint: 'not_safe' }), locals: {}, getClientAddress: missing } as unknown as Parameters<typeof POST>[0]);
    expect(r.status).toBe(200);
    expect((await r.json()).ok).toBe(true);
    expect(floodMark).toHaveBeenCalledWith('unknown');
  });
});
