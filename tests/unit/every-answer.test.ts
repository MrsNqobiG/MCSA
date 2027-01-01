import { NUMBERS_CSP } from '../../src/lib/offline-fallback';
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

let last: Request | undefined;
const jar = (sid?: string) => ({ gone: false, cleared: [] as string[], get: (n: string) => (n === 'mcsa_session' ? sid : undefined), delete(n: string, o: { path: string }) { if (o.path === '/') this.cleared.push(n); this.gone = this.cleared.includes('mcsa_session'); } }); // any other path would leave the cookie there
function ask(path: string, o: { data?: boolean; enhanced?: boolean; method?: string; origin?: string; sid?: string; body?: string; answer?: (e: never) => Response | Promise<Response> } = {}) {
  const url = new URL('https://mcsa.test' + path), cookies = jar(o.sid), resolve = vi.fn(async (e: unknown) => (o.answer ?? (() => new Response('{}')))(e as never));
  const event = { url, cookies, route: { id: null }, locals: {} as Record<string, unknown>, request: new Request(url, { method: o.method ?? 'GET', body: o.body, headers: { ...(o.origin ? { origin: o.origin } : {}), ...(o.enhanced ? { 'x-sveltekit-action': 'true' } : {}) } }), isDataRequest: o.data === true };
  last = event.request;
  return handle({ event, resolve }).then((res) => ({ res, resolve, cookies, locals: event.locals }));
}

describe('an answer that does not say it may be kept is never kept by his browser', () => {
  it.each(['/', '/tools', '/welcome/story', '/settings/contact', '/goals', '/better-man/lookback', '/wins/new', '/bookings/share', '/bookings/questions'])('%s is the same for everyone: asked about again each time, but Back may bring it back with his typed words', async (path) => {
    expect((await ask(path)).res.headers.get('cache-control')).toBe('private, no-cache');
    expect((await ask(path, { method: 'POST', origin: 'https://mcsa.test' })).res.headers.get('cache-control'), 'an answer to a form').toBe('private, no-store');
    expect((await ask(path, { answer: () => new Response('', { status: 500 }) })).res.headers.get('cache-control'), 'an error').toBe('private, no-store');
  });
  it.each(['/firesides', '/messages/ask', '/messages', '/tools/private', '/firesides/request', '/goodbye', '/wins', '/recover', '/mfa'])('%s: private, no-store', async (path) => {
    expect((await ask(path)).res.headers.get('cache-control')).toBe('private, no-store');
  });
  it.each(['/api/me', '/api/dm', '/%61pi/notifications'])('%s: no-store', async (path) => {
    expect((await ask(path)).res.headers.get('cache-control')).toBe('no-store');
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

describe('the page list in the security map is the one the code uses', () => {
  it('each page may be kept, and no page that may is missing there', async () => {
    const { readFileSync } = await import('node:fs');
    const one = (p: string) => p.replace(/^\/welcome\/.+/, '/welcome/…');
    const row = readFileSync('docs/security/ws6-asvs-map.md', 'utf8').split('\n').find((l) => l.startsWith('| V14.3.2'))!, said = row.slice(row.indexOf('These pages say'), row.indexOf('(L949)'));
    const listed = [...said.matchAll(/`(\/[^`]*)`/g)].map((x) => x[1]), pages = Object.keys(import.meta.glob('../../src/routes/**/+page.svelte')).map((f) => f.slice('../../src/routes'.length, -'/+page.svelte'.length).replace(/\[\w+\]/g, 'story') || '/');
    const may = []; for (const x of pages) if ((await ask(x)).res.headers.get('cache-control') === 'private, no-cache') may.push(one(x));
    expect([...new Set(may)].sort()).toEqual([...new Set(listed)].sort());
  });
  it('a page on it is made without looking at who he is, and says nothing of its own about keeping', async () => {
    const loads = import.meta.glob('../../src/routes/**/+page.server.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>; let seen = 0;
    for (const [f, src] of Object.entries(loads)) {
      const at = f.slice('../../src/routes'.length, -'/+page.server.ts'.length).replace(/\[\w+\]/g, 'story') || '/', load = /export const load[\s\S]*?(?=\nexport |$)/.exec(src)?.[0] ?? '';
      if ((await ask(at)).res.headers.get('cache-control') !== 'private, no-cache') continue;
      seen++; expect(load, at).not.toMatch(/locals|cookies|setHeaders/);
    }
    expect(seen).toBeGreaterThan(1);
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
  const routes = import.meta.glob<Record<string, (e: never) => Promise<Response>>>('../../src/routes/api/**/+server.ts');
  /** the real routes a man uses, asked while the lookup fails */
  const real = (path: string, verb: string) => async (e: never) => ((await routes[`../../src/routes${path}/+server.ts`]()) as Record<string, (e: never) => Promise<Response>>)[verb](e);
  it.each([['/api/dm', 'GET'], ['/api/dm', 'POST'], ['/api/posts', 'POST'], ['/api/reports', 'POST'], ['/api/mutes', 'POST'], ['/api/checkin', 'POST'], ['/api/feed', 'GET'], ['/api/contact', 'GET'],
    ['/api/consent', 'GET'], ['/api/consent', 'POST'], ['/api/me/export', 'POST'], ['/api/me/delete', 'POST'], ['/api/me/sessions', 'GET'], ['/api/profile/avatar', 'POST'], ['/api/cosign', 'GET'], ['/api/firesides', 'GET'], ['/api/notifications', 'GET']] as const)('%s %s: busy, try again; never "signed out"', async (path, method) => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res } = await ask(path, { method, origin: 'https://mcsa.test', sid: 's1', answer: real(path, method) });
    expect([res.status, await res.json(), res.headers.get('cache-control')]).toEqual([503, { ok: false, reason: 'busy', helpUrl: '/help' }, 'no-store']);
    expect(res.headers.get('retry-after')).toBe('10');
  });
  it('and when the lookup worked and he really is signed out, that is still what he is told', async () => {
    auth.getSession.mockResolvedValue(null);
    const { res } = await ask('/api/dm', { answer: real('/api/dm', 'GET') });
    expect([res.status, (await res.json()).reason]).toEqual([401, 'signed_out']);
  });
  it('"someone else\'s" is never said of what his phone kept, so the phone does not delete it', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { classifyAnswer } = await import('../../src/lib/server-answer.js');
    const { res } = await ask('/api/crisis/tickets', { method: 'POST', origin: 'https://mcsa.test', answer: () => Response.json({ ok: false, reason: 'queued_by_someone_else' }, { status: 409 }) });
    expect([res.status, classifyAnswer(res.status, await res.json())]).toEqual([503, 'retry']);
  });
  it.each([['/api/passkeys/signin/options', 401, { ok: false, reason: 'no_pending_signin' }], ['/api/auth/signin', 401, { ok: false }], ['/api/dm', 200, { ok: true }], ['/api/dm', 400, { ok: false, reason: 'signed_out' }], ['/api/dm', 409, { ok: false }]])('%s %i %o: an answer that is not about his session stays as it is', async (path, status, body) => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res } = await ask(path as string, { answer: () => Response.json(body, { status: status as number }) });
    expect([res.status, await res.json()]).toEqual([status, body]);
  });
  it('the help request route may say so itself (F300): its 503 goes out as it is, and the phone keeps the request for either answer', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { classifyAnswer } = await import('../../src/lib/server-answer.js');
    for (const [reason, status, out] of [['store_unavailable', 503, 'store_unavailable'], ['signed_out', 401, 'busy']] as const) {
      const { res } = await ask('/api/crisis/tickets', { method: 'POST', origin: 'https://mcsa.test', answer: () => Response.json({ ok: false, helpUrl: '/help', reason }, { status }) });
      const said = await res.json();
      expect([res.status, said.reason, said.helpUrl, classifyAnswer(res.status, said)]).toEqual([503, out, '/help', 'retry']);
    }
  });
  it('an answer that is not JSON, or says it is and is not, is passed on whole', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    for (const type of ['text/plain', 'application/json']) expect(await (await ask('/api/dm', { answer: () => new Response('words', { status: 409, headers: { 'content-type': type } }) })).res.text()).toBe('words');
  });
  it('a page that would send him to sign in says busy, with the help link; any other page or address is left alone', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const go = (to: string, status = 303) => () => new Response(null, { status, headers: { location: to } });
    for (const to of ['/signin', '/signin?next=/grootman']) {
      const { res } = await ask('/grootman', { answer: go(to) });
      expect([res.status, res.headers.get('location'), res.headers.get('content-type')]).toEqual([503, null, 'text/html; charset=utf-8']);
      expect(await res.text()).toContain('href="/help"');
    }
    for (const answer of [go('/mfa/enrol'), go('/signin-help'), () => new Response('page'), () => new Response(null, { status: 303 }), go('/signin', 201)]) expect((await ask('/grootman', { answer })).res.status).not.toBe(503);
    auth.getSession.mockResolvedValue(null);
    expect((await ask('/grootman', { answer: go('/signin') })).res.status).toBe(303);
  });
  it('a staff page says it could not check him, never that he is not allowed', async () => {
    const { requireStaff } = await import('../../src/lib/server/authz');
    const why = (locals: unknown) => { try { requireStaff(locals as App.Locals, ['expert']); } catch (e) { return (e as { status: number }).status; } };
    expect([why({ session: null, sessionUnknown: true }), why({ session: null }), why({ session: { role: 'member' }, sessionUnknown: false })]).toEqual([503, 403, 403]);
  });
  it('his messages with the on-call team: could not be loaded, never "sign in"; his words come back', async () => {
    const page = await import('../../src/routes/care/+page.server'), locals = { session: null, sessionUnknown: true };
    expect(await page.load({ locals, url: new URL('https://mcsa.test/care') } as never)).toMatchObject({ signedIn: true, down: true, thread: null });
    expect(await page.load({ locals: { session: null }, url: new URL('https://mcsa.test/care') } as never)).toMatchObject({ signedIn: false, down: false });
    const form = new FormData(); form.set('text', 'synthetic words');
    const sent = (l: unknown) => (page.actions.send as unknown as (e: unknown) => Promise<{ status: number; data: { text: string; message: string } }>)({ locals: l, request: new Request('https://mcsa.test/care', { method: 'POST', body: form }) });
    expect(await sent(locals)).toMatchObject({ status: 503, data: { text: 'synthetic words', message: 'Not sent. Please try again.' } });
    expect(await sent({ session: null })).toMatchObject({ status: 401, data: { message: expect.stringContaining('signed out') } });
  });
  it('the busy answers hold no script and are never kept', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const api = (await ask('/api/dm', { answer: () => Response.json({ reason: 'signed_out' }, { status: 401 }) })).res, page = (await ask('/grootman', { answer: () => new Response(null, { status: 300, headers: { location: '/signin' } }) })).res;
    for (const r of [api, page]) expect([r.status, r.headers.get('retry-after'), r.headers.get('cache-control')]).toEqual([503, '10', expect.stringContaining('no-store')]);
    expect(api.headers.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"); expect(page.headers.get('content-security-policy')).toBe(NUMBERS_CSP);
    expect(api.headers.get('content-type')).toBe('application/json');
    for (const [status, location] of [[400, '/signin'], [303, '/x/signin']] as const) expect((await ask('/grootman', { answer: () => new Response(null, { status, headers: { location } }) })).res.status).toBe(status);
    expect((await ask('/api/dm', { answer: () => new Response(null, { status: 401 }) })).res.status, 'no type at all: passed on').toBe(401);
  });
  it('an address that only starts or ends like a page that is the same for everyone is not one', async () => {
    for (const p of ['/tools/box', '/x/tools', '/welcome/a/b', '/settings/contact/x', '/settings']) expect((await ask(p)).res.headers.get('cache-control'), p).toBe('private, no-store');
    expect((await ask('/welcome')).res.headers.get('cache-control')).toBe('private, no-cache');
  });
  it('a request body the route never read is read before the answer goes, or the phone sees a broken connection', async () => {
    const { res } = await ask('/api/consent', { method: 'POST', origin: 'https://mcsa.test', body: 'words' });
    expect(res.status).toBe(200);
    expect(last!.bodyUsed).toBe(true);
    await ask('/api/consent', { method: 'POST', origin: 'https://mcsa.test', body: 'words', answer: async (e: never) => new Response(await (e as { request: Request }).request.text()) });
    expect(last!.bodyUsed).toBe(true);
  });
  it('only a POST to the help request address counts as one on the monitor', async () => {
    const m = await import('../../src/lib/server/metrics'), o = { method: 'POST', origin: 'https://mcsa.test' };
    m.snapshotAndReset();
    await ask('/api/crisis/tickets'); await ask('/api/consent', o);
    const count = () => (m.snapshotAndReset() as unknown as { ticketEndpoint: { requests: number; errors: number } }).ticketEndpoint;
    expect(count()).toMatchObject({ requests: 0, errors: 0 });
    await ask('/api/crisis/tickets', { ...o, answer: () => new Response('', { status: 500 }) });
    expect(count()).toMatchObject({ requests: 1, errors: 1 });
  });
  const post = { method: 'POST', origin: 'https://mcsa.test', answer: out };
  it('log-out ends the session by the cookie itself', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res, cookies } = await ask('/api/auth/signout', { ...post, sid: 's1' });
    expect(auth.getSession).toHaveBeenCalledWith('s1');
    expect([auth.signOut.mock.calls, res.status, await res.json(), cookies.cleared]).toEqual([[['s1']], 200, { ok: true }, ['mcsa_session', 'mcsa_here']]); // F310: the cookie that names him goes too
  });
  it('and if that fails too, it says so and leaves the cookie, so the phone asks again', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    auth.signOut.mockRejectedValue(new Error('down'));
    const m = await import('../../src/lib/server/metrics'); m.snapshotAndReset();
    const { res, cookies } = await ask('/api/auth/signout', { ...post, sid: 's1' });
    expect([res.status, await res.json(), cookies.cleared]).toEqual([503, { ok: false, reason: 'unavailable' }, []]);
    expect(m.snapshotAndReset().failOpen.sign_out_failed, 'and the monitor hears of it').toBe(1);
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

describe('inside the app, a page and a form ask in their own way, and are answered in it', () => {
  const to = (location: string) => () => Response.json({ type: 'redirect', location });
  it('a page that would send him to sign in: the page says busy; the shape is the one the app reads', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res } = await ask('/grootman/__data.json', { data: true, answer: to('/signin?next=%2Fgrootman') });
    expect([res.status, res.headers.get('content-type'), res.headers.get('retry-after'), res.headers.get('x-mcsa-busy'), await res.json()]).toEqual([503, 'application/json', '10', '1', { message: 'The app is busy right now. Try again in a few seconds.' }]);
  });
  it('a form that would: an error he sees where he is, so what he typed stays', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    const { res } = await ask('/goals', { method: 'POST', enhanced: true, answer: to('/signin') });
    expect([res.status, await res.json()]).toEqual([503, { type: 'error', status: 503, error: { message: 'The app is busy right now. Try again in a few seconds.' } }]);
  });
  it('an answer that is not JSON is not read as one, however it was asked for; "busy" is marked only on our own busy answer', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    for (const headers of [{ 'content-type': 'text/plain' }, {}] as Record<string, string>[]) expect((await ask('/x', { data: true, answer: () => new Response(new TextEncoder().encode('{"type":"redirect","location":"/signin"}'), { headers }) })).res.status).toBe(200);
    expect((await ask('/tools')).res.headers.get('x-mcsa-busy')).toBeNull();
    expect((await ask('/tools', { answer: () => new Response('x', { status: 503 }) })).res.headers.get('x-mcsa-busy')).toBe('1');
    auth.getSession.mockResolvedValue(null);
    expect((await ask('/tools', { answer: () => new Response('x', { status: 503 }) })).res.headers.get('x-mcsa-busy')).toBeNull();
    expect((await ask('/x', { data: true, answer: () => Response.json({ type: 'data', location: '/signin' }) })).res.status).toBe(200);
  });
  it('any other answer goes out as it is; and when he really is signed out, he is led to sign in', async () => {
    auth.getSession.mockRejectedValue(new Error('down'));
    for (const answer of [to('/goodbye'), to('/signin-help'), () => Response.json({ type: 'data', nodes: [] }), () => new Response('not json', { headers: { 'content-type': 'application/json' } })]) expect((await ask('/x', { data: true, answer })).res.status).toBe(200);
    auth.getSession.mockResolvedValue(null);
    expect((await ask('/grootman/__data.json', { data: true, answer: to('/signin') })).res.status).toBe(200);
  });
  it.each(['not_expert', 'not_staff'])('an expert or moderator we could not look up is never told "%s"', async (reason) => {
    auth.getSession.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(null);
    const answer = () => Response.json({ ok: false, reason }, { status: 403 });
    expect([(await ask('/api/expert/oncall', { answer })).res.status, (await ask('/api/expert/oncall', { answer })).res.status]).toEqual([503, 403]);
  });
});

describe('the people running this hear of it, and the numbers never wait', () => {
  const counts = async () => (await import('../../src/lib/server/metrics')).snapshotAndReset().failOpen;
  it('every failed lookup is counted; the log gets one line a minute at most, with nothing about him', async () => {
    await counts();
    const line = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.useFakeTimers({ now: Date.now() + 3600_000 });
    try {
      auth.getSession.mockRejectedValue(new Error('synthetic secret'));
      for (let i = 0; i < 3; i++) await ask('/tools', { sid: 'synthetic-session' });
      const said = () => line.mock.calls.map((c) => String(c[0])).filter((l) => l.includes('session_lookup_failed'));
      expect([(await counts()).session_lookup_failed, said().length]).toEqual([3, 1]);
      expect(said()[0]).not.toMatch(/synthetic/);
      vi.advanceTimersByTime(60_001); await ask('/tools'); expect(said()).toHaveLength(2);
    } finally { vi.useRealTimers(); line.mockRestore(); }
  });
  it.each(['/help', '/help/', '/help/numbers'])('%s asks nothing about him, so a database that hangs cannot hold it up', async (path) => {
    auth.getSession.mockImplementation(() => new Promise(() => {}));
    const { res, locals } = await ask(path, { answer: () => new Response('numbers') });
    expect([await res.text(), auth.getSession.mock.calls.length, locals.sessionUnknown]).toEqual(['numbers', 0, undefined]);
  });
  it('any other page does ask, also one that only starts like it', async () => {
    auth.getSession.mockResolvedValue(null);
    for (const path of ['/helpers', '/help/numbers/x', '/x/help', '/']) await ask(path);
    expect(auth.getSession).toHaveBeenCalledTimes(4);
  });
  it('"not changed" carries no policy: the browser would write it over the help card\'s own strict one', async () => {
    const { res } = await ask('/help', { answer: () => new Response(null, { status: 304 }) });
    expect(res.headers.get('content-security-policy')).toBeNull();
    expect((await ask('/help', { answer: () => new Response('x') })).res.headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
  });
});

describe('the front door, exactly', () => {
  const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  it('from another site: what it says, and that it may load nothing', async () => {
    const { res } = await ask('/api/consent', { method: 'POST', origin: 'https://other.test' });
    expect([res.status, await res.json(), res.headers.get('content-type')]).toEqual([403, { ok: false, reason: 'cross_origin', helpUrl: '/help' }, 'application/json']);
    expect(res.headers.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  });
  it('the numbers never ask who he is; any other page does', async () => {
    auth.getSession.mockResolvedValue(null);
    for (const path of ['/help', '/help/', '/help/numbers', '/help/numbers/']) expect((await ask(path)).locals).toEqual({ session: null });
    expect(auth.getSession).not.toHaveBeenCalled();
    for (const path of ['/xhelp', '/x/help', '/helpful', '/help/numbersx', '/help/numbers/x']) await ask(path);
    expect(auth.getSession).toHaveBeenCalledTimes(5);
  });
  it('a staff word further along an address is no staff page', async () => {
    const answer = () => new Response('', { headers: { 'cache-control': 'public, max-age=60' } });
    expect((await ask('/x/expert', { answer })).res.headers.get('cache-control')).toBe('public, max-age=60');
  });
  it('the lookup failed: one line in the log a minute, and only our own "busy" is marked so', async () => {
    const say = vi.spyOn(console, 'error').mockImplementation(() => {}), at = Date.now() + 24 * 3600_000; // later than any test above
    vi.useFakeTimers({ now: at, toFake: ['Date'] });
    try {
      auth.getSession.mockRejectedValue(new Error('down'));
      const lines = () => say.mock.calls.flat().filter((l) => String(l).includes('session_lookup_failed')).length;
      const { res, locals } = await ask('/tools', { answer: () => new Response('page') });
      expect([locals, res.status, res.headers.get('x-mcsa-busy'), lines()]).toEqual([{ session: null, sessionUnknown: true }, 200, null, 1]);
      vi.setSystemTime(at + 60_000); await ask('/tools'); expect(lines(), 'at sixty seconds: not yet').toBe(1);
      vi.setSystemTime(at + 60_001); await ask('/tools'); expect(lines()).toBe(2);
      expect((await ask('/tools', { answer: () => new Response('', { status: 503 }) })).res.headers.get('x-mcsa-busy')).toBe('1');
      auth.getSession.mockReset().mockResolvedValue(null);
      expect((await ask('/tools', { answer: () => new Response('', { status: 503 }) })).res.headers.get('x-mcsa-busy'), 'he is known to be signed out: not ours').toBeNull();
    } finally { vi.useRealTimers(); say.mockRestore(); }
  });
  it('a body the route did not read is read, one it did read is left alone', async () => {
    await ask('/api/x', { method: 'POST', origin: 'https://mcsa.test', body: 'x' });
    expect(last!.bodyUsed).toBe(true);
    const spy = vi.spyOn(Request.prototype, 'arrayBuffer');
    try {
      await ask('/api/x', { method: 'POST', origin: 'https://mcsa.test', body: 'x', answer: (async (e: { request: Request }) => { await e.request.text(); return new Response('{}'); }) as never });
      await ask('/tools');
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
  it('the lookup failed inside the app: only a way to the sign-in page is turned into "busy"', async () => {
    auth.getSession.mockRejectedValue(new Error('down')); vi.spyOn(console, 'error').mockImplementation(() => {});
    const busy = 'The app is busy right now. Try again in a few seconds.';
    const go = async (o: Parameters<typeof ask>[1]) => { const { res } = await ask('/goals', { sid: 's', method: o?.enhanced ? 'POST' : 'GET', origin: 'https://mcsa.test', ...o }); return [res.status, await res.text()]; };
    const away = { type: 'redirect', location: '/signin?x' };
    expect(await go({ data: true, answer: json(away) })).toEqual([503, JSON.stringify({ message: busy })]);
    expect(await go({ enhanced: true, answer: json(away) })).toEqual([503, JSON.stringify({ type: 'error', status: 503, error: { message: busy } })]);
    for (const other of [{ type: 'redirect', location: '/signing' }, { type: 'redirect', location: '/x/signin' }, { type: 'success', location: '/signin' }, null]) expect(await go({ data: true, answer: json(other) })).toEqual([200, JSON.stringify(other)]);
    // the same words, but not JSON, or not from inside the app: the page's own answer
    expect(await go({ data: true, answer: () => new Response(JSON.stringify(away)) })).toEqual([200, JSON.stringify(away)]);
    expect(await go({ data: true, answer: () => { const r = new Response(JSON.stringify(away)); r.headers.delete('content-type'); return r; } })).toEqual([200, JSON.stringify(away)]);
    expect(await go({ answer: json(away) })).toEqual([200, JSON.stringify(away)]);
    expect(await go({ answer: () => new Response('there', { status: 303 }) }), 'a redirect to nowhere').toEqual([303, 'there']);
    vi.restoreAllMocks();
  });
});

