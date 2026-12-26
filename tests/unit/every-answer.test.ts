import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';

/**
 * What the server's front door (src/hooks.server.ts) does to every answer, and what the two session routes say when the
 * session lookup FAILED. The real handle and the real routes; only the lookup and the sign-out write are stand-ins.
 */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test' } }));
const auth = vi.hoisted(() => ({ getSession: vi.fn(), signOut: vi.fn() }));
vi.mock('../../src/lib/server/auth', async (real) => ({ ...(await real<object>()), ...auth }));

type Handle = (a: { event: unknown; resolve: (e: unknown) => Promise<Response> }) => Promise<Response>;
let handle: Handle;
beforeAll(async () => { handle = (await import('../../src/hooks.server')).handle as unknown as Handle; });
afterEach(() => { auth.getSession.mockReset(); auth.signOut.mockReset(); });

const jar = (sid?: string) => ({ gone: false, get: (n: string) => (n === 'mcsa_session' ? sid : undefined), delete(n: string, o: { path: string }) { this.gone = n === 'mcsa_session' && o.path === '/'; } }); // any other path would leave the cookie there
function ask(path: string, o: { method?: string; origin?: string; sid?: string; answer?: (e: never) => Response | Promise<Response> } = {}) {
  const url = new URL('https://mcsa.test' + path), cookies = jar(o.sid), resolve = vi.fn(async (e: unknown) => (o.answer ?? (() => new Response('{}')))(e as never));
  const event = { url, cookies, locals: {} as Record<string, unknown>, request: new Request(url, { method: o.method ?? 'GET', headers: o.origin ? { origin: o.origin } : {} }) };
  return handle({ event, resolve }).then((res) => ({ res, resolve, cookies, locals: event.locals }));
}

describe('an answer that does not say it may be kept is never kept by his browser', () => {
  it.each(['/api/me', '/api/dm', '/api/notifications', '/', '/messages'])('%s: private, no-store', async (path) => {
    expect((await ask(path)).res.headers.get('cache-control')).toBe('private, no-store');
  });
  it('what is public keeps its own words', async () => {
    const answer = () => new Response('', { headers: { 'cache-control': 'public, max-age=86400' } });
    expect((await ask('/help', { answer })).res.headers.get('cache-control')).toBe('public, max-age=86400');
  });
  it('a staff page is never kept, whatever it says, and however its address is written', async () => {
    const answer = () => new Response('', { headers: { 'cache-control': 'public, max-age=60' } });
    for (const path of ['/expert', '/%65xpert', '/admin/security']) expect((await ask(path, { answer })).res.headers.get('cache-control')).toBe('private, no-store');
  });
});

describe('a write to /api from another site is refused, however the address is written', () => {
  it.each(['/api/consent', '/%61pi/consent', '/a%70i/crisis/tickets'])('%s', async (path) => {
    const { res, resolve } = await ask(path, { method: 'POST', origin: 'https://other.test' });
    expect([res.status, (await res.json()).reason, resolve.mock.calls.length]).toEqual([403, 'cross_origin', 0]);
    expect((await ask(path, { method: 'POST', origin: 'https://mcsa.test' })).res.status).toBe(200);
  });
  it('reading is never refused, and an address that only looks like /api after two decodings is not /api', async () => {
    for (const method of ['GET', 'HEAD', 'OPTIONS']) expect((await ask('/api/me', { method, origin: 'https://other.test' })).res.status).toBe(200);
    expect((await ask('/%2561pi/consent', { method: 'POST', origin: 'https://other.test' })).res.status).toBe(200);
  });
  it('an address that cannot be decoded is passed on for the router to refuse, never a crash', async () => {
    expect((await ask('/%E0%A4%A')).resolve).toHaveBeenCalledOnce();
  });
});

describe('the session lookup failed: that is not "signed out"', () => {
  const me = async (e: never) => (await import('../../src/routes/api/me/+server')).GET(e) as Promise<Response>;
  const out = async (e: never) => (await import('../../src/routes/api/auth/signout/+server')).POST(e) as Promise<Response>;

  it('/api/me says it does not know; with no session it still says signed out', async () => {
    auth.getSession.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(null);
    const unknown = (await ask('/api/me', { sid: 's1', answer: me })).res, none = (await ask('/api/me', { answer: me })).res;
    expect([unknown.status, await unknown.json()]).toEqual([503, { ok: false, reason: 'unavailable' }]);
    expect([none.status, await none.json()]).toEqual([200, { signedIn: false }]);
  });
  const post = { method: 'POST', origin: 'https://mcsa.test', answer: out };
  it('log-out ends the session by the cookie itself', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res, cookies } = await ask('/api/auth/signout', { ...post, sid: 's1' });
    expect([auth.signOut.mock.calls, res.status, await res.json(), cookies.gone]).toEqual([[['s1']], 200, { ok: true }, true]);
  });
  it('and if that fails too, it says so and leaves the cookie, so the phone asks again', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    auth.signOut.mockRejectedValue(new Error('down'));
    const { res, cookies } = await ask('/api/auth/signout', { ...post, sid: 's1' });
    expect([res.status, await res.json(), cookies.gone]).toEqual([503, { ok: false, reason: 'unavailable' }, false]);
  });
  it('signed in: his session is ended; signed out, or no cookie: nothing to end', async () => {
    auth.getSession.mockResolvedValueOnce({ id: 's2' });
    expect((await ask('/api/auth/signout', { ...post, sid: 's2' })).cookies.gone).toBe(true);
    expect(auth.signOut.mock.calls).toEqual([['s2']]);
    auth.getSession.mockResolvedValueOnce(null);
    expect((await ask('/api/auth/signout', { ...post, sid: 'old' })).res.status).toBe(200);
    auth.getSession.mockRejectedValueOnce(new Error('down'));
    expect((await ask('/api/auth/signout', post)).res.status).toBe(200);
    expect(auth.signOut).toHaveBeenCalledOnce();
  });
});
