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
function make(o: { answer?: () => Response | Promise<Response>; keeps?: boolean; page?: () => string; ask?: (b: object) => void; who?: () => string; words?: () => Promise<string | undefined>; noAfter?: (at: unknown) => boolean; slow?: () => Promise<void> } = {}) {
  const states: string[] = [], bodies: Body[] = [], kept: Body[] = [], marked: Body[] = [], drops: ((p: string, b: unknown) => boolean)[] = [], at = { answer: o.answer ?? busy, keeps: o.keeps ?? true };
  const r = createHelpRequester({ enqueue: async (_p: string, b: Body) => { if (!at.keeps) throw new Error('full'); kept.push(b); await o.slow?.(); }, removeQueued: async (f: (p: string, b: unknown) => boolean) => { drops.push(f); }, mark: async (ref: unknown, b: Body) => { marked.push({ ref, ...b }); }, ...(o.page ? { pageHandle: o.page } : {}), ...(o.ask ? { askNow: o.ask } : {}), ...(o.who ? { whoIsHere: o.who } : {}), ...(o.words ? { version: o.words } : {}), ...(o.noAfter ? { noAfter: o.noAfter } : {}), setState: (s: string) => { states.push(s); }, fetchImpl: (async (_p: string, i: RequestInit) => { bodies.push(JSON.parse(String(i.body))); return at.answer(); }) as typeof fetch });
  return { r, at, states, bodies, kept, marked, drops, last: () => states.at(-1), spend: () => vi.advanceTimersByTimeAsync(600_000), online: () => { for (const f of [...(heard.online ?? [])]) f(); return vi.advanceTimersByTimeAsync(0); }, listens: () => heard.online?.size ?? 0 };
}

describe('asked about a request from before', () => {
  it('his answer goes with it, and nothing he did not say', async () => {
    const a = make({ answer: took }), at = Date.now() - 60_000;
    await a.r.again({ clientRef: 'r1', tappedAt: at }, async () => ({ kept: true })); await a.r.again({ clientRef: 'r1', tappedAt: at, askedNow: true, yesAt: Date.now() - 5000 }, async () => ({ kept: true })); await a.r.again({ clientRef: 'r1', tappedAt: at, notHim: true }, async () => ({ kept: true }));
    expect(a.bodies.map((b) => [b.clientRef, b.askedNow, b.yesSeconds, b.notHim, b.attemptedSeconds])).toEqual([['r1', undefined, undefined, undefined, 60], ['r1', true, 5, undefined, 60], ['r1', undefined, undefined, true, 60]]);
    const on = make({ answer: took }); await on.r.again({ clientRef: 'r2', tappedAt: at, yesAt: Date.now() - 5000 }, async () => ({ kept: true })); expect([on.bodies[0].askedNow, on.bodies[0].yesSeconds], 'his switch is on: no one-time yes, but when he said it').toEqual([undefined, 5]);
    const not = make({ answer: took }); await not.r.again({ clientRef: 'r3', tappedAt: at, notHim: true, yesAt: Date.now() }, async () => ({ kept: true })); expect(not.bodies[0]).not.toHaveProperty('yesSeconds');
  });
  it('MCSA wants his yes for the kept copy: this page tries no more and says nothing of it; not for another request, nor one that is on its way without a name', async () => {
    const a = make(); expect(a.r.noYes(undefined)).toBe('other'); await a.r.start(); const ref = a.r.ref(); expect(a.r.noYes('another')).toBe('other'); expect(a.last()).toBe('queuedOurs');
    expect([a.r.noYes(ref), a.last(), a.r.unanswered(), a.r.open()]).toEqual(['mine', '', false, false]); const n = a.bodies.length; await a.spend(); await a.online(); expect(a.bodies).toHaveLength(n);
    const b = make(); await b.r.start(); await b.r.notHim(); const m = b.states.length; expect([b.r.noYes(b.r.ref()), b.states.length, b.r.unanswered()]).toEqual(['going', m, true]);
    const c = make({ answer: took }); await c.r.start({ notHim: true }); expect(c.r.noYes(c.r.ref()), 'answered').toBe('mine');
  });
  it('the copy that was refused had been read before his yes was written into it: his yes is on its way, or has arrived; he is not asked again', async () => {
    const say = { clientRef: 'r1', tappedAt: Date.now(), askedNow: true, yesAt: Date.now() };
    const on = make(); await on.r.again(say, async () => ({ kept: true })); const n = on.states.length; expect([on.r.noYes('r1', { clientRef: 'r1' }), on.r.unanswered(), on.states.length]).toEqual(['going', true, n]);
    const there = make({ answer: took }); await there.r.again(say, async () => ({ kept: true })); expect([there.r.noYes('r1', {}), there.last()]).toEqual(['going', 'sent']);
    expect([on.r.noYes('r1', { askedNow: true }), on.last()], 'refused with his yes in it').toEqual(['mine', '']);
  });
  it('while his answer is being written on the phone it counts as sending: a press now is this same request, and a log-out stops it', async () => {
    const a = make({ answer: took }); let ready!: (v: { kept: boolean; wordingVersion?: string }) => void; const at = Date.now();
    void a.r.again({ clientRef: 'r1', tappedAt: at, askedNow: true, yesAt: at }, () => new Promise((ok) => { ready = ok; }));
    expect([a.last(), a.r.open(), a.r.unanswered(), a.bodies.length]).toEqual(['sending', true, true, 0]); await a.r.start(); expect(a.bodies).toHaveLength(0);
    ready({ kept: true, wordingVersion: 'v1' }); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toMatchObject([{ clientRef: 'r1', askedNow: true, wordingVersion: 'v1' }]); expect(a.last()).toBe('sent');
    const off = make(); void off.r.again({ clientRef: 'r2', tappedAt: at }, () => new Promise((ok) => { ready = ok; })); off.r.cancel(); ready({ kept: true }); await off.spend(); expect(off.bodies).toHaveLength(0);
    const out = make(); void out.r.again({ clientRef: 'r3', tappedAt: at }, () => new Promise((ok) => { ready = ok; })); out.r.keptIsGone(); ready({ kept: true }); await vi.advanceTimersByTimeAsync(0); expect(String(out.last()), 'another tab cleared the phone meanwhile: never "saved"').not.toMatch(/^queued/);
  });
  it('"it is not me" while the first copy is still being written, and it ends meanwhile (logged out in another tab, or stopped): no second copy is written on this phone', async () => {
    for (const ends of ['keptIsGone', 'cancel', ''] as const) {
      let written!: () => void; const a = make({ slow: () => new Promise((ok) => { written = ok; }) });
      void a.r.start(); await vi.advanceTimersByTimeAsync(1500); void a.r.notHim(); await vi.advanceTimersByTimeAsync(0); if (ends) a.r[ends](); written(); await vi.advanceTimersByTimeAsync(0);
      expect(a.kept.map((b) => b.notHim), ends || 'nothing ended it: the marked copy is kept').toEqual(ends ? [undefined] : [undefined, true]);
    }
  });
  it('"it is not me", said while a try is on its way: nothing goes beside it, and when it lands the same request goes again without the name; said twice it is once', async () => {
    let land!: (r: Response) => void; const a = make({ answer: () => new Promise((ok) => { land = ok; }) }); void a.r.start(); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toHaveLength(1);
    const n = a.states.length; await a.r.notHim(); expect([a.bodies.length, a.states.length, a.listens()], 'one on its way').toEqual([1, n, 1]); await a.r.notHim(); expect(a.kept).toHaveLength(2);
    a.at.answer = took; land(took()); await vi.advanceTimersByTimeAsync(0); expect(a.bodies.map((b) => [b.clientRef === a.r.ref(), b.notHim])).toEqual([[true, undefined], [true, true]]);
    const none = make(); await none.r.notHim(); expect([none.states, none.bodies]).toEqual([[], []]);
    const b = make(); await b.r.start(); const m = b.states.length; await b.r.notHim(); expect(b.states[m], 'said at once').toBe('sending');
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

describe('the copy on the phone, and what this page knows of it (twelfth gate)', () => {
  const say = { clientRef: 'r1', tappedAt: 0, askedNow: true, yesAt: 0 }, settle = () => vi.advanceTimersByTimeAsync(0);
  it('its tries are spent and the copy without his yes is refused: once more from here, with his yes; also without the name', async () => {
    const a = make(); await a.r.again(say, async () => ({ kept: true })); await a.spend(); const n = a.bodies.length; expect(a.r.open()).toBe(false); a.at.answer = took;
    expect(a.r.noYes('r1', { clientRef: 'r1' })).toBe('going'); await settle(); expect(a.bodies).toHaveLength(n + 1); expect(a.bodies.at(-1)).toMatchObject({ clientRef: 'r1', askedNow: true }); expect(a.last()).toBe('sent');
    expect(a.r.noYes('r1', { clientRef: 'r1' }), 'answered: nothing goes again').toBe('going'); await settle(); expect(a.bodies).toHaveLength(n + 1);
    const b = make(); await b.r.start({ notHim: true }); await b.spend(); const m = b.bodies.length; expect(b.r.noYes(b.r.ref(), {})).toBe('going'); await settle(); expect(b.bodies).toHaveLength(m + 1); expect(b.bodies.at(-1)).toMatchObject({ notHim: true });
  });
  it('the phone is slow to say whether his yes is in the copy: "saved" only where it was kept before, and put right when the phone answers', async () => {
    for (const [kept, answer, first, then] of [[false, true, 'notTaken', 'queuedOurs'], [true, true, 'queuedOurs', 'queuedOurs'], [false, 'fails', 'notTaken', 'notTaken']] as const) {
      const a = make(); let land!: (v: boolean) => void, fail!: (e: Error) => void; const later = new Promise<boolean>((ok, no) => { land = ok; fail = no; });
      await a.r.again(say, async () => ({ kept, later })); expect(a.last()).toBe(first); if (answer === 'fails') fail(new Error('x')); else land(answer); await settle(); expect(a.last(), String(answer)).toBe(then);
    }
    const none = make(); await none.r.again(say, async () => ({ kept: true, later: Promise.resolve(false) })); await settle(); expect([none.last(), none.r.keptRef()], 'there is no copy after all').toEqual(['notTaken', undefined]);
    const over = make({ answer: took }); let land!: (v: boolean) => void; await over.r.again(say, async () => ({ kept: false, later: new Promise((ok) => { land = ok; }) })); land(true); await settle(); expect([over.last(), over.r.keptRef()]).toEqual(['sent', undefined]);
  });
  it('the phone was read and has no copy: it goes from here, now and when signal is back; never for another one, one that was not kept, or one that was answered', async () => {
    const a = make(); await a.r.start(); expect(a.r.keptRef()).toBe(a.r.ref()); await a.spend(); expect(a.listens(), 'the queue has it').toBe(0); const n = a.bodies.length;
    a.r.copyGone('another'); await settle(); expect(a.bodies).toHaveLength(n); a.r.copyGone(a.r.ref()); expect(a.last()).toBe('sending'); await settle(); expect([a.bodies.length, a.last(), a.listens(), a.r.keptRef()]).toEqual([n + 1, 'notTaken', 1, undefined]);
    a.r.copyGone(a.r.ref()); await settle(); expect(a.bodies).toHaveLength(n + 1); a.at.answer = took; await a.online(); expect([a.bodies.length, a.last()]).toEqual([n + 2, 'sent']);
    const b = make({ answer: took }); await b.r.start(); expect(b.r.keptRef()).toBe(undefined); b.r.copyGone(b.r.ref()); await settle(); expect(b.bodies).toHaveLength(1);
  });
  it('he said no while the first copy was still being written: it is taken off again, and where that fails the page is told', async () => {
    for (const how of ['goes', 'fails', 'shut'] as const) {
      let written!: () => void; const told: unknown[] = [], states: string[] = []; let drops = 0;
      const r = createHelpRequester({ enqueue: () => new Promise<void>((ok) => { written = ok; }), removeQueued: async () => { drops++; if (how === 'fails') throw new Error('x'); return how === 'shut' ? -1 : 1; }, setState: (s: string) => states.push(s), notDeleted: (ref: unknown) => told.push(ref), fetchImpl: async () => Response.json({ ok: false, reason: 'consent_required' }, { status: 403 }) } as never);
      void r.start(); await vi.advanceTimersByTimeAsync(1500); r.refused(r.ref()); expect(drops).toBe(0); written(); await settle(); expect([drops, told, r.keptRef()], how).toEqual([1, how === 'goes' ? [] : [r.ref()], undefined]);
    }
  });
  it('nobody is signed in and he presses again: the one of moments ago that has no answer is tried now; an old one, an answered one or none: a new request', async () => {
    const a = make(); expect(a.r.tryAgain()).toBe(false); await a.r.start(); await a.spend(); const n = a.bodies.length; expect(a.r.tryAgain(), 'its tries are spent, and it is ten minutes old').toBe(false);
    const b = make(); await b.r.start(); await b.spend(); const m = b.bodies.length; vi.setSystemTime(Number(b.kept[0].tappedAt)); vi.setSystemTime(Date.now() + 60_000 * cfg.samePressMinutes - 1000); expect(b.r.tryAgain()).toBe(true); await settle(); expect(b.bodies.length).toBe(m + 1); expect(b.marked.at(-1), 'and the copy says that he pressed again').toEqual({ ref: b.r.ref(), pressedAt: Date.now(), nextRef: expect.any(String) }); expect(new Set(b.bodies.map((x) => x.clientRef)).size).toBe(1);
    await b.spend(); vi.setSystemTime(Date.now() + 1000); expect(b.r.tryAgain()).toBe(false); vi.setSystemTime(Date.now() - 86_400_000); expect(b.r.tryAgain(), 'the clock was put back').toBe(false);
    const d = make({ keeps: false }), going = d.r.start(); expect([d.r.tryAgain(), d.r.tryAgain()]).toEqual([true, true]); await going; expect(d.bodies, 'pressed before its first try had gone: that one try').toHaveLength(1);
    expect(d.r.open()).toBe(true); d.r.tryAgain(); await settle(); expect(d.bodies, 'pressed between two tries').toHaveLength(2);
    const c = make({ answer: took }); await c.r.start(); expect(c.r.tryAgain()).toBe(false); expect(a.bodies).toHaveLength(n);
  });
  it('every press gets all the tries again: who presses most must not get the fewest', async () => {
    const all = cfg.attemptsAtSeconds.length, a = make({ keeps: false }); await a.r.start(); for (let i = 0; i < 6; i++) { await vi.advanceTimersByTimeAsync(300); expect(a.r.tryAgain()).toBe(true); await settle(); }
    const n = a.bodies.length; expect(n).toBe(7); a.at.answer = took; await vi.advanceTimersByTimeAsync(8000); expect([a.bodies.length, a.last()], 'the next try comes after about 5 seconds').toEqual([n + 1, 'sent']); expect(new Set(a.bodies.map((x) => x.clientRef)).size).toBe(1);
    const b = make({ keeps: false }); await b.r.start(); await b.spend(); expect(b.bodies).toHaveLength(all); vi.setSystemTime(Number(b.kept[0]?.tappedAt ?? Date.now() - 600_000) + 360_000); expect(b.r.tryAgain()).toBe(true); await b.spend(); expect(b.bodies, 'its tries were spent').toHaveLength(2 * all);
    const c = make({ keeps: false }); await c.r.start(); await c.spend(); await c.r.notHim(); await c.spend(); expect(c.bodies, 'the same for "I\'m not him"').toHaveLength(2 * all);
  });
  it('a press on a request of hours ago says when it was, live and in the copy on the phone; it is no yes', async () => {
    for (const nameless of [false, true]) {
      const a = make(); await a.r.start(); expect(a.bodies[0]).not.toHaveProperty('pressedSeconds'); vi.setSystemTime(Date.now() + 6 * 3_600_000); expect(a.r.tryAgain(nameless)).toBe(true); await settle();
      expect(a.bodies.at(-1)).toMatchObject({ attemptedSeconds: 21_600, pressedSeconds: 0 }); expect(a.bodies.at(-1)).not.toHaveProperty('yesSeconds'); expect((nameless ? a.kept : a.marked).at(-1)?.pressedAt).toBe(Date.now());
      vi.setSystemTime(Date.now() - 86_400_000); await a.online(); expect(a.bodies.at(-1), 'the clock was put back').toMatchObject({ pressedSeconds: -1 });
    }
  });
  it('his yes to a request that is still open: written into the copy with the words he saw, and sent with them; also where the last try, without it, is answered "not without your yes"', async () => {
    const a = make({ words: async () => 'v1' }); await a.r.start(); void a.r.start({ askedNow: true }); await settle(); const yes = { askedNow: true, wordingVersion: 'v1' };
    expect(a.bodies.at(-1)).toMatchObject({ ...yes, yesSeconds: 0 }); expect(a.marked).toEqual([{ ref: a.r.ref(), ...yes, yesAt: Date.now(), pressedAt: Date.now(), nextRef: expect.any(String) }]);
    const asked: object[] = [], late = Promise.withResolvers<Response>(), b = make({ ask: (k) => asked.push(k), words: async () => 'v1' }); await b.r.start(); b.at.answer = () => late.promise; b.r.tryAgain(); await settle(); void b.r.start({ askedNow: true }); await settle();
    const n = b.bodies.length; b.at.answer = took; late.resolve(Response.json({ ok: false, reason: 'consent_required' }, { status: 403 })); await settle(); expect([asked, b.last(), b.bodies.length]).toEqual([[], 'sent', n + 1]); expect(b.bodies.at(-1)).toMatchObject(yes);
    const c = make({ answer: () => Response.json({ ok: false, reason: 'consent_required' }, { status: 403 }), ask: (k) => asked.push(k) }); await c.r.start({ askedNow: true }); expect([asked.length, c.bodies.length], 'refused with his yes in it: asked').toEqual([1, 1]);
  });
  it('the copy holds what he said and when, exactly: no yes where he gave none, and nothing left empty', async () => {
    const now = Date.now(), a = make(), b = make(), c = make({ page: () => 'him' }); await a.r.start(); expect(a.kept).toEqual([{ ...a.bodies[0], attemptedSeconds: undefined, tappedAt: now }]); expect(Object.keys(a.kept[0]).filter((k) => ['yesAt', 'answeredAt', 'pressedAt', 'askedNow', 'notHim'].includes(k))).toEqual([]);
    await b.r.start({ askedNow: true }); expect(b.kept[0]).toMatchObject({ askedNow: true, tappedAt: now }); expect(Object.keys(b.kept[0]).filter((k) => ['yesAt', 'answeredAt', 'pressedAt', 'notHim'].includes(k)), 'his press was the yes itself: one time').toEqual([]);
    await c.r.start(); vi.setSystemTime(now + 5000); c.r.tryAgain(); await settle(); expect(c.marked).toEqual([{ ref: c.r.ref(), pressedAt: now + 5000, nextRef: expect.any(String) }]); await c.r.notHim(); expect(c.kept.at(-1)).toMatchObject({ notHim: true, pressedAt: now + 5000 }); expect(c.kept.at(-1)).not.toHaveProperty('yesAt');
  });
  it('he said it is not him, and a yes comes after that: it still goes without a name, and no yes is put on it', async () => {
    const a = make(); await a.r.start(); await a.r.notHim(); void a.r.start({ askedNow: true }); await settle(); expect(a.bodies.at(-1)).toMatchObject({ notHim: true }); for (const k of ['askedNow', 'yesSeconds', 'wordingVersion']) expect(a.bodies.at(-1)).not.toHaveProperty(k); expect(a.marked.every((m) => !('askedNow' in m))).toBe(true);
    const n = a.states.length; void a.r.start({ notHim: true }); await settle(); expect(a.bodies.at(-1), 'said twice: sent again, still nameless').toMatchObject({ notHim: true }); expect(a.states.slice(n)).not.toContain('');
    const b = make({ answer: took }); await b.r.start(); const sent = b.bodies.length; await b.r.notHim(); expect(b.states.slice(-2)).toEqual(['sending', 'sent']); expect(b.bodies).toHaveLength(sent + 1); expect(b.listens()).toBeLessThanOrEqual(1);
  });
  it('a yes while the very first try is still held up: it is in the copy on the phone, whatever becomes of that try', async () => {
    const late = Promise.withResolvers<Response>(), a = make({ answer: () => late.promise }); void a.r.start(); await settle(); void a.r.start({ askedNow: true }); await settle();
    expect(a.marked.at(-1)).toMatchObject({ ref: a.r.ref(), askedNow: true, yesAt: Date.now() }); late.resolve(Response.json({ ok: true, tier: 1 })); await settle();
  });
  it('the page is asked whether his no still stands, and told whether he was asked and said yes', async () => {
    const noAfter = vi.fn(() => false), a = make({ noAfter }); await a.r.start(); expect(noAfter.mock.calls.at(-1)).toEqual([Date.now(), false]); void a.r.start({ askedNow: true }); await settle(); expect(noAfter.mock.calls.at(-1)).toEqual([Date.now(), true]);
    const b = make({ noAfter }); await b.r.start({ askedNow: true }); expect(noAfter.mock.calls.at(-1)).toEqual([Date.now(), true]);
  });
  it('nothing is written where the phone has no copy, or the copy has its answer', async () => {
    const a = make({ keeps: false }); await a.r.start(); a.r.tryAgain(); await settle(); expect(a.marked).toEqual([]);
    const b = make(); await b.r.start(); b.at.answer = took; b.r.settledByQueue('x', true); b.r.keptIsGone(); b.r.tryAgain(); await settle(); expect(b.marked).toEqual([]);
  });
  it('still being tried: a press sends that one now, however old it is and whatever was done to the clock', async () => {
    const a = make({ keeps: false }); await a.r.start(); const n = a.bodies.length;
    vi.setSystemTime(Date.now() + 60_000 * cfg.samePressMinutes * 6); expect([a.r.open(), a.r.tryAgain()]).toEqual([true, true]); await settle(); expect(a.bodies).toHaveLength(n + 1);
    vi.setSystemTime(Date.now() - 86_400_000); expect(a.r.tryAgain()).toBe(true); await settle(); expect(a.bodies).toHaveLength(n + 2); expect(new Set(a.bodies.map((x) => x.clientRef)).size).toBe(1);
  });
  it('signed in, a second press between two tries sends the same request at once, and its newest yes with it', async () => {
    const a = make({ keeps: false }); await a.r.start(); const n = a.bodies.length; vi.setSystemTime(Date.now() + 5000); void a.r.start({ askedNow: true }); await settle();
    expect(a.bodies).toHaveLength(n + 1); expect(a.bodies.at(-1)).toMatchObject({ clientRef: a.bodies[0].clientRef, askedNow: true, yesSeconds: 0, attemptedSeconds: 5 });
  });
  it('his press says "not me", or MCSA says nobody is signed in, while one is being tried: that one goes on without the name', async () => {
    for (const press of ['notHim', 'nameless'] as const) {
      const a = make({ keeps: false }); await a.r.start(); const n = a.bodies.length; if (press === 'notHim') void a.r.start({ notHim: true }); else expect(a.r.tryAgain(true)).toBe(true); await settle();
      expect(a.bodies.length, press).toBeGreaterThan(n); expect(a.bodies.at(-1), press).toMatchObject({ clientRef: a.bodies[0].clientRef, notHim: true });
      const m = a.bodies.length; expect(a.r.tryAgain(true)).toBe(true); await settle(); expect(a.bodies.at(-1)).toMatchObject({ notHim: true }); expect(a.bodies.length).toBe(m + 1);
    }
  });
  it('he turned Crisis features off after he pressed, and MCSA has not heard that: the request says so; never one that goes without his name', async () => {
    const asked: unknown[] = [], a = make({ noAfter: (at: unknown) => { asked.push(at); return true; } }); await a.r.start(); expect(a.bodies[0]).toMatchObject({ saidNo: true, consented: true }); expect(asked[0]).toBe(a.kept[0].tappedAt);
    const b = make({ noAfter: () => false }); await b.r.start(); expect(b.bodies[0]).not.toHaveProperty('saidNo');
    const c = make({ noAfter: () => true }); await c.r.start({ notHim: true }); expect(c.bodies[0]).not.toHaveProperty('saidNo');
    vi.setSystemTime(Date.now() + 1000); const d = make({ noAfter: (at: unknown) => { asked.push(at); return true; } }), yes = Date.now(); await d.r.again({ ...say, yesAt: yes, tappedAt: yes - 9000 }, async () => ({ kept: true })); expect(asked.at(-1), 'measured from his last yes to it').toBe(yes);
  });
});

describe('the phone\'s own queue has the answer', () => {
  it('sent, or refused for good: said once, and this page tries no more', async () => {
    for (const [sent, line, says] of [[true, 'sentNoName', 'sentNoName'], [true, undefined, 'sent'], [false, undefined, 'refused']] as const) {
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
  it.each(['sessionOver', 'notHisSession'] as const)('%s: this page had its answer, a no: it sends it no more, so it is not "its own" and he is told', async (how) => {
    const a = make(); await a.r.start(); expect(a.r.noYes(a.r.ref())).toBe('mine'); const n = [a.bodies.length, a.states.length]; expect(a.r[how](a.r.ref())).toBe(false); await vi.advanceTimersByTimeAsync(0); expect([a.bodies.length, a.states.length]).toEqual(n);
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
    const a = make({ answer: no('consent_required'), ask }); await a.r.start(); expect([a.last(), ask.mock.calls]).toEqual(["", [[{ clientRef: a.r.ref(), tappedAt: Date.now(), kept: true, unsure: false }]]]);
    const b = make({ answer: no('consent_required', 400), ask }); await b.r.start(); expect([b.last(), ask.mock.calls.length]).toEqual(['refused', 1]);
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
    const b = make({ keeps: false }); await b.r.start(); const old = b.r.ref(); await b.r.again({ clientRef: 'r2', tappedAt: Date.now() }, async () => ({ kept: false })); expect(b.listens()).toBe(1);
    await b.spend(); expect(b.bodies.filter((x) => x.clientRef === old)).toHaveLength(1);
  });
});

describe('the phone is slow to keep the copy, or never does', () => {
  /** every copy waits until it is let through; what stays on the phone is worked out as the queue would */
  const slow = (o: Parameters<typeof make>[0] = {}) => {
    const kept: Body[] = [], gates: (() => void)[] = [], bodies: Body[] = [], states: string[] = [], asks: Body[] = [], at = { answer: o.answer ?? busy };
    const r = createHelpRequester({
      enqueue: (_p: string, b: Body) => new Promise<void>((ok) => { gates.push(() => { kept.push(b); ok(); }); }),
      removeQueued: async (f: (p: string, b: unknown) => boolean) => { for (const b of [...kept]) if (f('/api/crisis/tickets', b)) kept.splice(kept.indexOf(b), 1); },
      askNow: (k: object) => { asks.push(k as Body); }, setState: (s: string) => { states.push(s); }, fetchImpl: (async (_p: string, i: RequestInit) => { bodies.push(JSON.parse(String(i.body))); return at.answer(); }) as typeof fetch
    });
    return { r, at, kept, gates, bodies, states, asks, last: () => states.at(-1), flush: () => vi.advanceTimersByTimeAsync(0) };
  };
  const press = async (o?: Parameters<typeof make>[0]) => { const a = slow(o), going = a.r.start(); await vi.advanceTimersByTimeAsync(cfg.keepWaitMs - 1); expect(a.bodies, 'that moment is the phone\'s').toEqual([]); await vi.advanceTimersByTimeAsync(1); await going; expect(a.bodies).toHaveLength(1); return a; };
  it('his request goes after a moment; the copy that comes later stays, and he reads that it is kept', async () => {
    const a = await press(); expect(a.last()).toBe('notYetOther'); a.gates[0](); await a.flush(); expect([a.last(), a.kept.length]).toEqual(['queuedOurs', 1]); a.r.cancel();
  });
  it('it has been answered by then: the copy goes again, and nothing is said of it', async () => {
    const a = await press({ answer: took }); expect(a.last()).toBe('sent'); a.gates[0](); await a.flush(); expect([a.kept, a.last()]).toEqual([[], 'sent']);
  });
  it('he has logged out by then, or stopped it: nothing of it stays on the phone', async () => {
    for (const stop of ['cancel', 'keptIsGone'] as const) { const a = await press(); a.r[stop](); a.gates[0](); await a.flush(); expect(a.kept, stop).toEqual([]); a.r.cancel(); }
  });
  it('he is being asked about it by then: the copy stays, for his answer', async () => {
    const a = await press({ answer: () => Response.json({ ok: false, reason: 'consent_required' }, { status: 403 }) }); expect(a.asks).toMatchObject([{ kept: false }]); const said = a.states.length; a.gates[0](); await a.flush(); expect([a.kept.length, a.states.length]).toEqual([1, said]);
  });
  it('a newer press has taken its place, and nobody answered it: the copy stays, and says nothing over the new one', async () => {
    const a = await press(); await vi.advanceTimersByTimeAsync(3_600_000); const second = a.r.start(); await vi.advanceTimersByTimeAsync(1000); await second; const said = a.states.length;
    a.gates[0](); await a.flush(); expect([a.kept.length, a.states.length, a.kept[0].clientRef === a.r.ref()]).toEqual([1, said, false]); a.r.cancel();
  });
  it('"it isn\'t me" while the first copy is still being written: only the marked one stays, and the request does not wait for it', async () => {
    const a = await press(), said = a.r.notHim(); await vi.advanceTimersByTimeAsync(1000); await said; expect(a.bodies.at(-1)).toMatchObject({ notHim: true });
    a.gates[0](); await a.flush(); expect(a.kept, 'never the one under that name').toEqual([]); a.gates[1](); await a.flush(); expect(a.kept).toMatchObject([{ notHim: true }]); expect(a.last()).toBe('queuedOurs'); a.r.cancel();
  });
  it('"it isn\'t me", and that one is answered before its copy is written: no copy is left', async () => {
    const a = await press(); a.gates[0](); await a.flush(); a.at.answer = () => Response.json({ ok: true, line: 'sentNoName' }); const said = a.r.notHim(); await vi.advanceTimersByTimeAsync(1000); await said; expect(a.last()).toBe('sentNoName'); a.gates[1](); await a.flush(); expect([a.kept, a.last()]).toEqual([[], 'sentNoName']);
  });
});
describe('somebody answered "I am not him" about it', () => {
  it('the time of that answer goes with it, live and in the copy, and never as a yes of his', async () => {
    const a = make(), at = Date.now(); await a.r.again({ clientRef: 'r1', tappedAt: at - 60_000, notHim: true, answeredAt: at - 5000, yesAt: at }, async () => ({ kept: true })); expect(a.bodies[0]).toMatchObject({ notHim: true, answeredSeconds: 5, attemptedSeconds: 60 }); expect(a.bodies[0]).not.toHaveProperty('yesSeconds');
    const b = make(); await b.r.again({ clientRef: 'r1', tappedAt: at, askedNow: true, yesAt: at, answeredAt: at }, async () => ({ kept: true })); expect(b.bodies[0]).not.toHaveProperty('answeredSeconds'); a.r.cancel(); b.r.cancel();
  });
});
it('each try has twelve seconds, and is not given up before', async () => {
  let cut = 0; const a = make({ answer: () => new Promise<Response>(() => {}) }); vi.stubGlobal('AbortController', class { signal = { aborted: false }; abort() { this.signal.aborted = true; cut++; } }); void a.r.start(); await vi.advanceTimersByTimeAsync(cfg.attemptTimeoutMs - 1); expect([cfg.attemptTimeoutMs, cut]).toEqual([12_000, 0]); await vi.advanceTimersByTimeAsync(1); expect(cut).toBe(1); a.r.cancel();
});

describe('pressed again while a try is on its way, or beside an answer that did not know of it (sixteenth review)', () => {
  /** a request from three hours ago that has a try on its way: `land` answers it */
  const going = async (keeps: boolean, press = true) => {
    let land!: (r: Response) => void; const a = make({ keeps }); await a.r.start(); await a.spend(); const from = a.bodies.length; vi.setSystemTime(Date.now() + 3 * 3600_000);
    a.at.answer = () => new Promise((ok) => { land = ok; }); void a.r.goNow(); await vi.advanceTimersByTimeAsync(3000); expect(a.bodies).toHaveLength(from + 1); if (press) a.r.tryAgain();
    return { ...a, land: async (r: Response, then: () => Response | Promise<Response>) => { a.at.answer = then; land(r); await vi.advanceTimersByTimeAsync(0); }, sent: () => a.bodies.slice(from), ref: a.r.ref() };
  };
  it.each([true, false])('that try succeeds: he reads that it was sent, and the same request says once more that he pressed again (kept on the phone: %s)', async (keeps) => {
    const a = await going(keeps); await a.land(took(), took); expect(a.sent().map((b) => [b.clientRef === a.ref, b.pressedSeconds])).toEqual([[true, undefined], [true, 0]]);
    expect(a.last()).toBe('sent'); expect(a.states.filter((s) => s === 'sent'), 'said once').toHaveLength(1); expect([a.r.unanswered(), a.r.open(), a.listens()]).toEqual([false, false, 0]); if (keeps) expect(a.drops.at(-1)!('/api/crisis/tickets', { clientRef: a.ref })).toBe(true);
    const n = a.bodies.length; await a.spend(); await a.online(); expect(a.bodies).toHaveLength(n);
    const quiet = await going(keeps, false); await quiet.land(took(), took); expect(quiet.sent(), 'he did not press').toHaveLength(1);
  });
  it('that last word gets no answer, or is refused: the line stays "sent", never "not sent", never a name to take off; and it goes again with signal', async () => {
    for (const [bad, refusedByUs] of [[busy, false], [() => Promise.reject(new Error('no line')), false], [() => Response.json({ ok: false, reason: 'bad_request' }, { status: 400 }), true]] as const) {
      const a = await going(false); await a.land(Response.json({ ok: true, line: 'sentNoReply' }), bad); const n = a.states.length; await a.spend(); expect(a.last()).toBe('sentNoReply'); expect(a.states).toHaveLength(n); expect(a.r.unanswered(), 'a log-out does not wait for it').toBe(false);
      a.at.answer = took; const sent = a.bodies.length; await a.online(); expect(a.bodies.length - sent, 'refused by MCSA: over').toBe(refusedByUs ? 0 : 1); expect(a.last()).toBe('sentNoReply');
    }
  });
  it('a third press while that is on its way goes with it; "it is not me" is said anew', async () => {
    const a = await going(false); let land!: (r: Response) => void; await a.land(took(), () => new Promise((ok) => { land = ok; })); await vi.advanceTimersByTimeAsync(4000); await a.r.start(); a.at.answer = took; land(busy()); await vi.advanceTimersByTimeAsync(20_000);
    expect(new Set(a.sent().map((b) => b.clientRef)).size).toBe(1); expect(a.last()).toBe('sent');
    const b = await going(false); await b.land(took(), busy); void b.r.notHim(); await vi.advanceTimersByTimeAsync(0); expect(b.last()).toBe('nameStays'); expect(b.bodies.at(-1)).toMatchObject({ notHim: true, pressedSeconds: 0 });
  });
  it('the phone\'s queue sent a copy that it had read before he pressed again: his press goes from here, once; a copy that said it is enough', async () => {
    for (const [said, more] of [[undefined, 1], [900, 1], [600, 0], [-1, 1]] as const) {
      const a = make(); await a.r.start(); await vi.advanceTimersByTimeAsync(60_000); expect(a.r.tryAgain()).toBe(true); await a.spend(); const n = a.bodies.length; a.at.answer = took;
      expect(a.r.settledByQueue(a.r.ref(), true, 'sent', said === undefined ? {} : { pressedSeconds: said })).toBe(true); await vi.advanceTimersByTimeAsync(0);
      expect(a.bodies.length - n, String(said)).toBe(more); expect(a.last()).toBe('sent'); expect(a.listens()).toBe(0);
    }
    const no = make(); await no.r.start(); await vi.advanceTimersByTimeAsync(60_000); no.r.tryAgain(); await no.spend(); const n = no.bodies.length; no.r.settledByQueue(no.r.ref(), false, undefined, {}); expect([no.last(), no.bodies.length], 'refused: nothing more').toEqual(['refused', n]);
  });
  it('the queue answers while a try of this page is on its way with that press: nothing goes beside it', async () => {
    const a = make(); await a.r.start(); await vi.advanceTimersByTimeAsync(60_000); let land!: (r: Response) => void; a.at.answer = () => new Promise((ok) => { land = ok; }); a.r.tryAgain(); await vi.advanceTimersByTimeAsync(0); const n = a.bodies.length;
    a.r.settledByQueue(a.r.ref(), true, 'sent', {}); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toHaveLength(n); expect(a.last()).toBe('sent'); a.at.answer = took; land(took()); await vi.advanceTimersByTimeAsync(0); expect(a.bodies).toHaveLength(n); expect(a.r.open()).toBe(false);
  });
  it('a phone that keeps nothing, and a first try that may have arrived: pressed again soon, the same request says that he pressed', async () => {
    const a = make({ keeps: false, answer: () => new Promise(() => {}) }); vi.stubGlobal('AbortController', class { signal = { aborted: true }; abort() {} }); a.at.answer = () => Promise.reject(new Error('lost')); await a.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(a.last()).toBe('notSure');
    const ref = a.r.ref(), n = a.bodies.length; a.at.answer = took; await a.r.start(); expect(a.bodies.slice(n)).toMatchObject([{ clientRef: ref, pressedSeconds: 0 }]);
  });
  it('refused for want of a yes that crossed it: his second press is not lost', async () => {
    const asks: Record<string, unknown>[] = [], a = make({ ask: (b) => asks.push(b as never) }); await a.r.start(); await vi.advanceTimersByTimeAsync(60_000); const at = Date.now(); a.at.answer = () => Response.json({ ok: false, reason: 'consent_required' }, { status: 403 }); a.r.tryAgain(); await vi.advanceTimersByTimeAsync(0);
    expect(asks).toMatchObject([{ pressedAt: at }]); a.at.answer = took; await a.r.again(asks[0] as never, async () => ({ kept: true })); expect(a.bodies.at(-1)).toMatchObject({ pressedSeconds: 0 });
    const once: Record<string, unknown>[] = [], b = make({ answer: a.at.answer, ask: (x) => once.push(x as never) }); b.at.answer = () => Response.json({ ok: false, reason: 'consent_required' }, { status: 403 }); await b.r.start(); expect(once[0]).not.toHaveProperty('pressedAt');
  });
  it('a press that waited for "who is here" goes with its own time, as a new request and on one that is on its way', async () => {
    const at = Date.now(); vi.setSystemTime(at + 20_000); const a = make({ answer: took }); await a.r.start({ at, notHim: true }); expect(a.bodies).toMatchObject([{ attemptedSeconds: 20 }]); expect(a.bodies[0]).not.toHaveProperty('pressedSeconds');
    const b = make(); await b.r.start(); await vi.advanceTimersByTimeAsync(60_000); const then = Date.now(); vi.setSystemTime(then + 25_000); expect(b.r.tryAgain(false, then)).toBe(true); await vi.advanceTimersByTimeAsync(0); expect(b.bodies.at(-1)).toMatchObject({ pressedSeconds: 25 });
    const c = make(); await c.r.start(); await vi.advanceTimersByTimeAsync(60_000); void c.r.start({ notHim: true, at: Date.now() - 7000 }); await vi.advanceTimersByTimeAsync(0); expect(c.bodies.at(-1)).toMatchObject({ notHim: true, pressedSeconds: 7 });
  });
});
