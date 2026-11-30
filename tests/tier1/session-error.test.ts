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
  getSession: vi.fn(async () => { throw new Error('connect ECONNREFUSED'); }),
  signOut: vi.fn(async () => {})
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

  // gate 3 (29 Nov): L649's claim was true for one route only. Every reader below told a signed-in man "sign in", or worse.
  it('the goals share and stop actions say "couldn\'t check", never "sign in"', async () => {
    const { actions } = await import('../../src/routes/goals/+page.server');
    for (const name of ['share', 'stopShare'] as const) {
      const r = await (actions[name] as unknown as (e: unknown) => Promise<{ status: number; data: { message: string } }>)({ locals: { session: null, sessionError: true }, request: new Request('https://app.test/goals', { method: 'POST', body: new FormData() }) });
      expect(r.status, name).toBe(503);
      expect(r.data.message, name).not.toMatch(/sign in/i);
      const out = await (actions[name] as unknown as (e: unknown) => Promise<{ status: number }>)({ locals: { session: null }, request: new Request('https://app.test/goals', { method: 'POST', body: new FormData() }) });
      expect(out.status, name + ' truly signed out').toBe(401);
    }
  });

  it('/api/me answers 503 with NO signedIn boolean (the phone treats that as a failed check and keeps what it holds), never "signedIn: false"', async () => {
    const { GET } = await import('../../src/routes/api/me/+server');
    const res = await (GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null, sessionError: true } });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toEqual({ ok: false, reason: 'unavailable' });
    expect('signedIn' in body).toBe(false);
    const out = await (GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null } });
    expect(await out.json()).toEqual({ signedIn: false });
  });

  it('a QUEUED help request is told "try again" (the phone keeps its copy), never "not yours" (the phone would drop it)', async () => {
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
    const { classifyAnswer } = await import('../../src/lib/server-answer.js');
    const res = await (POST as unknown as (e: unknown) => Promise<Response>)({
      locals: { session: null, sessionError: true }, getClientAddress: () => '203.0.113.9',
      request: new Request('https://app.test/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', queuedBy: 'Thabo_demo', consented: true }) })
    });
    const body = await res.json();
    expect(classifyAnswer(res.status, body)).toBe('retry');
    expect(body.reason).not.toBe('queued_by_someone_else');
    expect(body.reason, 'the L651 answer itself, not an earlier 503 such as store_unavailable').toBe('unavailable');
    expect(body.helpUrl).toBe('/help');
  });

  it('sign-out on a flagged fault still ends the session by its cookie; if even that fails it says so (never ok: true)', async () => {
    const { POST } = await import('../../src/routes/api/auth/signout/+server');
    const auth = await import('../../src/lib/server/auth');
    const deleted: string[] = [];
    const cookies = { get: () => 'sess-123', delete: (n: string) => { deleted.push(n); } };
    const so = vi.mocked(auth.signOut);
    so.mockClear();
    const ok = await (POST as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null, sessionError: true }, cookies });
    expect(so).toHaveBeenCalledWith('sess-123');
    expect(await ok.json()).toEqual({ ok: true });
    so.mockRejectedValueOnce(new Error('db down'));
    const bad = await (POST as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null, sessionError: true }, cookies });
    expect(bad.status).toBe(503);
    expect((await bad.json()).ok).toBe(false);
  });
});
