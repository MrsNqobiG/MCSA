import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/** O6: what the phone says about a help request it could not send: an age bucket and a device class, once per bucket. */
const kept = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/offline-queue.js', () => ({ keptHelpAges: kept }));
const g = globalThis as { fetch: typeof fetch };
let real: typeof fetch, sent: { path: string; o: RequestInit }[], answer: () => Promise<Response>;
const settle = () => new Promise((ok) => setTimeout(ok, 5));
const fresh = async () => { vi.resetModules(); return (await import('../../src/lib/help-stuck.js')).reportStuck; };
beforeEach(() => {
  real = g.fetch; sent = []; answer = async () => new Response('{}');
  g.fetch = ((path: string, o: RequestInit) => { sent.push({ path, o }); return answer(); }) as typeof fetch;
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
});
afterEach(() => { g.fetch = real; vi.unstubAllGlobals(); });

describe('a help request stuck on the phone is reported', () => {
  it('the whole of what is sent: the event, the bucket, the kind of phone', async () => {
    kept.mockResolvedValue([{ id: 7, ageSeconds: 301 }]);
    await (await fresh())();
    expect(sent.map((s) => [s.path, s.o.method, s.o.keepalive, s.o.headers, JSON.parse(String(s.o.body))])).toEqual([
      ['/api/telemetry/net', 'POST', true, { 'content-type': 'application/json' }, { event: 'help_queue_stuck', deviceClass: 'android', ageBucket: '5m' }]
    ]);
  });
  it('a young one says nothing; each one speaks for itself; the same bucket is said once, the next bucket again', async () => {
    const report = await fresh();
    kept.mockResolvedValue([{ id: 1, ageSeconds: 299 }]); await report(); expect(sent).toHaveLength(0);
    kept.mockResolvedValue([{ id: 1, ageSeconds: 299 }, { id: 2, ageSeconds: 400 }, { id: 3, ageSeconds: 400 }]); await report(); await settle(); await report(); expect(sent).toHaveLength(2);
    kept.mockResolvedValue([{ id: 2, ageSeconds: 1800 }]); await report(); expect(sent).toHaveLength(3);
  });
  it.each([['no signal', async () => { throw new TypeError('x'); }], ['refused', async () => new Response('{}', { status: 503 })]])('%s: tried again at the next call', async (_w, bad) => {
    const report = await fresh();
    kept.mockResolvedValue([{ id: 1, ageSeconds: 400 }]);
    const good = answer; answer = bad; await report(); await settle();
    answer = good; await report(); await settle(); await report();
    expect(sent).toHaveLength(2);
  });
  it('a queue that cannot be read: nothing said, nothing thrown', async () => {
    kept.mockRejectedValue(new Error('storage'));
    await expect((await fresh())()).resolves.toBeUndefined();
    expect(sent).toHaveLength(0);
  });
  it.each([['iPhone; CPU iPhone OS 17', 'ios'], ['Windows NT 10.0', 'desktop'], ['something', 'other']])('%s is %s', async (ua, cls) => {
    vi.stubGlobal('navigator', { userAgent: ua });
    kept.mockResolvedValue([{ id: 1, ageSeconds: 400 }]);
    await (await fresh())();
    expect(JSON.parse(String(sent[0].o.body)).deviceClass).toBe(cls);
  });
});
