import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';

/** The turns a request can take after he pressed: kept, kept no longer, answered by way of the phone's queue, signed out, cancelled. */
let heard: Record<string, Set<() => void>>;
beforeEach(() => {
  vi.useFakeTimers(); heard = {};
  vi.stubGlobal('window', { addEventListener: (n: string, f: () => void) => (heard[n] ??= new Set()).add(f), removeEventListener: (n: string, f: () => void) => heard[n]?.delete(f) });
  vi.stubGlobal('navigator', { onLine: true });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
type Body = Record<string, unknown>;
const busy = () => Response.json({ ok: false, reason: 'store_unavailable' }, { status: 503 }), took = () => Response.json({ ok: true, line: 'sent' });
function make(o: { answer?: () => Response | Promise<Response>; keeps?: boolean } = {}) {
  const states: string[] = [], bodies: Body[] = [], at = { answer: o.answer ?? busy, keeps: o.keeps ?? true };
  const r = createHelpRequester({ enqueue: async () => { if (!at.keeps) throw new Error('full'); }, removeQueued: async () => {}, setState: (s: string) => { states.push(s); }, fetchImpl: (async (_p: string, i: RequestInit) => { bodies.push(JSON.parse(String(i.body))); return at.answer(); }) as typeof fetch });
  return { r, at, states, bodies, last: () => states.at(-1), spend: () => vi.advanceTimersByTimeAsync(600_000), online: () => { for (const f of [...(heard.online ?? [])]) f(); return vi.advanceTimersByTimeAsync(0); }, listens: () => heard.online?.size ?? 0 };
}

describe('asked about a request from before', () => {
  it('his answer goes with it, and nothing he did not say', async () => {
    const a = make({ answer: took }), at = Date.now() - 60_000;
    await a.r.again({ clientRef: 'r1', tappedAt: at }, true); await a.r.again({ clientRef: 'r1', tappedAt: at, askedNow: true, yesAt: Date.now() - 5000 }, true); await a.r.again({ clientRef: 'r1', tappedAt: at, notHim: true }, true);
    expect(a.bodies.map((b) => [b.clientRef, b.askedNow, b.yesSeconds, b.notHim, b.attemptedSeconds])).toEqual([['r1', undefined, undefined, undefined, 60], ['r1', true, 5, undefined, 60], ['r1', undefined, undefined, true, 60]]);
  });
  it('a try from the queue got no answer: this page stops saying "not sent"; not for another request, nor once it was answered', async () => {
    const a = make(); await a.r.start(); const ref = a.r.ref(); expect(a.last()).toBe('queuedOurs');
    a.r.maybeArrived('another'); expect(a.last()).toBe('queuedOurs'); a.r.maybeArrived(ref); expect(a.last()).toBe('queuedNotSure');
    a.r.settledByQueue(ref, true); const n = a.states.length; a.r.maybeArrived(ref); expect(a.states).toHaveLength(n);
    const none = make(); none.r.maybeArrived(undefined); expect(none.states).toEqual([]);
  });
  it('while a try of its own is on the way, that one says how it went', async () => {
    let end = (_: Response) => {}; const a = make({ answer: () => new Promise<Response>((ok) => { end = ok; }) }), go = a.r.start(); await vi.advanceTimersByTimeAsync(0);
    a.r.maybeArrived(a.r.ref()); expect(a.last()).toBe('sending'); end(busy()); await go; expect(a.last()).toBe('queuedNotSure');
  });
});

describe('the phone\'s own queue has the answer', () => {
  it('sent, or refused for good: said once, and this page tries no more', async () => {
    for (const [sent, line, says] of [[true, 'sentNoName', 'sentNoName'], [true, undefined, 'sent'], [false, undefined, 'notTaken']] as const) {
      const a = make(); await a.r.start(); expect(a.r.settledByQueue('another', sent, line)).toBe(false); expect(a.r.settledByQueue(a.r.ref(), sent, line)).toBe(true); expect(a.last()).toBe(says);
      const n = a.bodies.length; await a.spend(); await a.online(); expect([a.bodies.length, a.listens(), a.r.unanswered()]).toEqual([n, 0, false]); expect(a.r.cancel()).toBe(sent ? 'sentOnly' : 'signedOut');
    }
  });
});

describe('nobody, or somebody else, is signed in now', () => {
  it.each(['sessionOver', 'notHisSession'] as const)('%s: its tries spent, it is tried once more; still trying, answered or another request: left alone', async (how) => {
    const a = make(); expect(a.r[how]('x')).toBe(false); await a.r.start(); const ref = a.r.ref(); expect(a.r[how]('another')).toBe(false);
    let n = a.bodies.length; expect(a.r[how](ref)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(a.bodies, 'it is still trying by itself').toHaveLength(n);
    await a.spend(); n = a.bodies.length; expect(a.r.open()).toBe(false); a.at.answer = took; expect(a.r[how](ref)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toHaveLength(n + 1); expect(a.last()).toBe('sent');
    expect(a.r[how](ref)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toHaveLength(n + 1);
  });
  it('the copy that went with somebody else\'s sign-in is no longer called saved', async () => {
    const a = make(); await a.r.start(); expect(a.last()).toBe('queuedOurs'); a.r.notHisSession(a.r.ref()); expect(String(a.last())).not.toMatch(/^queued/);
  });
});

describe('signal, and a log-out in another tab', () => {
  it('goNow: at once, one try, and nothing where one is already on its way or there is none', async () => {
    const none = make(); await none.r.goNow(); expect(none.states).toEqual([]);
    const a = make(); await a.r.start(); await a.spend(); const n = a.bodies.length; a.at.answer = took; const p = a.r.goNow(); expect(a.last()).toBe('sending'); void a.r.goNow(); await p; expect(a.bodies).toHaveLength(n + 1); expect(a.last()).toBe('sent');
  });
  it('the kept copy is gone: said so, and this page tries again when signal is back, its own tries spent or not', async () => {
    const a = make(); await a.r.start(); await a.spend(); expect([a.listens(), a.r.taken()]).toEqual([0, false]);
    a.r.keptIsGone(); expect(String(a.last())).not.toMatch(/^queued/); expect([a.listens(), a.r.taken()]).toEqual([1, true]);
    const n = a.bodies.length; a.at.answer = took; await a.online(); expect(a.bodies).toHaveLength(n + 1); expect(a.last()).toBe('sent');
    const s = a.states.length; a.r.keptIsGone(); expect(a.states, 'answered: nothing more to say').toHaveLength(s);
    const b = make({ keeps: false }); await b.r.start(); const t = b.states.length; b.r.keptIsGone(); expect([b.states.length, b.r.taken()], 'nothing was kept').toEqual([t, false]); make().r.keptIsGone();
  });
  it('cancelled: no line, no timer, no listener, nothing more sent', async () => {
    const a = make(); await a.r.start(); const n = a.bodies.length; expect(a.r.cancel()).toBe('signedOut'); expect(a.last()).toBe(''); expect([a.listens(), vi.getTimerCount(), a.r.ref()]).toEqual([0, 0, undefined]); await a.spend(); expect(a.bodies).toHaveLength(n);
  });
});
