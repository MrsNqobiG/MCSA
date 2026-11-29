import { describe, it, expect, vi } from 'vitest';
import { TELS } from '../e2e/lines';

/**
 * L649 (L436 gate-2 blocker 5; supervisor 28 Nov) — a database fault in the session lookup used to read as "signed out":
 * a signed-in man was told to sign in. The hook now flags the fault (`locals.sessionError`) and still keeps the session
 * null, so nothing is granted on a failed lookup. The hook is the path /help takes, so the first tests prove the numbers
 * are still served when the lookup throws. Written first; RED lines are in the ledger entry.
 */
vi.mock('../../src/lib/server/auth', async (orig) => ({
  ...(await orig<typeof import('../../src/lib/server/auth')>()),
  getSession: vi.fn(async () => { throw new Error('connect ECONNREFUSED'); })
}));

type Locals = { session: unknown; sessionError?: boolean };
function eventFor(path: string) {
  const url = new URL(`https://app.test${path}`);
  return { url, request: new Request(url), cookies: { get: () => 'any-cookie' }, locals: {} as Locals };
}

describe('the session lookup fails (database down)', () => {
  it('/help still serves every number, through the hook', async () => {
    const { handle } = await import('../../src/hooks.server');
    const help = await import('../../src/routes/help/+server');
    const event = eventFor('/help');
    const res = await handle({ event, resolve: async () => (help.GET as () => Response)() } as never);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(TELS.length).toBeGreaterThan(0);
    for (const tel of TELS) expect(body, tel).toContain(`href="${tel}"`);
    expect(event.locals.session).toBeNull(); // a failed lookup grants nothing
  });

  it('the fault is flagged, and never read as a session', async () => {
    const { handle } = await import('../../src/hooks.server');
    const event = eventFor('/goals');
    await handle({ event, resolve: async () => new Response('ok') } as never);
    expect(event.locals.session).toBeNull();
    expect(event.locals.sessionError).toBe(true);
  });

  it('GET /api/goals/shares answers 503 unavailable on a flagged fault, and 401 only when he is truly signed out', async () => {
    const { GET } = await import('../../src/routes/api/goals/shares/+server');
    const call = (locals: Locals) => (GET as unknown as (e: { locals: Locals }) => Promise<Response>)({ locals });
    const fault = await call({ session: null, sessionError: true });
    expect(fault.status).toBe(503);
    expect(await fault.json()).toEqual({ ok: false, reason: 'unavailable' });
    expect(fault.headers.get('cache-control')).toBe('no-store');
    const out = await call({ session: null });
    expect(out.status).toBe(401);
    expect(await out.json()).toEqual({ ok: false, reason: 'signed_out' });
  });
});
