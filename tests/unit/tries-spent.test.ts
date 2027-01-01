import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';
import { attemptsAtSeconds, samePressMinutes } from '../../config/crisis-retry.v0.json';

/** F903: every try of "I'm not safe" went unanswered. Coming back to the page sends the same request once more; a new press soon after is the same
 *  request, unless the team has closed that one. In doubt it is a new request: two are better than none. */
type Sent = { clientRef: string; nextRef?: string; notHim?: boolean };
type Kept = Sent & { path: string };
const yes = (more: object = {}) => new Response(JSON.stringify({ ok: true, ...more }), { status: 200, headers: { 'content-type': 'application/json' } });
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function phone({ full = false } = {}) {
  const p = { sent: [] as Sent[], states: [] as string[], kept: [] as Kept[], here: 'him', answer: null as null | (() => Response | Promise<Response>), last: () => p.states.at(-1), r: null as unknown as ReturnType<typeof createHelpRequester> };
  p.r = createHelpRequester({
    enqueue: async (path, body) => { if (full) throw new Error('full'); p.kept.push({ path, ...body }); },
    removeQueued: async (pred) => { p.kept = p.kept.filter((k) => !pred(k.path, k)); },
    mark: async (ref: unknown, b: object) => { for (const k of p.kept) if (k.clientRef === ref) Object.assign(k, b); },
    setState: (s) => { p.states.push(s); }, whoIsHere: () => p.here,
    fetchImpl: (async (_u: string, o: RequestInit) => { p.sent.push(JSON.parse(String(o.body))); if (!p.answer) throw new Error('no answer'); return p.answer(); }) as typeof fetch
  });
  return p;
}
async function spent(o = {}) {
  const p = phone(o); void p.r.start(); await vi.advanceTimersByTimeAsync(400_000);
  expect(p.sent).toHaveLength(attemptsAtSeconds.length); return p;
}

describe('he comes back to the page', () => {
  it.each([false, true])('the same request goes once more, and he hears that it was sent (storage full: %s)', async (full) => {
    const p = await spent({ full }); expect(p.last()).toBe(full ? 'notSure' : 'queuedNotSure'); p.answer = () => yes();
    p.r.back(); await vi.advanceTimersByTimeAsync(10);
    expect(p.sent).toHaveLength(7); expect(new Set(p.sent.map((s) => s.clientRef)).size).toBe(1); expect(p.last()).toBe('sent'); expect(p.kept).toEqual([]);
    p.r.back(); await vi.advanceTimersByTimeAsync(400_000); expect(p.sent).toHaveLength(7);
  });
  it('each return is one try, with no timer after it; two at once are one', async () => {
    const p = await spent(); p.r.back(); p.r.back(); await vi.advanceTimersByTimeAsync(900_000); expect(p.sent).toHaveLength(7); expect(p.last()).toBe('queuedNotSure');
    p.r.back(); await vi.advanceTimersByTimeAsync(900_000); expect(p.sent).toHaveLength(8);
  });
  it('nothing goes while the tries still run, after a no, after a log-out here or in another tab, or when nothing was asked', async () => {
    const none = phone(); none.r.back(); expect(none.sent).toHaveLength(0);
    const p = phone(); void p.r.start(); await vi.advanceTimersByTimeAsync(1000); p.r.back(); await vi.advanceTimersByTimeAsync(10); expect(p.sent).toHaveLength(1); p.r.cancel();
    const no = phone(); no.answer = () => new Response('{"ok":false}', { status: 400 }); await no.r.start(); no.r.back(); await vi.advanceTimersByTimeAsync(10); expect(no.sent).toHaveLength(1);
    const out = await spent(); out.r.cancel(); out.r.back(); await vi.advanceTimersByTimeAsync(10); expect(out.sent).toHaveLength(6);
    const tab = await spent(); tab.r.keptIsGone(); tab.r.back(); await vi.advanceTimersByTimeAsync(10); expect(tab.sent).toHaveLength(6);
  });
  it('another man is here now: it goes without a name', async () => { const p = await spent(); p.here = 'another'; p.answer = () => yes({ line: 'sentNoReply' }); p.r.back(); await vi.advanceTimersByTimeAsync(10); expect(p.sent.at(-1)!.notHim).toBe(true); });
});

describe('he presses again after the tries ran out', () => {
  it('soon after: the same request, with a second reference in case the team has closed the first; on the phone too', async () => {
    const p = await spent(); void p.r.start(); await vi.advanceTimersByTimeAsync(10);
    const s = p.sent.at(-1)!; expect(s.clientRef).toBe(p.sent[0].clientRef); expect(s.nextRef).toMatch(/^[0-9a-f-]{36}$/); expect(s.nextRef).not.toBe(s.clientRef);
    expect(p.kept.map((k) => [k.clientRef, k.nextRef])).toEqual([[s.clientRef, s.nextRef]]);
    await vi.advanceTimersByTimeAsync(400_000); expect(p.sent).toHaveLength(12); // the whole round again
  });
  it('the first copy, answered from the phone\'s queue, is not the answer to the new press where the professional has closed that one', async () => {
    const p = await spent(); void p.r.start(); await vi.advanceTimersByTimeAsync(10); const s = p.sent.at(-1)!;
    expect(p.r.settledByQueue(s.clientRef, true, undefined, { clientRef: s.clientRef }, undefined, true)).toBe(true); expect(p.last()).not.toBe('sent'); expect(p.r.unanswered()).toBe(true);
    await vi.advanceTimersByTimeAsync(10); expect(p.sent.length, 'and that press goes at once').toBe(8); expect(p.sent.at(-1)!.nextRef).toBe(s.nextRef);
    p.r.settledByQueue(s.clientRef, true, undefined, { ...s, pressedSeconds: 0 }, s.nextRef); expect(p.last()).toBe('sent'); expect(p.r.ref()).toBe(s.nextRef);
  });
  it('he pressed while the last try was on its way, and that one finds the first closed: never "sent" for the new press; it goes at once, and what becomes of it is what he reads', async () => {
    const p = phone(); let land = (_: Response) => {}; void p.r.start(); await vi.advanceTimersByTimeAsync(1000); p.answer = () => new Promise<Response>((ok) => { land = ok; }); await vi.advanceTimersByTimeAsync(6000); expect(p.sent).toHaveLength(2); void p.r.start(); await vi.advanceTimersByTimeAsync(10); p.answer = null; land(yes({ closed: true })); await vi.advanceTimersByTimeAsync(400_000);
    expect(p.sent.at(-1)!.nextRef).toBeDefined(); expect(p.states).not.toContain('sent'); expect(p.last()).toBe('queuedNotSure'); expect(p.r.unanswered()).toBe(true);
  });
  it('the team had closed the first: the page follows the new one', async () => {
    const p = await spent(); p.answer = () => yes({ ref: p.sent.at(-1)!.nextRef }); await p.r.start(); await vi.advanceTimersByTimeAsync(10); expect(p.r.ref()).toBe(p.sent.at(-1)!.nextRef); expect(p.last()).toBe('sent'); await vi.advanceTimersByTimeAsync(10); expect(p.kept).toEqual([]);
  });
  it.each(['too long after', 'another man is here', '"I\'m not him"', 'a log-out in another tab', 'it was answered'])('%s: a new request', async (why) => {
    const p = await spent(); if (why === 'too long after') await vi.advanceTimersByTimeAsync(samePressMinutes * 60_000);
    if (why === 'another man is here') p.here = 'another'; if (why === 'a log-out in another tab') p.r.keptIsGone();
    if (why === 'it was answered') { p.answer = () => yes(); p.r.back(); await vi.advanceTimersByTimeAsync(10); p.answer = null; }
    void p.r.start(why.startsWith('"') ? { notHim: true } : {}); await vi.advanceTimersByTimeAsync(400);
    expect(p.sent.at(-1)!.clientRef).not.toBe(p.sent[0].clientRef); expect(p.sent.at(-1)!.nextRef).toBeUndefined();
  });
  it('minutes, not hours', () => { expect(samePressMinutes * 60).toBeGreaterThan(attemptsAtSeconds.at(-1)!); expect(samePressMinutes).toBeLessThanOrEqual(15); });
});
