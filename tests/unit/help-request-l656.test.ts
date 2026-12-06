import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createHelpRequester, anonRef } from '../../src/lib/help-request.js';

/**
 * L656 (gate 6; operator 30 Nov – 1 Dec): "Try once more" really tries once more (tryNow); a request that ends unsent
 * tells its listener (onStopped), so a held panel never stays on "still trying"; on a session-lookup fault an anonymous
 * copy goes at once ("do both"), once per request, under a stable UUID derived from his ref.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
type Sent = { consented?: boolean; clientRef?: string };

describe('L656 help requester', () => {
  it('anonRef: a valid UUID, not his, the same every time', () => {
    const ref = '0123abcd-1111-4222-8333-444455556666';
    const a = anonRef(ref)!;
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(a).not.toBe(ref);
    expect(anonRef(ref)).toBe(a);
    expect(anonRef(undefined)).toBeUndefined();
  });

  it('tryNow makes one real attempt even after every scheduled attempt is spent', async () => {
    vi.useFakeTimers();
    try {
      let n = 0;
      const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { n++; throw new Error('offline'); }) as typeof fetch });
      await r.start();
      for (let i = 0; i < 10; i++) await vi.advanceTimersByTimeAsync(60_000);
      const spent = n;
      await r.tryNow();
      expect(n).toBe(spent + 1);
      r.cancel();
    } finally { vi.useRealTimers(); }
  });

  it('a refusal calls onStopped (the held panel then says "not sent")', async () => {
    const stopped: number[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, onStopped: () => stopped.push(1), fetchImpl: (async () => json(400, { ok: false })) as typeof fetch });
    await r.start();
    expect(stopped).toEqual([1]);
  });

  it('"do both": a lookup fault sends ONE anonymous copy now (no consent flag, derived ref); the identified request stays', async () => {
    const sent: Sent[] = [];
    let call = 0;
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, believesSignedIn: () => true,
      fetchImpl: (async (_u: string, init: RequestInit) => { sent.push(JSON.parse(String(init.body))); call++; return call === 1 ? json(503, { ok: false, reason: 'unavailable' }) : json(200, { ok: true }); }) as typeof fetch
    });
    await r.start();
    await new Promise((x) => setTimeout(x, 10));
    const anon = sent.filter((b) => b.consented !== true);
    expect(anon).toHaveLength(1);
    expect(anon[0].clientRef).toBe(anonRef(sent[0].clientRef));
    expect(r.active(), 'his own request is still unsent and still tried').toBe(true);
    r.cancel();
  });

  it('no anonymous copy on an ordinary failure (no signal), nor on a 401 when the page knows he is signed out', async () => {
    const sent: Sent[] = [];
    const r1 = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async (_u: string, i: RequestInit) => { sent.push(JSON.parse(String(i.body))); throw new Error('offline'); }) as typeof fetch });
    await r1.start(); r1.cancel();
    const r2 = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, believesSignedIn: () => false, fetchImpl: (async (_u: string, i: RequestInit) => { sent.push(JSON.parse(String(i.body))); return json(401, { ok: false, reason: 'signed_out' }); }) as typeof fetch });
    await r2.start(); r2.cancel();
    await new Promise((x) => setTimeout(x, 10));
    expect(sent.every((b) => b.consented === true)).toBe(true);
  });
});
