import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/** L949, seventeenth review: a press that joins an earlier request of this page, and two taps that both had to wait for "who is signed in here". */
const T = Date.parse('2027-01-01T08:00:00Z'), MIN = 60_000, sent: Record<string, unknown>[] = [];
let answer: () => Promise<Response>, here = 'a', r: ReturnType<typeof createHelpRequester>;
const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
beforeEach(() => {
  vi.useFakeTimers({ now: T }); vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} }); vi.stubGlobal('navigator', { onLine: false }); sent.length = 0; here = 'a'; answer = () => Promise.reject(new Error('no signal'));
  r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, whoIsHere: () => here, pageHandle: () => '', fetchImpl: ((_u: string, o: { body: string }) => { sent.push(JSON.parse(o.body)); return answer(); }) as unknown as typeof fetch });
});
afterEach(() => { r.cancel(); vi.useRealTimers(); vi.unstubAllGlobals(); });
/** all its tries have failed, and then this long went by */
const spent = async (more: number) => { await r.start(); await vi.advanceTimersByTimeAsync(7 * MIN); expect([r.open(), r.unanswered()]).toEqual([false, true]); await vi.advanceTimersByTimeAsync(more); sent.length = 0; };

it('an hour old, its tries spent: a new press is a new request, unless another man is here now: then it is told on this one, which goes without a name, with the time of the press', async () => {
  await spent(60 * MIN); const pressed = Date.now(); expect(r.tryAgain(false, pressed)).toBe(false); expect(sent).toEqual([]);
  here = 'b'; await vi.advanceTimersByTimeAsync(4000); answer = () => json(200, { ok: true, line: 'sentNoName' }); expect(r.tryAgain(false, pressed, true)).toBe(true); await vi.advanceTimersByTimeAsync(0);
  expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ notHim: true, clientRef: r.ref(), pressedSeconds: 4 }); expect(r.tryAgain(false, pressed, true), 'answered: never again').toBe(false);
});
it('two taps that both waited for who is here are one moment, and not "pressed again"; one well after it is', async () => {
  let go = () => {}; answer = () => new Promise((ok) => { go = () => ok(new Response('{}', { status: 502 })); }); void r.start({ at: T - 5000 }); await vi.advanceTimersByTimeAsync(0);
  expect(r.tryAgain(false, T - 4000)).toBe(true); go(); await vi.advanceTimersByTimeAsync(6000); expect(sent).toHaveLength(2); expect(sent.map((b) => b.pressedSeconds)).toEqual([undefined, undefined]); expect(sent[0].attemptedSeconds).toBe(5); go(); await vi.advanceTimersByTimeAsync(0);
  void r.start({ at: T }); r.cancel(); sent.length = 0; void r.start({ at: T - 60_000 }); await vi.advanceTimersByTimeAsync(0); expect(r.tryAgain(false, Date.now() - 1000)).toBe(true); go(); await vi.advanceTimersByTimeAsync(0); await vi.advanceTimersByTimeAsync(6000); expect(sent.at(-1)!.pressedSeconds).toBeGreaterThanOrEqual(1);
});
it('who waits for a request on its way waits for what follows it at once as well', async () => {
  const goes: (() => void)[] = []; answer = () => new Promise((ok) => { goes.push(() => ok(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } }))); }); void r.start(); await vi.advanceTimersByTimeAsync(0); void r.notHim(); await vi.advanceTimersByTimeAsync(0);
  let over = false; void r.goNow().then(() => { over = true; }); goes[0](); await vi.advanceTimersByTimeAsync(0); expect([sent.length, over]).toEqual([2, false]); goes[1](); await vi.advanceTimersByTimeAsync(0); expect(over).toBe(true);
});
it('signal comes back and the earlier request goes before we know who is here: the press that waited is told beside it, once; one made after it went is a new request', async () => {
  for (const same of [false, true]) {
    await (same ? (async () => { await r.start(); await vi.advanceTimersByTimeAsync(7 * MIN); sent.length = 0; })() : spent(60 * MIN)); const pressed = Date.now(); expect(r.carries(pressed)).toBe(true); await vi.advanceTimersByTimeAsync(3000); if (!same) here = 'b';
    answer = () => json(200, { ok: true, line: 'sentNoName' }); await r.goNow(); expect(r.unanswered()).toBe(false); expect([r.carries(pressed), r.carries(Date.now() + 1), r.carries(undefined)]).toEqual([true, false, false]); expect(sent[0].pressedSeconds).toBeUndefined();
    expect(r.tryAgain(false, Date.now() + 1, true)).toBe(false); if (!same) expect(r.tryAgain(false, pressed), 'an hour old: only where another man is here').toBe(false); if (same) expect(r.tryAgain(true, pressed), 'it went under his name, and nobody is signed in now').toBe(false);
    expect(r.tryAgain(false, pressed, !same)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(sent).toHaveLength(2); expect(sent[1]).toMatchObject({ clientRef: sent[0].clientRef, pressedSeconds: 3, ...(same ? {} : { notHim: true }) }); r.cancel(); sent.length = 0; here = 'a'; answer = () => Promise.reject(new Error('no signal'));
  }
});
it('the same where the phone\'s queue delivered it, and a refusal carries nothing', async () => {
  await spent(0); const pressed = Date.now(); r.settledByQueue(r.ref(), true, 'sent', {}); answer = () => json(200, { ok: true }); expect(r.tryAgain(false, pressed)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(sent).toHaveLength(1);
  r.cancel(); answer = () => Promise.reject(new Error('no signal')); await spent(0); r.settledByQueue(r.ref(), false, undefined, {}); expect(r.carries(Date.now())).toBe(false); expect(r.tryAgain(false, Date.now(), true)).toBe(false);
});
