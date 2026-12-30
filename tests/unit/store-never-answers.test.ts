import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserStore, connections, hold, NEVER } from '../helpers/browser-store';

/** L949 (eleventh gate): the phone's own store may open late, fail, or never answer. Nothing waits for it for ever, and nothing that was given up lands later. */
let stuck = false;
let q: typeof import('../../src/lib/offline-queue.js');
const HELP = '/api/crisis/tickets', MAN = 'made_up_man';
beforeEach(async () => {
  vi.resetModules(); hold.before = () => undefined; hold.step = () => undefined;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} }); vi.stubGlobal('indexedDB', browserStore());
  q = await import('../../src/lib/offline-queue.js'); await q.keptByPath(); await q.forgetSignedIn();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); hold.step = () => undefined; });
const press = (ref: string) => q.enqueue(HELP, { clientRef: ref, consented: true, tappedAt: Date.now() }, MAN);
/** the clock goes on by `ms`, in small steps, and the store has its turn in between */
const pass = async (ms: number) => { for (let gone = 0; gone < ms; gone += 250) { await vi.advanceTimersByTimeAsync(Math.min(250, ms - gone)); await turns(); } };
const turns = async () => { for (let i = 0; i < 12; i++) await new Promise((ok) => setImmediate(ok)); };
const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
/** what has become of it, without waiting for it */
const watch = (p: Promise<unknown>) => { const w = { is: 'waiting' as unknown }; p.then((v) => { w.is = v; }, (e: Error) => { w.is = e.message; }); return w; };
const deaf = (what: string, answer: Promise<unknown> = NEVER) => { stuck = false; hold.step = (w) => { if (w !== what) return undefined; stuck = true; return answer; }; };
/** until the store has been asked for that step: sealing a copy takes as long as it takes */
const asked = async () => { for (let i = 0; i < 5000 && !stuck; i++) await new Promise((ok) => setImmediate(ok)); expect(stuck).toBe(true); };

describe('one step, and its limit', () => {
  it('5 seconds, in twenty steps: one late timer on a phone that slept does not use them up', async () => {
    clock(); const late = vi.fn(), w = watch(q.inTime(NEVER, late));
    vi.setSystemTime(Date.now() + 3600_000); await vi.advanceTimersByTimeAsync(250); expect([w.is, vi.getTimerCount(), late.mock.calls.length]).toEqual(['waiting', 1, 0]);
    await vi.advanceTimersByTimeAsync(4749); expect(w.is).toBe('waiting'); await vi.advanceTimersByTimeAsync(1); expect([w.is, late.mock.calls.length, vi.getTimerCount()]).toEqual(['the store did not answer', 1, 0]);
  });
  it('answered in time, well or badly: that is the answer, and no timer is left behind', async () => {
    clock(); const late = vi.fn(); expect(await q.inTime(Promise.resolve(7), late)).toBe(7); await expect(q.inTime(Promise.reject(new Error('full')), late)).rejects.toThrow('full'); expect([vi.getTimerCount(), late.mock.calls.length]).toEqual([0, 0]);
  });
  it('a limit of its own; undoing what is over already does no harm', async () => {
    clock(); const w = watch(q.inTime(NEVER, () => { throw new Error('over'); }, 1000)); await vi.advanceTimersByTimeAsync(999); expect(w.is).toBe('waiting'); await vi.advanceTimersByTimeAsync(1); expect(w.is).toBe('the store did not answer');
    expect(watch(q.inTime(NEVER, undefined, 250)).is).toBe('waiting'); await vi.advanceTimersByTimeAsync(250); expect(vi.getTimerCount()).toBe(0);
  });
});
describe('a round of the queue', () => {
  it.each(['open', 'getAll'])('"%s" never answers: after 5 seconds, and not before, it says that the store is broken; the connection is not left open', async (what) => {
    await press('one'); deaf(what); clock(); const send = vi.fn(), w = watch(q.flush(send, MAN)); await pass(4750); expect(w.is).toBe('waiting'); await pass(500);
    expect(w.is).toMatchObject({ sent: 0, left: 0, broken: true }); expect([send.mock.calls.length, connections.open]).toEqual([0, 0]);
  });
  it('the store opens after all, too late: that connection is closed again', async () => {
    await press('one'); let open = () => {}; const later = new Promise<void>((ok) => { open = ok; }); deaf('open', later);
    clock(); const w = watch(q.flush(vi.fn(), MAN)); await pass(5250); expect(w.is).toMatchObject({ broken: true }); open(); await turns(); expect(connections.open).toBe(0);
  });
  it('it fails half way: what went is counted, and nobody says that nothing is left', async () => {
    await press('one'); await press('two'); deaf('delete'); clock(); const send = vi.fn(async () => 'sent' as const), w = watch(q.flush(send, MAN)); await asked(); await pass(5250);
    expect(w.is).toEqual({ sent: 1, asked: 0, left: 0, broken: true }); expect(send).toHaveBeenCalledTimes(1);
  });
  it('he said no to it: it goes off the phone and is not counted as sent; the rest goes on', async () => {
    await press('one'); await press('two'); const r = await q.flush(async (_p, b) => (b.clientRef === 'one' ? 'drop' : 'sent'), MAN); expect(r).toEqual({ sent: 1, asked: 0, dropped: 1, left: 0 }); expect(await q.keptByPath()).toEqual({});
  });
  it('and also when it is asked about a second time, after the consent he gave', async () => {
    await press('one'); await q.enqueue('/api/consent', { purpose: 'crisis_features', granted: true }, MAN);
    const r = await q.flush(async (p, _b, last) => (p !== HELP ? 'sent' : last ? 'drop' : 'after_consent'), MAN); expect(r).toEqual({ sent: 1, asked: 0, dropped: 1, left: 0 });
  });
});
describe('keeping, marking and deleting', () => {
  it('a copy that is given up is not written later: whoever asked was told that there is none', async () => {
    await press('one'); let go = () => {}; const later = new Promise<void>((ok) => { go = ok; }); deaf('add', later);
    clock(); const w = watch(press('two')); await asked(); await pass(5250); expect(w.is).toBe('the store did not answer'); go(); hold.step = () => undefined; await turns(); vi.useRealTimers(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
  it('his answer that could not be written in time is not in the copy later either', async () => {
    await press('one'); let go = () => {}; const later = new Promise<void>((ok) => { go = ok; }); deaf('put', later);
    clock(); const w = watch(q.markKept('one', { notHim: true })); await asked(); await pass(5250); expect(w.is).toBe('the store did not answer'); go(); hold.step = () => undefined; await turns(); vi.useRealTimers();
    const went: unknown[] = []; await q.flush(async (_p, b) => { went.push(b.notHim); return 'sent'; }, MAN); expect(went).toEqual([undefined]);
  });
  it('deleting says how many went, that the store did not open, or fails: never a silent nothing', async () => {
    const all = () => q.removeWhere((p, b) => p === HELP && b.clientRef !== 'three'); await press('one'); await press('two'); await press('three'); expect(await all()).toBe(2); expect(await all()).toBe(0);
    deaf('open'); clock(); const w = watch(all()); await pass(5250); expect(w.is).toBe(-1);
    deaf('getAll'); const v = watch(all()); await asked(); await pass(5250); expect(v.is).toBe('the store did not answer');
  });
  it('the list of stores never comes: what is kept is "not known", never "nothing"', async () => {
    await press('one'); deaf('databases'); clock(); const w = watch(q.keptByPath()), v = watch(q.keptHelpAges()); await pass(5250); expect([w.is, v.is]).toEqual(['the store did not answer', 'the store did not answer']);
    hold.step = () => undefined; vi.useRealTimers(); expect(await q.keptByPath()).toEqual({ [HELP]: 1 });
  });
});
describe('what a kept request says of an answer that was no yes of his', () => {
  it('how long ago, or that nobody can say; the time itself never goes', () => {
    const now = Date.now(), body = (answeredAt?: unknown) => q.bodyToSend({ path: HELP, queuedAt: now, owner: MAN, body: { tappedAt: now - 60_000, ...(answeredAt === undefined ? {} : { answeredAt }) } });
    expect([body(now - 5000).answeredSeconds, body(now + 3600_000).answeredSeconds, 'answeredSeconds' in body(), 'answeredAt' in body(now)]).toEqual([5, -1, false, false]);
  });
});
