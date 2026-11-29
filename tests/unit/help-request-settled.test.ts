import { describe, it, expect, beforeAll, afterAll } from 'vitest';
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
});
