import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/** F318: he taps a number while his request is on its way. Safari may cut that one off and never say so, so after the tap it is sent once more, beside the first. */
type Click = { target: unknown };
let clicks: [(e: Click) => void, unknown][], removed: unknown[], sent: { body: Record<string, unknown>; init: RequestInit; land: (r: Response) => void; fail: () => void }[], states: unknown[];
const number = (found: boolean) => ({ closest: (s: string) => (s === 'a[href^="tel:"], a[href^="sms:"]' && found ? {} : null) });
const tap = (target: unknown = number(true)) => { for (const [f] of [...clicks]) f({ target }); };
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const took = (more: object = {}) => Response.json({ ok: true, line: 'sent', ...more });
const make = () => createHelpRequester({
  enqueue: async () => {}, removeQueued: async () => {}, setState: (s: unknown) => { states.push(s); },
  fetchImpl: (_u: string, init: RequestInit) => new Promise<Response>((land, no) => { sent.push({ body: JSON.parse(String(init.body)), init, land, fail: () => no(new TypeError('cut off')) }); init.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); })
} as never);
beforeEach(() => {
  vi.useFakeTimers(); clicks = []; removed = []; sent = []; states = [];
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} }); vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('addEventListener', (n: string, f: (e: Click) => void, capture: unknown) => { if (n === 'click') clicks.push([f, capture]); });
  vi.stubGlobal('removeEventListener', (n: string, f: unknown, capture: unknown) => { if (n === 'click') { removed.push(capture); clicks = clicks.filter(([g, c]) => g !== f || c !== capture); } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('he taps a number while his request is on its way', () => {
  it('every try is one that still arrives when he leaves the page', async () => {
    void make().start(); await wait(0); expect(sent).toHaveLength(1); expect(sent[0].init.keepalive).toBe(true);
  });
  it('the first is cut off and nobody says so: it goes once more after five seconds, the same request, and its answer counts', async () => {
    void make().start(); await wait(0); tap(); await wait(4999); expect(sent, 'not before its time').toHaveLength(1);
    await wait(1); expect(sent).toHaveLength(2); expect(sent[1].body).toEqual(sent[0].body); expect(sent[1].init.keepalive).toBe(true);
    sent[1].land(took()); await wait(0); expect(states.at(-1)).toBe('sent');
  });
  it('the tap is seen before the page can stop it, and nothing listens once the try has its answer', async () => {
    void make().start(); await wait(0); expect(clicks.map(([, c]) => c)).toEqual([true]); sent[0].land(took()); await wait(0);
    expect(states.at(-1)).toBe('sent'); expect([clicks, removed]).toEqual([[], [true]]);
  });
  it('answered within the five seconds: it does not go again', async () => {
    void make().start(); await wait(0); tap(); await wait(1000); sent[0].land(took()); await wait(60_000); expect(sent).toHaveLength(1);
  });
  it('two taps are one more try, five seconds after the last', async () => {
    void make().start(); await wait(0); tap(); await wait(3000); tap(); await wait(4999); expect(sent).toHaveLength(1); await wait(1); expect(sent).toHaveLength(2); await wait(3000); expect(sent).toHaveLength(2);
  });
  it('a tap on anything else, or on what has no place in the page, sends nothing more and breaks nothing', async () => {
    void make().start(); await wait(0); for (const t of [number(false), null, {}]) tap(t); await wait(11_000); expect(sent).toHaveLength(1);
  });
  it('the first fails while the second has not gone yet: the next try comes on the usual time', async () => {
    void make().start(); await wait(0); tap(); sent[0].fail(); await wait(0); expect(states.at(-1)).not.toBe('sent'); expect(clicks).toHaveLength(0);
    await wait(10_000); expect(sent.length).toBe(2); sent[1].land(took()); await wait(0); expect(states.at(-1)).toBe('sent');
  });
  it('a browser with no way to listen still sends', async () => {
    vi.stubGlobal('addEventListener', undefined); vi.stubGlobal('removeEventListener', undefined); void make().start(); await wait(0); expect(sent).toHaveLength(1); sent[0].land(took()); await wait(0); expect(states.at(-1)).toBe('sent');
  });
});
