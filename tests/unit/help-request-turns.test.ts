import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';
import cfg from '../../config/crisis-retry.v0.json';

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
function make(o: { answer?: () => Response | Promise<Response>; keeps?: boolean; page?: () => string; ask?: (b: object) => void; who?: () => string; words?: () => Promise<string | undefined> } = {}) {
  const states: string[] = [], abouts: unknown[] = [], calls: string[] = [], bodies: Body[] = [], kept: Body[] = [], drops: ((p: string, b: unknown) => boolean)[] = [], at = { answer: o.answer ?? busy, keeps: o.keeps ?? true };
  const r = createHelpRequester({ enqueue: async (_p: string, b: Body) => { if (!at.keeps) throw new Error('full'); kept.push(b); }, removeQueued: async (f: (p: string, b: unknown) => boolean) => { drops.push(f); }, ...(o.page ? { pageHandle: o.page } : {}), ...(o.ask ? { askNow: o.ask } : {}), ...(o.who ? { whoIsHere: o.who } : {}), ...(o.words ? { version: o.words } : {}), later: () => { calls.push('later'); }, notHere: () => { calls.push('notHere'); }, setState: (s: string, about?: string) => { states.push(s); abouts.push(about); }, fetchImpl: (async (_p: string, i: RequestInit) => { bodies.push(JSON.parse(String(i.body))); return at.answer(); }) as typeof fetch });
  return { r, at, states, abouts, calls, bodies, kept, drops, last: () => states.at(-1), spend: () => vi.advanceTimersByTimeAsync(600_000), online: () => { for (const f of [...(heard.online ?? [])]) f(); return vi.advanceTimersByTimeAsync(0); }, listens: () => heard.online?.size ?? 0 };
}

describe('asked about a request from before', () => {
  it('his answer goes with it, and nothing he did not say', async () => {
    const a = make({ answer: took }), at = Date.now() - 60_000;
    await a.r.again({ clientRef: 'r1', tappedAt: at }, true); await a.r.again({ clientRef: 'r1', tappedAt: at, askedNow: true, yesAt: Date.now() - 5000 }, true); await a.r.again({ clientRef: 'r1', tappedAt: at, notHim: true }, true);
    expect(a.bodies.map((b) => [b.clientRef, b.askedNow, b.yesSeconds, b.notHim, b.attemptedSeconds])).toEqual([['r1', undefined, undefined, undefined, 60], ['r1', true, 5, undefined, 60], ['r1', undefined, undefined, true, 60]]);
    const on = make({ answer: took }); await on.r.again({ clientRef: 'r2', tappedAt: at, yesAt: Date.now() - 5000 }, true); expect([on.bodies[0].askedNow, on.bodies[0].yesSeconds], 'his switch is on: no one-time yes, but when he said it').toEqual([undefined, 5]);
    const not = make({ answer: took }); await not.r.again({ clientRef: 'r3', tappedAt: at, notHim: true, yesAt: Date.now() }, true); expect(not.bodies[0]).not.toHaveProperty('yesSeconds');
  });
  it('MCSA wants his yes for the kept copy: this page tries no more and says nothing of it; not for another request, nor one that is on its way without a name', async () => {
    const a = make(); expect(a.r.noYes(undefined)).toBe('other'); await a.r.start(); const ref = a.r.ref(); expect(a.r.noYes('another')).toBe('other'); expect(a.last()).toBe('queuedOurs');
    expect([a.r.noYes(ref), a.last(), a.r.unanswered(), a.r.open()]).toEqual(['mine', '', false, false]); const n = a.bodies.length; await a.spend(); await a.online(); expect(a.bodies).toHaveLength(n);
    const b = make(); await b.r.start(); await b.r.notHim(); const m = b.states.length; expect([b.r.noYes(b.r.ref()), b.states.length, b.r.unanswered()]).toEqual(['going', m, true]);
    const c = make({ answer: took }); await c.r.start({ notHim: true }); expect(c.r.noYes(c.r.ref()), 'answered').toBe('mine');
  });
  it('the copy that was refused had been read before his yes was written into it: his yes is on its way, or has arrived; he is not asked again', async () => {
    const say = { clientRef: 'r1', tappedAt: Date.now(), askedNow: true, yesAt: Date.now() };
    const on = make(); await on.r.again(say, true); const n = on.states.length; expect([on.r.noYes('r1', { clientRef: 'r1' }), on.r.unanswered(), on.states.length]).toEqual(['going', true, n]);
    const there = make({ answer: took }); await there.r.again(say, true); expect([there.r.noYes('r1', {}), there.last()]).toEqual(['going', 'sent']);
    expect([on.r.noYes('r1', { askedNow: true }), on.last()], 'refused with his yes in it').toEqual(['mine', '']);
  });
  const old = () => ({ clientRef: 'old', tappedAt: Date.now() - 86_400_000, askedNow: true, yesAt: Date.now(), fromBefore: true });
  it('one from an earlier visit: he is told what it was and how old, whichever way it went; not of one he made here', async () => {
    const said = () => Response.json({ ok: true, notice: 'how old' });
    const a = make({ answer: said }); await a.r.again(old(), true); expect([a.bodies[0].fromBefore, a.last(), a.abouts.at(-1)]).toEqual([true, 'sent', 'how old']);
    const q = make(); await q.r.again(old(), true); q.r.settledByQueue('old', true, undefined, {}, 'how old'); expect([q.last(), q.abouts.at(-1)]).toEqual(['sent', 'how old']);
    const no = make(); await no.r.again(old(), true); no.r.settledByQueue('old', false, undefined, {}, 'how old'); expect([no.last(), no.abouts.at(-1)]).toEqual(['notTaken', undefined]);
    const own = make({ answer: said }); await own.r.start(); expect([own.bodies[0].fromBefore, own.abouts.at(-1)]).toEqual([undefined, undefined]);
    const mine = make(); await mine.r.start(); mine.r.settledByQueue(mine.r.ref(), true, undefined, {}, 'how old'); expect(mine.abouts.at(-1)).toBeUndefined();
  });
  it.each([['nobody is signed in', 401, 'signed_out'], ['another man is', 409, 'queued_by_someone_else']])('%s: one from an earlier visit is not sent from here, and its copy stays', async (_w, status, reason) => {
    const a = make({ answer: () => Response.json({ ok: false, reason }, { status }) }); await a.r.again(old(), true);
    expect([a.last(), a.calls, a.drops.length, a.r.unanswered(), a.listens()]).toEqual(['signedOut', ['notHere'], 0, false, 0]); await a.spend(); await a.online(); expect(a.bodies).toHaveLength(1);
    const lost = make({ answer: () => Response.json({ ok: false, reason }, { status }) }); await lost.r.again(old(), false); expect([lost.last(), lost.calls], 'nothing is kept, so nothing is said to be').toEqual(['signedOut', []]);
  });
  it('another man is named on this phone since: one from an earlier visit is not even tried; one made here goes without a name', async () => {
    let here = 'a'; const a = make({ page: () => '', who: () => here }); await a.r.again(old(), true); here = 'b'; await a.online(); expect([a.bodies.length, a.last(), a.r.unanswered()]).toEqual([1, 'signedOut', false]); await a.spend(); expect(a.bodies).toHaveLength(1);
    here = 'a'; const o = make({ page: () => '', who: () => here }); await o.r.start(); here = 'b'; await o.online(); expect(o.bodies.at(-1)).toMatchObject({ notHim: true });
  });
  it('he presses again while an older one is still being tried: that is a new request, and the older one goes by the queue once this is answered or spent', async () => {
    for (const opts of [{ askedNow: true }, { notHim: true }]) {
      const a = make(); await a.r.again(old(), true); expect([a.r.open(), a.r.unanswered()]).toEqual([false, true]);
      await a.r.start(opts); expect([a.bodies.at(-1)!.clientRef === 'old', a.bodies.at(-1)!.fromBefore, a.r.open(), a.calls]).toEqual([false, undefined, true, []]);
      a.at.answer = took; await a.spend(); expect([a.last(), a.calls]).toEqual(['sent', ['later']]); expect(a.kept.filter((b) => b.clientRef === 'old')).toEqual([]);
    }
    const spent = make(); await spent.r.again(old(), true); await spent.r.start(); await spent.spend(); expect(spent.calls).toEqual(['later']);
    const done = make({ answer: took }); await done.r.again(old(), true); await done.r.start(); expect(done.calls, 'the older one was answered').toEqual([]);
    const own = make({ answer: took }); await own.r.start(); await own.r.start(); expect(own.calls).toEqual([]);
    const off = make(); await off.r.again(old(), true); await off.r.start(); off.r.cancel(); expect(off.calls, 'logged out').toEqual([]);
  });
  it('the older one had lost its copy: it is kept again, with all it says, before this page lets go of it', async () => {
    const a = make(), o = { ...old(), wordingVersion: 'v1' }; await a.r.again(o, false); await a.r.start();
    expect(a.kept[0]).toEqual({ source: 'help', hint: 'not_safe', clientRef: 'old', consented: true, askedNow: true, wordingVersion: 'v1', fromBefore: true, tappedAt: o.tappedAt, yesAt: o.yesAt });
    const full = make({ keeps: false }); await full.r.again(old(), false); await full.r.start(); expect(full.last()).toBe('notTaken');
  });
  it('the words he said yes to go with the request and with its copy; none is no reason to wait or not to send', async () => {
    const a = make({ answer: took, words: async () => 'v1' }); await a.r.start({ askedNow: true }); expect([a.bodies[0].wordingVersion, a.kept[0].wordingVersion]).toEqual(['v1', 'v1']);
    const plain = make({ answer: took, words: async () => 'v1' }); await plain.r.start(); expect(plain.bodies[0]).not.toHaveProperty('wordingVersion');
    for (const words of [() => Promise.reject(new Error('x')), () => new Promise<undefined>(() => {})]) { const b = make({ answer: took, words }); void b.r.start({ askedNow: true }); await vi.advanceTimersByTimeAsync(200); expect([b.last(), 'wordingVersion' in b.bodies[0]]).toEqual(['sent', false]); }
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

describe('one try', () => {
  const slow = () => { let end = (_: Response) => {}; const a = make({ answer: () => new Promise<Response>((ok) => { end = ok; }) }); return { a, end: (x: Response) => end(x) }; };
  it('an answer that comes after he cancelled, or after the queue had it, changes nothing', async () => {
    const one = slow(), go = one.a.r.start(); await vi.advanceTimersByTimeAsync(0); one.a.r.cancel(); const n = one.a.states.length;
    one.end(took()); await go; expect([one.a.states.length, one.a.drops.length]).toEqual([n, 0]);
    const two = slow(), went = two.a.r.start(); await vi.advanceTimersByTimeAsync(0); two.a.r.settledByQueue(two.a.r.ref(), true, 'sentNoName'); const m = two.a.states.length;
    two.end(busy()); await went; expect([two.a.states.length, two.a.last()]).toEqual([m, 'sentNoName']); expect(vi.getTimerCount(), 'and no new try is planned').toBe(0);
  });
  it('taken: the copy on the phone goes, and only that one', async () => {
    const a = make({ answer: took }); await a.r.start(); const ref = a.r.ref(), [drop] = a.drops;
    expect([drop('/api/crisis/tickets', { clientRef: ref }), drop('/api/crisis/tickets', { clientRef: 'another' }), drop('/api/checkin', { clientRef: ref }), drop('/api/crisis/tickets', null)]).toEqual([true, false, false, false]);
  });
  it('his consent is asked for on that one refusal only; a page that can not ask falls over nothing', async () => {
    const no = (reason: string, status = 403) => () => Response.json({ ok: false, reason }, { status }), ask = vi.fn();
    const a = make({ answer: no('consent_required'), ask }); await a.r.start(); expect([a.last(), ask.mock.calls]).toEqual(["", [[{ clientRef: a.r.ref(), tappedAt: Date.now(), kept: true, fromBefore: false }]]]);
    const b = make({ answer: no('consent_required', 400), ask }); await b.r.start(); expect([b.last(), ask.mock.calls.length]).toEqual(['notTaken', 1]);
    const c = make({ answer: no('consent_required') }); await c.r.start(); expect(c.last()).toBe('');
  });
  it('the name on the page is the one that stood there when he pressed', async () => {
    let page = 'first'; const a = make({ page: () => page, answer: busy }); await a.r.start(); page = 'second'; await a.spend();
    expect(a.bodies.length).toBe(cfg.attemptsAtSeconds.length); expect([...new Set(a.bodies.map((b) => b.pageHandle))]).toEqual(['first']);
  });
  it('the next try is spread around its time, never all phones at once', async () => {
    const base = (cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000;
    for (const [roll, wait] of [[0, base * (1 - cfg.jitterFraction)], [0.5, base], [1, base * (1 + cfg.jitterFraction)]]) {
      const dice = vi.spyOn(Math, 'random').mockReturnValue(roll);
      try { const a = make(); await a.r.start(); await vi.advanceTimersByTimeAsync(wait - 1); expect(a.bodies, `roll ${roll}`).toHaveLength(1); await vi.advanceTimersByTimeAsync(1); expect(a.bodies, `roll ${roll}`).toHaveLength(2); a.r.cancel(); } finally { dice.mockRestore(); }
    }
  });
  it('"it is not me" is on the kept copy too; a later request takes the place of an earlier one', async () => {
    const a = make(); await a.r.start({ notHim: true }); expect(a.kept.map((b) => b.notHim)).toEqual([true]); a.r.cancel();
    const b = make({ keeps: false }); await b.r.start(); const old = b.r.ref(); await b.r.again({ clientRef: 'r2', tappedAt: Date.now() }, false); expect(b.listens()).toBe(1);
    await b.spend(); expect(b.bodies.filter((x) => x.clientRef === old)).toHaveLength(1);
  });
});
