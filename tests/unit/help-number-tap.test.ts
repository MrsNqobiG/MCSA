import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/** F318: he taps a number while his request is on its way. Safari may cut that one off and never say so, so after the tap it is sent once more, beside the first. */
type Click = { target: unknown };
let clicks: [(e: Click) => void, unknown][], removed: unknown[], sent: { body: Record<string, unknown>; init: RequestInit; land: (r: Response) => void; fail: () => void }[], states: unknown[];
const number = (found: boolean) => ({ closest: (s: string) => (s === 'a[href^="tel:"], a[href^="sms:"], a[href^="https://wa.me/"]' && found ? {} : null) });
const tap = (target: unknown = number(true)) => { for (const [f] of [...clicks]) f({ target }); };
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const took = (more: object = {}) => Response.json({ ok: true, line: 'sent', ...more });
const make = (more: object = {}) => createHelpRequester({
  enqueue: async () => {}, removeQueued: async () => {}, setState: (s: unknown) => { states.push(s); },
  fetchImpl: (_u: string, init: RequestInit) => new Promise<Response>((land, no) => { sent.push({ body: JSON.parse(String(init.body)), init, land, fail: () => no(new TypeError('cut off')) }); init.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); }), ...more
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
    await wait(1); expect(sent).toHaveLength(2); expect(sent[1].body).toEqual({ ...sent[0].body, attemptedSeconds: 5 }); expect(sent[1].init.keepalive).toBe(true);
    sent[1].land(took()); await wait(0); expect(states.at(-1)).toBe('sent');
  });
  it('gate 19, 18: the second says what is true when IT goes: how long ago he pressed by then, and no name once he has said it is not him, or once another man is named here', async () => {
    const a = make(); void a.start(); await wait(0); tap(); await wait(2000); void a.notHim(); await wait(3000); expect(sent).toHaveLength(2); expect(sent[1].body).toMatchObject({ clientRef: sent[0].body.clientRef, notHim: true, attemptedSeconds: 5 });
    sent[1].land(took({ line: 'sentNoReply' })); await wait(0); expect(states.at(-1)).toBe('sentNoReply'); await wait(60_000); expect(sent, 'that answer knew it: it does not go again').toHaveLength(2);
    sent = []; clicks = []; let here = 'he'; const b = make({ whoIsHere: () => here }); void b.start({ askedNow: true }); await wait(300); expect(sent[0].body).toMatchObject({ askedNow: true }); tap(); here = 'another'; await wait(5000);
    expect(sent).toHaveLength(2); expect(sent[1].body).toMatchObject({ notHim: true }); expect(sent[1].body).not.toHaveProperty('askedNow');
  });
  it('the first is answered after he said that it is not him, and before the second went: it goes again without the name', async () => {
    const a = make(); void a.start(); await wait(0); tap(); void a.notHim(); await wait(0); sent[0].land(took()); await wait(0); expect(sent.at(-1)!.body).toMatchObject({ notHim: true }); expect(sent).toHaveLength(2); await wait(5000); expect(sent, 'and the second of that try is called off').toHaveLength(2);
  });
  it('stopped within the five seconds: nothing more goes', async () => { const a = make(); void a.start(); await wait(0); tap(); a.cancel(); await wait(60_000); expect(sent).toHaveLength(1); });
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
