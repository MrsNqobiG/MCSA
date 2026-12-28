import { describe, it, expect, vi } from 'vitest';

/**
 * L941: every API route there is, asked while the server cannot look the session up. His phone acts on "signed out", "not allowed" and
 * "someone else's" (it forgets him, or deletes what it kept), so none of them may be said then. A new route is asked too. The database and
 * everything that sends are stand-ins that fail; a crash or a 5xx is "try again", which is right.
 */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test' } }));
vi.mock('../../src/lib/server/auth', async (real) => ({ ...(await real<object>()), getSession: async () => { throw new Error('down'); }, signOut: async () => { throw new Error('down'); } }));
const none = vi.hoisted(() => async () => { throw new Error('stand-in: no database'); });
vi.mock('../../src/lib/server/db', async (real) => ({ ...(await real<object>()), getPool: () => ({ query: none, connect: none, on() {} }), storeConfigured: () => true }));

/** They work for a man with no session, so a "no" there is about what he sent, not about who he is. Each with the reason. */
const NEEDS_NOBODY: Record<string, string> = {
  '/api/auth/recover': 'signing in with a recovery code', '/api/passkeys/signin/options': 'signing in', '/api/passkeys/signin/verify': 'signing in', '/api/auth/signup': 'joining'
};
const files = import.meta.glob<Record<string, unknown>>('../../src/routes/api/**/+server.ts');
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const ID = '00000000-0000-4000-8000-000000000001';

describe('no API route says who he is not, while we cannot check who he is', () => {
  it('there are routes to ask, and the list of exceptions names real ones only', () => {
    const paths = Object.keys(files).map((f) => f.slice('../../src/routes'.length, -'/+server.ts'.length));
    expect(paths.length).toBeGreaterThan(90);
    expect(Object.keys(NEEDS_NOBODY).filter((p) => !paths.includes(p))).toEqual([]);
  });
  it.each(Object.keys(files).map((f) => f.slice('../../src/routes'.length, -'/+server.ts'.length)).filter((p) => !(p in NEEDS_NOBODY)))('%s', async (route) => {
    const { handle } = (await import('../../src/hooks.server')) as unknown as { handle: (a: object) => Promise<Response> };
    const mod = await files[`../../src/routes${route}/+server.ts`]();
    const names = [...route.matchAll(/\[(?:\.\.\.)?(\w+)\]/g)].map((m) => m[1]), path = route.replace(/\[[^\]]+\]/g, ID), params = Object.fromEntries(names.map((n) => [n, ID]));
    for (const verb of VERBS.filter((v) => typeof mod[v] === 'function')) {
      const url = new URL('https://mcsa.test' + path), locals = {};
      const request = new Request(url, { method: verb, headers: { origin: 'https://mcsa.test', 'content-type': 'application/json' }, ...(verb === 'GET' ? {} : { body: '{}' }) });
      const event = { url, params, locals, request, route: { id: route }, cookies: { get: (n: string) => (n === 'mcsa_session' ? 's1' : undefined), set() {}, delete() {}, getAll: () => [] }, getClientAddress: () => '198.51.100.9', setHeaders() {}, fetch: none, isDataRequest: false };
      const res = await handle({ event, resolve: async (e: never) => { try { return await (mod[verb] as (e: never) => Promise<Response>)(e); } catch (e) { const s = (e as { status?: number }).status; return Response.json({ message: 'x' }, { status: s && s >= 300 ? s : 500 }); } } });
      const text = (res.headers.get('content-type') ?? '').includes('stream') ? '' : await res.text();
      expect([401, 403], `${verb} ${route}: ${text.slice(0, 120)}`).not.toContain(res.status);
      expect(text, verb).not.toMatch(/"signedIn":false|signed_out|queued_by_someone_else/);
      expect(res.headers.get('location') ?? '', verb).not.toMatch(/^\/signin/);
    }
  });
});
