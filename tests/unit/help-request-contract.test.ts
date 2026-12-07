import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester, anonRef } from '../../src/lib/help-request.js';
import cfg from '../../config/crisis-retry.v0.json';

/**
 * The help request's contract, pinned so a change to it fails here (the operator's 91% pre-gate mutation score, 6 Dec):
 * what is sent and how, what is kept, the state line he reads, the fixed retry schedule, the "online" nudge, one
 * request at a time, the queue's own settle, the anonymous copy ("do both"), tryNow and whenSettled. It is the help
 * path: every expectation here was true before this test was written; the test only stops it drifting unseen.
 */
const TICKET = '/api/crisis/tickets';
type Call = { url: string; init: RequestInit; body: Record<string, unknown> };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let listeners: Record<string, Set<() => void>>;
beforeEach(() => {
  listeners = {};
  (globalThis as unknown as { window: unknown }).window = {
    addEventListener: (t: string, f: () => void) => { (listeners[t] ??= new Set()).add(f); },
    removeEventListener: (t: string, f: () => void) => { listeners[t]?.delete(f); }
  };
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

function harness(answers: Array<Response | Error | 'hang'>, opts: { kept?: boolean; believes?: boolean } = {}) {
  const calls: Call[] = [];
  const states: string[] = [];
  const enqueued: unknown[] = [];
  const removed: Array<(p: string, b: unknown) => boolean> = [];
  const asked: number[] = [];
  const stopped: number[] = [];
  let i = 0;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init, body: JSON.parse(String(init.body)) });
    const a = answers[Math.min(i++, answers.length - 1)];
    if (a === 'hang') return new Promise<Response>((_, rej) => { (init.signal as AbortSignal).addEventListener('abort', () => rej(new Error('aborted'))); });
    if (a instanceof Error) throw a;
    return a.clone();
  }) as unknown as typeof fetch;
  const r = createHelpRequester({
    enqueue: async (_p: string, b: unknown) => { if (opts.kept === false) throw new Error('no storage'); enqueued.push(b); },
    removeQueued: async (pred: (p: string, b: unknown) => boolean) => { removed.push(pred); },
    setState: (s: string) => { states.push(s); },
    askNow: () => { asked.push(1); },
    onStopped: () => { stopped.push(1); },
    believesSignedIn: () => opts.believes ?? true,
    fetchImpl
  });
  return { r, calls, states, enqueued, removed, asked, stopped };
}

describe('what is sent, and how', () => {
  it('the first attempt: POST, JSON, his consented request with its ref and his tap time; the same ref is kept', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const h = harness([json(200, { ok: true })]);
    await h.r.start();
    expect(h.calls).toHaveLength(1);
    const c = h.calls[0];
    expect(c.url).toBe(TICKET);
    expect(c.init.method).toBe('POST');
    expect((c.init.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect(c.body).toEqual({ source: 'help', hint: 'not_safe', clientRef: c.body.clientRef, consented: true, attemptedSeconds: 0 });
    expect(c.body.clientRef).toMatch(/^[0-9a-f-]{36}$/);
    expect(h.enqueued).toEqual([{ source: 'help', hint: 'not_safe', clientRef: c.body.clientRef, consented: true, tappedAt: 1_000_000 }]);
  });
  it('a Yes asked in the moment travels with the request and the kept copy', async () => {
    const h = harness([json(200, { ok: true })]);
    await h.r.start({ askedNow: true });
    expect(h.calls[0].body.askedNow).toBe(true);
    expect((h.enqueued[0] as { askedNow?: boolean }).askedNow).toBe(true);
  });
  it('attemptedSeconds counts from his tap', async () => {
    vi.useFakeTimers({ now: 0 });
    const h = harness([new Error('offline'), json(200, { ok: true })]);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(6_000);
    expect(h.calls[1].body.attemptedSeconds).toBeGreaterThanOrEqual(4);
    expect(h.calls[1].body.attemptedSeconds).toBeLessThanOrEqual(6);
  });
  it('an attempt is abandoned at its own time limit (the fetch is aborted), then tried again on schedule', async () => {
    vi.useFakeTimers();
    const h = harness(['hang', json(200, { ok: true })]);
    const started = h.r.start();
    await vi.advanceTimersByTimeAsync(cfg.attemptTimeoutMs - 1);
    expect((h.calls[0].init.signal as AbortSignal).aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect((h.calls[0].init.signal as AbortSignal).aborted).toBe(true);
    await started;
    expect(h.states.at(-1)).toBe('queued');
  });
  it('without a fetchImpl it uses the global fetch', async () => {
    const g = vi.fn(async () => json(200, { ok: true }));
    vi.stubGlobal('fetch', g);
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {} });
    await r.start();
    expect(g).toHaveBeenCalledTimes(1);
    expect((g.mock.calls[0] as unknown[])[0]).toBe(TICKET);
    vi.unstubAllGlobals();
  });
});

describe('the state line, and the kept copy', () => {
  it('sent: sending, then sent; the kept copy of THIS ref (and only it) is removed', async () => {
    const h = harness([json(200, { ok: true })]);
    await h.r.start();
    expect(h.states).toEqual(['sending', 'sent']);
    const ref = h.calls[0].body.clientRef;
    expect(h.removed).toHaveLength(1);
    expect(h.removed[0](TICKET, { clientRef: ref })).toBe(true);
    expect(h.removed[0](TICKET, { clientRef: 'other' })).toBe(false);
    expect(h.removed[0]('/api/checkin', { clientRef: ref })).toBe(false);
    expect(h.removed[0](TICKET, undefined)).toBe(false);
  });
  it('kept and not sent yet: "queued"; not kept: "notSaved"', async () => {
    const a = harness([new Error('offline')]);
    await a.r.start(); a.r.cancel();
    expect(a.states.slice(0, 2)).toEqual(['sending', 'queued']);
    const b = harness([new Error('offline')], { kept: false });
    await b.r.start(); b.r.cancel();
    expect(b.states.slice(0, 2)).toEqual(['sending', 'notSaved']);
  });
  it('a definite refusal: "refused", the copy removed, stopped; never asked', async () => {
    const h = harness([json(400, { ok: false })]);
    await h.r.start();
    expect(h.states).toEqual(['sending', 'refused']);
    expect(h.removed).toHaveLength(1);
    expect(h.asked).toEqual([]);
    expect(h.stopped).toEqual([1]);
  });
  it('consent_required on a standing switch: the line clears and he is asked; with a Yes already given it is a refusal', async () => {
    const a = harness([json(403, { ok: false, reason: 'consent_required' })]);
    await a.r.start();
    expect(a.states.at(-1)).toBe('');
    expect(a.asked).toEqual([1]);
    const b = harness([json(403, { ok: false, reason: 'consent_required' })]);
    await b.r.start({ askedNow: true });
    expect(b.states.at(-1)).toBe('refused');
    expect(b.asked).toEqual([]);
  });
  it('409 "not yours" is a refusal, never the question; any other 403 is "try again" (the kept copy stays)', async () => {
    const a = harness([json(409, { ok: false, reason: 'queued_by_someone_else' })]);
    await a.r.start();
    expect(a.asked).toEqual([]);
    expect(a.states.at(-1)).toBe('refused');
    const b = harness([json(403, { ok: false, reason: 'cross_origin' })]);
    await b.r.start();
    expect(b.asked).toEqual([]);
    expect(b.states.at(-1)).toBe('queued');
    expect(b.removed).toEqual([]);
    b.r.cancel();
  });
  it('cancel: the line clears, it is stopped, nothing more is sent', async () => {
    vi.useFakeTimers();
    const h = harness([new Error('offline')]);
    await h.r.start();
    h.r.cancel();
    expect(h.states.at(-1)).toBe('');
    expect(h.stopped).toEqual([1]);
    await vi.advanceTimersByTimeAsync(400_000);
    expect(h.calls).toHaveLength(1);
    expect(listeners.online?.size ?? 0).toBe(0);
  });
});

describe('the schedule, the "online" nudge, one request at a time', () => {
  it('attempts at the configured seconds (no jitter when the random draw is the middle)', async () => {
    vi.useFakeTimers({ now: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const h = harness([new Error('offline')]);
    await h.r.start();
    const at: number[] = [0];
    for (let s = 1; s <= cfg.attemptsAtSeconds.at(-1)! + 1; s++) { const n = h.calls.length; await vi.advanceTimersByTimeAsync(1000); if (h.calls.length > n) at.push(s); }
    expect(at).toEqual(cfg.attemptsAtSeconds);
    h.r.cancel();
  });
  it('jitter stays within its fraction either way', async () => {
    for (const draw of [0, 0.999]) {
      vi.useFakeTimers({ now: 0 });
      vi.spyOn(Math, 'random').mockReturnValue(draw);
      const h = harness([new Error('offline')]);
      await h.r.start();
      const gap = (cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000;
      const lo = gap * (1 - cfg.jitterFraction), hi = gap * (1 + cfg.jitterFraction);
      await vi.advanceTimersByTimeAsync(lo - 50);
      expect(h.calls, `draw ${draw}: not before ${lo} ms`).toHaveLength(draw === 0 ? 1 : 1);
      await vi.advanceTimersByTimeAsync(hi - lo + 100);
      expect(h.calls, `draw ${draw}: by ${hi} ms`).toHaveLength(2);
      h.r.cancel(); vi.restoreAllMocks(); vi.useRealTimers();
    }
  });
  it('"online" tries at once; after it has gone, the listener is removed', async () => {
    const h = harness([new Error('offline'), json(200, { ok: true })]);
    await h.r.start();
    expect(listeners.online.size).toBe(1);
    for (const f of [...listeners.online]) f();
    await new Promise((x) => setTimeout(x, 5));
    expect(h.calls).toHaveLength(2);
    expect(h.states.at(-1)).toBe('sent');
    expect(listeners.online.size).toBe(0);
  });
  it('a second tap while one is going is the same request; after it ends a new one starts with a new ref', async () => {
    const h = harness([new Error('offline'), json(200, { ok: true }), json(200, { ok: true })]);
    await h.r.start();
    await h.r.start();
    expect(h.calls).toHaveLength(1);
    h.r.cancel();
    await h.r.start();
    expect(h.calls).toHaveLength(2);
    expect(h.calls[1].body.clientRef).not.toBe(h.calls[0].body.clientRef);
  });
});

describe('the queue settles it; tryNow; whenSettled; kept()', () => {
  it('settledByQueue for another ref does nothing; for his: sent, or refused and stopped', async () => {
    const a = harness([new Error('offline')]);
    await a.r.start();
    const ref = String(a.calls[0].body.clientRef);
    a.r.settledByQueue('other', true);
    expect(a.states.at(-1)).toBe('queued');
    expect(a.r.active()).toBe(true);
    const w = a.r.whenSettled(1000);
    a.r.settledByQueue(ref, true);
    expect(a.states.at(-1)).toBe('sent');
    expect(await w).toBe('sent');
    expect(a.r.active()).toBe(false);
    const b = harness([new Error('offline')]);
    await b.r.start();
    b.r.settledByQueue(String(b.calls[0].body.clientRef), false);
    expect(b.states.at(-1)).toBe('refused');
    expect(b.stopped).toEqual([1]);
    const none = harness([]);
    none.r.settledByQueue('x', true);
    expect(none.states).toEqual([]);
  });
  it('tryNow: one attempt now while scheduled; after the schedule is spent, one more (the last slot); never after it ended', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const h = harness([new Error('offline')]);
    await h.r.start();
    await h.r.tryNow();
    expect(h.calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(400_000);
    const spent = h.calls.length;
    expect(spent, 'an early try takes the next slot: the schedule is not lengthened').toBe(cfg.attemptsAtSeconds.length);
    await h.r.tryNow();
    expect(h.calls).toHaveLength(spent + 1);
    await vi.advanceTimersByTimeAsync(400_000);
    expect(h.calls, 'tryNow after the schedule schedules nothing more').toHaveLength(spent + 1);
    h.r.cancel();
    await h.r.tryNow();
    expect(h.calls).toHaveLength(spent + 1);
    const none = harness([]);
    await none.r.tryNow();
    expect(none.calls).toEqual([]);
  });
  it('whenSettled: "pending" at its time limit, then a later settle still reaches a new waiter', async () => {
    vi.useFakeTimers();
    const h = harness([new Error('offline')]);
    await h.r.start();
    const first = h.r.whenSettled(100);
    await vi.advanceTimersByTimeAsync(101);
    expect(await first).toBe('pending');
    const second = h.r.whenSettled(10_000);
    h.r.settledByQueue(String(h.calls[0].body.clientRef), true);
    expect(await second).toBe('sent');
  });
  it('kept(): false with no request; true when kept; false when the phone could not keep it', async () => {
    const none = harness([]);
    expect(none.r.kept()).toBe(false);
    const a = harness([new Error('offline')]);
    await a.r.start();
    expect(a.r.kept()).toBe(true);
    a.r.cancel();
    const b = harness([new Error('offline')], { kept: false });
    await b.r.start();
    expect(b.r.kept()).toBe(false);
    b.r.cancel();
  });
});

describe('the anonymous copy ("do both"), and sendAnonymousNow', () => {
  const anonOf = (h: ReturnType<typeof harness>) => h.calls.filter((c) => c.body.consented !== true);
  it('the anonymous body: no consent flag, the derived ref, POST JSON to the ticket route', async () => {
    const h = harness([json(503, { ok: false, reason: 'unavailable' }), json(200, { ok: true })]);
    await h.r.start();
    await new Promise((x) => setTimeout(x, 5));
    const a = anonOf(h);
    expect(a).toHaveLength(1);
    expect(a[0].url).toBe(TICKET);
    expect(a[0].init.method).toBe('POST');
    expect((a[0].init.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect(a[0].body).toEqual({ source: 'help', hint: 'not_safe', clientRef: anonRef(String(h.calls[0].body.clientRef)), attemptedSeconds: a[0].body.attemptedSeconds });
    h.r.cancel();
  });
  it.each([
    ['503 with another reason', json(503, { ok: false, reason: 'busy' }), true],
    ['500 unavailable', json(500, { ok: false, reason: 'unavailable' }), true],
    ['401 with another reason', json(401, { ok: false, reason: 'expired' }), true],
    ['401 signed_out, the page knows he is signed out', json(401, { ok: false, reason: 'signed_out' }), false]
  ])('no anonymous copy: %s', async (_n, answer, believes) => {
    const h = harness([answer as Response], { believes: believes as boolean });
    await h.r.start();
    await new Promise((x) => setTimeout(x, 5));
    expect(anonOf(h)).toEqual([]);
    h.r.cancel();
  });
  it('401 signed_out while the page believes he is signed in: one anonymous copy, once however often it repeats', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const h = harness([json(401, { ok: false, reason: 'signed_out' })]);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(anonOf(h)).toHaveLength(1);
    h.r.cancel();
  });
  it('sendAnonymousNow: false with no request or after it was sent; true and one anonymous send while unsent; false if that send fails', async () => {
    const none = harness([]);
    expect(await none.r.sendAnonymousNow()).toBe(false);
    const sent = harness([json(200, { ok: true })]);
    await sent.r.start();
    expect(await sent.r.sendAnonymousNow()).toBe(false);
    const unsent = harness([new Error('offline'), json(200, { ok: true })]);
    await unsent.r.start();
    expect(await unsent.r.sendAnonymousNow()).toBe(true);
    expect(anonOf(unsent)).toHaveLength(1);
    unsent.r.cancel();
    const failing = harness([new Error('offline')]);
    await failing.r.start();
    expect(await failing.r.sendAnonymousNow()).toBe(false);
    failing.r.cancel();
  });
  it('anonRef: only a ref that starts with 8 hex digits; lower-case hex; the rest unchanged', () => {
    expect(anonRef('zzzzzzzz-1111')).toBeUndefined();
    expect(anonRef('')).toBeUndefined();
    expect(anonRef('ffffffff-aaaa-4bbb-8ccc-dddddddddddd')).toBe('00000000-aaaa-4bbb-8ccc-dddddddddddd');
    expect(anonRef('00000001-aaaa')).toBe('fffffffe-aaaa');
    expect(anonRef('A0000000-x')).toBe('5fffffff-x');
  });

describe('timing and late answers (mutation-found gaps)', () => {
  it('a cancelled request whose answer arrives later changes nothing', async () => {
    let answer: (r: Response) => void = () => {};
    const states: string[] = [];
    const removed: number[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => { removed.push(1); }, setState: (x: string) => { states.push(x); }, fetchImpl: (() => new Promise<Response>((res) => { answer = res; })) as unknown as typeof fetch });
    const started = r.start();
    await new Promise((x) => setTimeout(x, 5));
    r.cancel();
    answer(json(200, { ok: true }));
    await started;
    expect(states).toEqual(['sending', '']);
    expect(removed).toEqual([]);
  });
  it('cancel with no request does nothing and does not throw', () => {
    const h = harness([]);
    expect(() => h.r.cancel()).not.toThrow();
    expect(h.states).toEqual(['']);
  });
  it('once the queue has settled it, no further in-app attempt goes', async () => {
    vi.useFakeTimers();
    const h = harness([new Error('offline')]);
    await h.r.start();
    h.r.settledByQueue(String(h.calls[0].body.clientRef), true);
    await vi.advanceTimersByTimeAsync(400_000);
    expect(h.calls).toHaveLength(1);
  });
  it('after the schedule is spent, "online" sends nothing more from the app (the kept copy goes through the queue)', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const h = harness([new Error('offline')]);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(400_000);
    const n = h.calls.length;
    expect(listeners.online?.size ?? 0).toBe(0);
    await vi.advanceTimersByTimeAsync(400_000);
    expect(h.calls).toHaveLength(n);
  });
  it('an "online" nudge takes the place of the next timed attempt: never two', async () => {
    vi.useFakeTimers({ now: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const h = harness([new Error('offline')]);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(1000);
    for (const f of [...listeners.online]) f();
    await vi.advanceTimersByTimeAsync(10);
    expect(h.calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(4_500); // past the old 5 s slot
    expect(h.calls, 'the old timer was cleared').toHaveLength(2);
    h.r.cancel();
  });
  it('jitter goes the right way: a low draw is early, a high draw is late', async () => {
    const gap = (cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000;
    vi.useFakeTimers({ now: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const lo = harness([new Error('offline')]);
    await lo.r.start();
    await vi.advanceTimersByTimeAsync(gap - 100);
    expect(lo.calls, 'low draw: before the base gap').toHaveLength(2);
    lo.r.cancel(); vi.restoreAllMocks(); vi.useRealTimers();
    vi.useFakeTimers({ now: 0 });
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const hi = harness([new Error('offline')]);
    await hi.r.start();
    await vi.advanceTimersByTimeAsync(gap + 100);
    expect(hi.calls, 'high draw: not yet at the base gap').toHaveLength(1);
    hi.r.cancel();
  });
  it('the anonymous copy carries the seconds since his tap', async () => {
    vi.useFakeTimers({ now: 0 });
    const h = harness([new Error('offline'), json(503, { ok: false, reason: 'unavailable' }), json(200, { ok: true })]);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(5_010);
    await vi.advanceTimersByTimeAsync(10);
    const anon = h.calls.filter((c) => c.body.consented !== true);
    expect(anon).toHaveLength(1);
    expect(anon[0].body.attemptedSeconds).toBe(5);
    h.r.cancel();
  });
  it('onStopped is for an unsent end only: never when it was sent', async () => {
    const h = harness([json(200, { ok: true })]);
    await h.r.start();
    expect(h.stopped).toEqual([]);
  });
  it('consent_required on a 400 is a refusal, not the question', async () => {
    const h = harness([json(400, { ok: false, reason: 'consent_required' })]);
    await h.r.start();
    expect(h.asked).toEqual([]);
    expect(h.states.at(-1)).toBe('refused');
  });
  it('anonRef: the 8 hex digits must be at the start', () => {
    expect(anonRef('x0123abcd-1111')).toBeUndefined();
  });
});
});

// L658 (pre-gate mutation score on the taken-over privacy branch): the edges the third Stryker run showed unpinned
describe('timers, waiters and late answers (L658)', () => {
  it('no timer is left running after a request is answered, or after an anonymous copy went', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const h = harness([json(503, { ok: false, reason: 'unavailable' }), json(200, { ok: true }), json(200, { ok: true })]);
    await h.r.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(h.calls.map((c) => c.body.consented), 'his request, then the anonymous copy').toEqual([true, undefined]);
    expect(h.calls[1].body.attemptedSeconds, 'the anonymous copy carries the time since his tap').toBe(0);
    await h.r.tryNow(); // the identified request goes now
    expect(h.states.at(-1)).toBe('sent');
    expect(vi.getTimerCount(), 'nothing left ticking').toBe(0);
  });
  it('an anonymous copy that never answers is abandoned at its own time limit', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const h = harness([json(503, { ok: false, reason: 'error' }), 'hang']);
    await h.r.start();
    const sent = h.r.sendAnonymousNow();
    await vi.advanceTimersByTimeAsync(cfg.attemptTimeoutMs + 10);
    expect(await sent).toBe(false);
  });
  it('an ordinary answer never sends an anonymous copy', async () => {
    for (const a of [json(200, { ok: true }), json(500, { ok: false, reason: 'error' }), json(401, { ok: false, reason: 'signed_out' })]) {
      vi.useFakeTimers({ now: 1_000_000 });
      const h = harness([a], { believes: false });
      await h.r.start();
      await vi.advanceTimersByTimeAsync(0);
      expect(h.calls.filter((c) => c.body.consented === undefined), String(a.status)).toEqual([]);
      vi.useRealTimers();
    }
  });
  it('a 403 refusal that is not about consent is never the consent question', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const h = harness([json(400, { ok: false, reason: 'consent_required' })]);
    await h.r.start();
    expect(h.asked, 'a 400 is never the question, whatever its reason').toEqual([]);
  });
  it('an answer that arrives after a cancel changes nothing (no "sent", no removal)', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    let release: (r: Response) => void = () => {};
    const calls: unknown[] = [];
    const states: string[] = [];
    const removed: unknown[] = [];
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async (p: unknown) => { removed.push(p); }, setState: (s: string) => { states.push(s); },
      fetchImpl: (async () => { calls.push(1); return new Promise<Response>((res) => { release = res; }); }) as unknown as typeof fetch
    });
    const going = r.start();
    await vi.advanceTimersByTimeAsync(0);
    r.cancel();
    release(json(200, { ok: true }));
    await going;
    expect(states.at(-1), 'the cancel stands').toBe('');
    expect(states).not.toContain('sent');
    expect(removed).toEqual([]);
  });
  it('after a request was answered, a new tap is a NEW request', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const h = harness([json(200, { ok: true })]);
    await h.r.start();
    await h.r.start();
    expect(h.calls).toHaveLength(2);
    expect(h.calls[0].body.clientRef).not.toBe(h.calls[1].body.clientRef);
  });
  it('two waiters: one gives up at its time, the other still hears how it ended; no timer left behind', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    let release: (r: Response) => void = () => {};
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async () => {}, setState: () => {},
      fetchImpl: (async () => new Promise<Response>((res) => { release = res; })) as unknown as typeof fetch
    });
    void r.start();
    await vi.advanceTimersByTimeAsync(0);
    const short = r.whenSettled(1000);
    const long = r.whenSettled(60_000);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await short).toBe('pending');
    release(json(200, { ok: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(await long).toBe('sent');
    expect(vi.getTimerCount(), 'the long waiter\'s timer was cleared when it heard').toBe(0);
  });
});
