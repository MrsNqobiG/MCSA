import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/**
 * L652 (operator, 29 Nov, relayed: a help request still in flight at log-out — "Let it complete"). Log-out must be able
 * to WAIT for a request that is still going, for a bounded time, and learn how it ended. whenSettled(ms) answers:
 * 'none' (nothing in flight), 'sent' (the server said yes), 'pending' (still not sent when the time ran out: it is kept
 * on the phone, or still being tried). It never cancels anything.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const make = (fetchImpl: typeof fetch) => createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, fetchImpl });

describe('whenSettled: log-out waits for a help request, and never cancels it', () => {
  it('nothing in flight: "none", at once', async () => {
    expect(await make((async () => json(200, { ok: true })) as typeof fetch).whenSettled(50)).toBe('none');
  });
  it('a request the server accepts while log-out waits: "sent"', async () => {
    let answer: (r: Response) => void = () => {};
    const r = make((() => new Promise<Response>((res) => { answer = res; })) as typeof fetch);
    const started = r.start();
    const waiting = r.whenSettled(2000);
    await new Promise((x) => setTimeout(x, 20));
    answer(json(200, { ok: true }));
    expect(await waiting).toBe('sent');
    await started;
    expect(await r.whenSettled(50), 'afterwards nothing is in flight').toBe('none');
  });
  it('no answer in time: "pending", and the request is still alive (a later yes still lands)', async () => {
    let answer: (r: Response) => void = () => {};
    const r = make((() => new Promise<Response>((res) => { answer = res; })) as typeof fetch);
    const started = r.start();
    expect(await r.whenSettled(30)).toBe('pending');
    const again = r.whenSettled(2000);
    answer(json(200, { ok: true }));
    expect(await again).toBe('sent');
    await started;
  });
  it('tried and failed, kept on the phone for later: still "pending" (it has not gone)', async () => {
    const r = make((async () => { throw new Error('offline'); }) as typeof fetch);
    await r.start();
    expect(await r.whenSettled(30)).toBe('pending');
    r.cancel();
  });
  // L654 (gate 4): a request that ends WITHOUT being sent is 'stopped', never 'none' (log-out carried on in silence)
  it('the server refuses it while log-out waits: "stopped"', async () => {
    let answer: (r: Response) => void = () => {};
    const r = make((() => new Promise<Response>((res) => { answer = res; })) as typeof fetch);
    const started = r.start();
    const waiting = r.whenSettled(2000);
    await new Promise((x) => setTimeout(x, 20)); // the first attempt has started
    answer(json(400, { ok: false }));
    expect(await waiting).toBe('stopped');
    await started;
    expect(r.active()).toBe(false);
  });
  it('the server asks for his consent instead (403 consent_required): "stopped"', async () => {
    let answer: (r: Response) => void = () => {};
    const r = make((() => new Promise<Response>((res) => { answer = res; })) as typeof fetch);
    const started = r.start();
    const waiting = r.whenSettled(2000);
    await new Promise((x) => setTimeout(x, 20)); // the first attempt has started
    answer(json(403, { ok: false, reason: 'consent_required' }));
    expect(await waiting).toBe('stopped');
    await started;
  });
  it('active(): true while it is being tried, also when the phone could NOT keep a copy; false once sent or when none', async () => {
    const none = make((async () => json(200, { ok: true })) as typeof fetch);
    expect(none.active()).toBe(false);
    const notKept = createHelpRequester({ enqueue: async () => { throw new Error('no storage'); }, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { throw new Error('offline'); }) as typeof fetch });
    await notKept.start();
    expect(notKept.active(), 'not kept, still on the retry schedule').toBe(true);
    notKept.cancel();
    expect(notKept.active()).toBe(false);
    const ok = make((async () => json(200, { ok: true })) as typeof fetch);
    await ok.start();
    expect(ok.active()).toBe(false);
  });
  it('L655 (gate 5): not kept AND every in-app attempt spent: it is over and unsent ("stopped"), never "still trying"', async () => {
    vi.useFakeTimers();
    try {
      const r = createHelpRequester({ enqueue: async () => { throw new Error('no storage'); }, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { throw new Error('offline'); }) as typeof fetch });
      await r.start();
      expect(r.kept()).toBe(false);
      const waiting = r.whenSettled(10 * 60 * 1000);
      for (let i = 0; i < 10; i++) await vi.advanceTimersByTimeAsync(5 * 60 * 1000 / 5);
      expect(await waiting).toBe('stopped');
      expect(r.active()).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});
