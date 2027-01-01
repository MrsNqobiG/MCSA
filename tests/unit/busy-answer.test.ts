import { describe, it, expect, vi, beforeAll } from 'vitest';

/** What a man reads when the server is too busy for a page or an answer (AD2): never a dead end, the numbers are on it, and his phone keeps what it tried to send. */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test' } }));
const f = vi.hoisted(() => ({ decide: vi.fn(), getSession: vi.fn() }));
vi.mock('../../src/lib/server/load-shed.js', async (real) => ({ ...(await real<object>()), decide: f.decide }));
vi.mock('../../src/lib/server/auth', async (real) => ({ ...(await real<object>()), getSession: f.getSession }));
import cfg from '../../config/load-shed.v0.json';
import { snapshotAndReset } from '../../src/lib/server/metrics';

let handle: (a: { event: unknown; resolve: () => Promise<Response> }) => Promise<Response>;
beforeAll(async () => { handle = (await import('../../src/hooks.server')).handle as unknown as typeof handle; });
const ask = (path: string, resolve = async () => new Response('page')) => { const url = new URL('https://mcsa.test' + path); return handle({ event: { url, cookies: { get: () => 'sid' }, locals: {}, route: { id: null }, request: new Request(url) }, resolve }); };

describe('too busy', () => {
  it('an answer for the app: "busy", with the help page and when to try again; nothing else is asked for', async () => {
    f.decide.mockReturnValue('decorative'); const resolve = vi.fn(async () => new Response('page')), r = await ask('/api/feed', resolve);
    expect(f.decide).toHaveBeenCalledWith('/api/feed', 'GET', expect.any(Number), expect.objectContaining({ retryAfterSeconds: cfg.retryAfterSeconds }));
    expect([r.status, await r.json()]).toEqual([503, { ok: false, reason: 'busy', tier: 'decorative', helpUrl: '/help' }]);
    expect(['content-type', 'retry-after', 'cache-control'].map((h) => r.headers.get(h))).toEqual(['application/json', String(cfg.retryAfterSeconds), 'no-store']); expect(r.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect([resolve.mock.calls, f.getSession.mock.calls]).toEqual([[], []]); expect(snapshotAndReset().load.shed).toMatchObject({ decorative: 1 });
  });
  it('a page: plain words and the way to the numbers, never kept', async () => {
    f.decide.mockReturnValue('everything_else'); const r = await ask('/apiary'); expect(r.status).toBe(503); expect(await r.text()).toContain('href="/help"');
    expect(['content-type', 'retry-after', 'cache-control', 'x-mcsa-busy'].map((h) => r.headers.get(h))).toEqual(['text/html; charset=utf-8', String(cfg.retryAfterSeconds), 'no-store', '1']); expect(r.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
  it('not busy: the page itself', async () => { f.decide.mockReturnValue(null); f.getSession.mockResolvedValue(null); expect(await (await ask('/apiary')).text()).toBe('page'); });
});
