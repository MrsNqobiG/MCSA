import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';

/**
 * Integration finding (29 Nov, via the supervisor): hooks.server.ts had no handleError, so an exception escaping a
 * /api/crisis route got SvelteKit's default body, { message: 'Internal Error' }, with NO helpUrl, breaking "every
 * crisis response carries helpUrl". This forces a real throw out of the tickets route (the store throws mid-request),
 * (a throw from the store check, which runs before the route's own catch-all), then runs it through SvelteKit's own error path (handle_error_and_jsonify) with our handleError, and checks the body
 * the phone would get. Outside /api/crisis nothing changes. No error text, stack or request data is ever returned.
 */
// the store check runs BEFORE the route's own try/catch (which already answers with helpUrl): a throw there escapes
vi.mock('$lib/server/db', () => ({ storeConfigured: () => { throw new Error('config broken: SECRET-DETAIL'); }, getPool: () => ({ query: async () => { throw new Error('db down'); } }) }));
vi.mock('$lib/server/triage', () => ({ raiseTicket: async () => { throw new Error('db down: SECRET-DETAIL'); } }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: async () => ({ ok: true, raisedBy: null }) }));
vi.mock('$lib/server/flood', () => ({ floodMark: async () => {} }));
vi.mock('$lib/server/alert-outbox', () => ({ requestTick: () => {} }));

const { crisisErrorBody } = await import('../../src/lib/server/crisis-error');
// @ts-expect-error SvelteKit's own (internal, untyped) error path: the body it sends for an unexpected error
const { handle_error_and_jsonify } = await import('../../node_modules/@sveltejs/kit/src/runtime/server/utils.js');

const eventFor = (pathname: string) => ({ url: new URL('https://localhost' + pathname), route: { id: pathname }, request: new Request('https://localhost' + pathname, { method: 'POST' }) });
const viaKit = (pathname: string, error: unknown) =>
  handle_error_and_jsonify(eventFor(pathname), {}, { hooks: { handleError: ({ event, status, message }: { event: { url: URL }; status: number; message: string }) => crisisErrorBody(event.url.pathname, status, message) } }, error);

describe('an unexpected error on the crisis path still carries the help link', () => {
  it('a throw out of POST /api/crisis/tickets: the body says so plainly and carries helpUrl, with nothing of the error', async () => {
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
    const request = new Request('https://localhost/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) });
    let thrown: unknown = null;
    try { await (POST as unknown as (e: unknown) => Promise<Response>)({ request, locals: { session: null }, getClientAddress: () => '127.0.0.1' }); } catch (e) { thrown = e; }
    expect(thrown, 'the route really throws (no catch-all hides the case)').toBeInstanceOf(Error);
    const body = await viaKit('/api/crisis/tickets', thrown);
    expect(body).toEqual({ message: 'Internal Error', ok: false, reason: 'server_error', helpUrl: '/help' });
    expect(JSON.stringify(body)).not.toContain('SECRET-DETAIL');
  });
  it('every path under /api/crisis, never a lookalike; elsewhere SvelteKit\'s default stays', async () => {
    for (const p of ['/api/crisis', '/api/crisis/tickets', '/api/crisis/anything/later']) expect((await viaKit(p, new Error('x'))).helpUrl, p).toBe('/help');
    for (const p of ['/api/crisisx', '/api/me', '/expert', '/help']) expect(await viaKit(p, new Error('x')), p).toEqual({ message: 'Internal Error' });
  });
  it('the hook exports handleError and it uses crisisErrorBody (source check)', () => {
    const src = fs.readFileSync('src/hooks.server.ts', 'utf8');
    expect(src).toMatch(/export const handleError: HandleServerError = \(\{ event, status, message \}\) =>/);
    expect(src).toMatch(/crisisErrorBody\(event\.url\.pathname, status, message\)/);
  });
});
