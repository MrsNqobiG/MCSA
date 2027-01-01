import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeptSender, inTime } from '../../src/lib/kept-send.js';
import cfg from '../../config/crisis-retry.v0.json';

/** L946: a request from an earlier visit, once he has said yes, goes by the phone's own queue and never by the live request of the page. */
const OLD = { clientRef: 'old', tappedAt: 1000 }, TWO = { clientRef: 'two', tappedAt: undefined }, YES = { askedNow: true, yesAt: 5 }, BODY = { source: 'help', hint: 'not_safe', consented: true, ...OLD, ...YES };
let f: Record<'mark' | 'keep' | 'flush' | 'post' | 'say' | 'gone', ReturnType<typeof vi.fn>>, s: ReturnType<typeof createKeptSender>, there: string[] | null;
beforeEach(() => { vi.useFakeTimers(); f = { mark: vi.fn(async () => true), keep: vi.fn(async () => {}), flush: vi.fn(async () => {}), post: vi.fn(async () => {}), say: vi.fn(), gone: vi.fn() }; s = createKeptSender(f as never); there = null; f.flush.mockImplementation(async () => { await s.rest(there); }); });
afterEach(() => vi.useRealTimers());
const said = () => f.say.mock.calls.flat(), n = () => [f.mark, f.keep, f.flush, f.post].map((x) => x.mock.calls.length);

it('his answer is in the copy before anything goes; then the queue is asked, and he is told once it is answered', async () => {
  let written!: (v: boolean) => void; f.mark.mockReturnValue(new Promise((ok) => { written = ok; }));
  const going = s.go([OLD], YES); expect([said(), n()]).toEqual([[true], [1, 0, 0, 0]]); expect(f.mark.mock.calls[0]).toEqual(['old', YES]);
  written(true); await going; expect(n()).toEqual([1, 0, 1, 0]);
  expect([s.answered('another'), said(), s.answered('old'), s.answered('old'), said()]).toEqual([false, [true], true, false, [true, false]]);
  await vi.advanceTimersByTimeAsync(600_000); expect(n()[2], 'answered: no more tries').toBe(1);
});
it('no answer: tried on the same steps as a request made now, and then every three minutes: he is told that we are still trying', async () => {
  await s.go([OLD]); const at = cfg.attemptsAtSeconds;
  for (let i = 1; i < at.length; i++) { await vi.advanceTimersByTimeAsync((at[i] - at[i - 1]) * 1000 - 1); expect(n()[2]).toBe(i); await vi.advanceTimersByTimeAsync(1); expect(n()[2]).toBe(i + 1); }
  await vi.advanceTimersByTimeAsync(3_600_000); expect([n()[2], said()]).toEqual([at.length + 3600 / (at.at(-1)! - at.at(-2)!), [true]]);
  s.answered('old'); const was = n()[2]; await vi.advanceTimersByTimeAsync(3_600_000); expect(n()[2]).toBe(was);
});
it('the store never answers, for the mark nor for the copy: this page holds it, and sends it', async () => {
  f.mark.mockResolvedValue(false); f.keep.mockReturnValue(new Promise(() => {})); const going = s.go([OLD], YES); await vi.advanceTimersByTimeAsync(999); expect(n()).toEqual([1, 1, 0, 0]); await vi.advanceTimersByTimeAsync(1); await going; expect(f.post.mock.calls).toEqual([[BODY, true]]);
});
describe('nobody is signed in', () => {
  it('every one that the phone keeps stops, with one word to him; one held here ends at its own try', async () => {
    f.mark.mockImplementation(async (ref: string) => ref !== 'held'); f.keep.mockRejectedValue(new Error('full')); await s.go([OLD, TWO, { clientRef: 'held', tappedAt: 1 }]);
    expect([s.signedOut(), s.has('old'), s.has('two'), s.has('held'), said()]).toEqual([true, false, false, true, [true]]); s.answered('held'); expect([said(), s.signedOut()]).toEqual([[true, false], false]);
    await s.go([OLD]); expect([s.signedOut(), said().at(-1)]).toEqual([true, false]); const was = n()[2]; await vi.advanceTimersByTimeAsync(600_000); expect(n()[2]).toBe(was);
  });
  it('his answer is still being written down: it is written first', async () => {
    let written!: (v: boolean) => void; f.mark.mockReturnValue(new Promise((ok) => { written = ok; })); const going = s.go([OLD], YES); await vi.advanceTimersByTimeAsync(0); expect([s.signedOut(), s.has('old')]).toEqual([false, true]); written(true); await going; expect(s.signedOut()).toBe(true);
  });
});
it('a log-out while the first of two is on its way: the second does not go', async () => {
  f.mark.mockResolvedValue(false); f.keep.mockRejectedValue(new Error('full')); let land!: () => void; f.post.mockReturnValueOnce(new Promise<void>((ok) => { land = ok; }));
  const going = s.go([OLD, TWO]); await vi.advanceTimersByTimeAsync(0); expect(n()[3]).toBe(1); s.stop(); land(); await going; expect(n()[3]).toBe(1);
});
it('a round that fails is no end', async () => { f.flush.mockRejectedValueOnce(new Error('no')); await s.go([OLD]); await vi.advanceTimersByTimeAsync((cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000); expect(n()[2]).toBe(2); });
it('none waited: nothing is done or said', async () => { await s.go([]); expect([said(), n()]).toEqual([[], [0, 0, 0, 0]]); });
it('two: he is told until both are answered', async () => { await s.go([OLD, TWO]); s.answered('old'); expect(said()).toEqual([true]); s.answered('two'); expect(said()).toEqual([true, false]); });
it('a round is still running when the next is due: never two at once', async () => {
  let end!: () => void; f.flush.mockReturnValueOnce(new Promise<void>((ok) => { end = ok; })); void s.go([OLD]); await vi.advanceTimersByTimeAsync(0); void s.go([TWO]); await vi.advanceTimersByTimeAsync(0);
  expect(n()[2]).toBe(1); end(); await vi.advanceTimersByTimeAsync((cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000); expect(n()[2], 'the later one goes with the next round').toBe(2);
});
describe('its copy is gone', () => {
  beforeEach(() => { f.mark.mockResolvedValue(false); });
  it('it is kept again, the same request with his answer', async () => { await s.go([OLD], YES); expect(f.keep.mock.calls).toEqual([[BODY]]); expect([n(), await s.rest(['old'])]).toEqual([[1, 1, 1, 0], 0]); });
  it('the phone keeps nothing: this page sends it at every try, until it is answered', async () => {
    f.keep.mockRejectedValue(new Error('full')); await s.go([OLD], YES); expect(f.post.mock.calls).toEqual([[BODY, true]]);
    await vi.advanceTimersByTimeAsync((cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000); expect(n()[3]).toBe(2); 
    const at = cfg.attemptsAtSeconds, gap = (at.at(-1)! - at.at(-2)!) * 1000; await vi.advanceTimersByTimeAsync((at.at(-1)! - at[1]) * 1000); expect(n()[3]).toBe(at.length);
    await vi.advanceTimersByTimeAsync(gap * 3); expect(n()[3], 'no queue goes on with it, so this page does').toBe(at.length + 3); expect([await s.rest([]), f.gone.mock.calls.length], 'any round of the queue sends it too, and it is never called gone').toEqual([1, 0]);
    s.answered('old'); await vi.advanceTimersByTimeAsync(600_000); expect(n()[3]).toBe(at.length + 4);
  });
  it('answered while his answer was being written: not kept again', async () => { f.mark.mockImplementation(async () => { s.answered('old'); return false; }); await s.go([OLD]); expect([n()[1], n()[3]]).toEqual([0, 0]); });
  it('it had no reference: never a second copy, which could be a second request', async () => { await s.go([{ clientRef: undefined, tappedAt: 1 }]); expect([n()[1], n()[3], said(), f.gone.mock.calls.length]).toEqual([0, 0, [true, false], 1]); });
  it('its time is not known: kept again as "not known", never as "just now"', async () => { await s.go([TWO]); expect(f.keep.mock.calls[0][0]).toMatchObject({ clientRef: 'two', tappedAt: -1 }); });
});
describe('what he answered goes with it, however old the copy that is sent', () => {
  it('from his tap on, also while more is being looked up and the copy is not changed yet', async () => {
    let more!: (m: Record<string, unknown>) => void; vi.setSystemTime(10_000); const going = s.go([OLD], { ...YES, tappedAt: 7 }, new Promise((ok) => { more = ok; }));
    const copy = { clientRef: 'old', attemptedSeconds: 60, queuedBy: 'him' }; expect(s.withHis(copy)).toEqual({ ...copy, askedNow: true, yesSeconds: 9 });
    expect(f.mark).not.toHaveBeenCalled(); more({ askedNow: true, yesAt: 5, wordingVersion: 'v1' }); await going;
    expect(f.mark.mock.calls[0][1]).toMatchObject({ askedNow: true, wordingVersion: 'v1' }); expect(s.withHis(copy)).toEqual({ ...copy, askedNow: true, yesSeconds: 9, wordingVersion: 'v1' });
    const other = { clientRef: 'other' }; expect(s.withHis(other)).toBe(other); s.answered('old'); expect(s.withHis(copy)).toBe(copy);
  });
  it('answered while more was being looked up: nothing is written or kept', async () => { let more!: (m: object) => void; const going = s.go([OLD], YES, new Promise((ok) => { more = ok as never; })); s.answered('old'); more({}); await going; expect(n().slice(0, 2)).toEqual([0, 0]); });
});
describe('a copy that is gone with no answer to this page (another tab sent it, or cleared the phone)', () => {
  it('he is told once, and it is not called on its way any more', async () => { there = ['old']; await s.go([OLD]); expect([f.gone.mock.calls.length, said()]).toEqual([0, [true]]); await s.rest([]); await s.rest([]); expect([f.gone.mock.calls.length, said()]).toEqual([1, [true, false]]); });
  it('not while his answer is still being written, nor when the queue could not be read', async () => {
    let written!: (v: boolean) => void; f.mark.mockReturnValue(new Promise((ok) => { written = ok; })); const going = s.go([OLD]); await s.rest([]); expect(f.gone).not.toHaveBeenCalled(); written(true); await going; await s.rest(null); expect([f.gone.mock.calls.length, said()]).toEqual([0, [true]]);
  });
});
describe('log-out, deletion or wipe', () => {
  it('nothing goes any more, and one held by this page alone is lost', async () => {
    f.mark.mockResolvedValue(false); f.keep.mockRejectedValue(new Error('full')); await s.go([OLD]); expect(s.stop()).toEqual({ any: true, lost: true }); expect(said()).toEqual([true, false]);
    await vi.advanceTimersByTimeAsync(600_000); expect(n()[2]).toBe(1); expect([s.stop(), said()]).toEqual([{ any: false, lost: false }, [true, false]]);
  });
  it('one of two is held by this page alone: that one is lost', async () => { f.mark.mockImplementation(async (ref: string) => ref !== 'old'); f.keep.mockRejectedValue(new Error('full')); await s.go([OLD, TWO]); expect(s.stop()).toEqual({ any: true, lost: true }); });
  it('one on the phone is not lost with the page', async () => { await s.go([OLD]); expect(s.stop()).toEqual({ any: true, lost: false }); });
});
it('is his answer in the copy? a fault is no, and too slow is not "gone"', async () => {
  expect([await inTime(Promise.resolve(true)), await inTime(Promise.resolve(false)), await inTime(Promise.reject(new Error('x')))]).toEqual([true, false, false]);
  let got: unknown = 'none'; void inTime(new Promise<boolean>(() => {})).then((v) => { got = v; }); await vi.advanceTimersByTimeAsync(999); expect(got).toBe('none'); await vi.advanceTimersByTimeAsync(1); expect(got).toBe(true);
});

it("the phone's store can't be read at all: what this page knows of is sent from here, and counted as still waiting", async () => {
  await s.go([OLD], YES); f.post.mockClear(); expect([await s.rest(null, true), f.post.mock.calls, s.has('old'), s.has('two')]).toEqual([1, [[BODY, false]], true, false]);
  f.post.mockImplementation(async () => { s.answered('old'); }); expect([await s.rest(null, true), s.has('old'), f.gone.mock.calls.length]).toEqual([0, false, 0]);
  let written!: (v: boolean) => void; f.post.mockClear(); f.mark.mockReturnValue(new Promise((ok) => { written = ok; })); const going = s.go([TWO]); await s.rest(null, true); expect(f.post, 'not while his answer is being written').not.toHaveBeenCalled(); written(true); await going;
});

describe('the phone had not said in time whether it keeps a copy', () => {
  const slowly = async () => { f.mark.mockReturnValue(new Promise(() => {})); const going = s.go([OLD], YES); await vi.advanceTimersByTimeAsync(1000); await going; f.post.mockClear(); };
  it('it turns out that it has none: the request goes from this page, and he is never told that it is gone', async () => {
    await slowly(); await s.rest([]); expect([f.post.mock.calls, f.gone.mock.calls.length, s.has('old')]).toEqual([[[BODY, true]], 0, true]);
    expect(await s.rest([]), 'held here from now on').toBe(1); expect(f.post.mock.calls.length).toBe(2);
  });
  it('it has one after all: that one goes by the queue', async () => { await slowly(); expect(await s.rest(['old'])).toBe(0); expect(f.post).not.toHaveBeenCalled(); });
  it('a copy that was there, and is gone: sent or cleared by another tab, never sent once more', async () => { await s.go([OLD], YES); await s.rest([]); expect([f.post.mock.calls.length, f.gone.mock.calls.length, s.has('old')]).toEqual([0, 1, false]); });
});
it('one that was put back on the phone after it was read is not in what was read, and it is not gone', async () => {
  expect([...s.settled()]).toEqual([]); await s.go([TWO], YES); const looked = s.settled(); expect([...looked]).toEqual(['two']); await s.go([OLD], YES);
  await s.rest(['two'], false, looked); expect([s.has('old'), f.gone.mock.calls.length]).toEqual([true, 0]); await s.rest(['two'], false, s.settled()); expect([s.has('old'), f.gone.mock.calls.length]).toEqual([false, 1]);
});
it('what too slow counts as can be chosen', async () => { const p = inTime(new Promise<boolean>(() => {}), null); await vi.advanceTimersByTimeAsync(1000); expect(await p).toBeNull(); expect(await inTime(Promise.reject(new Error('x')), null)).toBe(false); });
it('a no from before his yes is not sent on with it; one without a yes keeps it', async () => {
  await s.go([OLD], YES); expect(s.withHis({ clientRef: 'old', saidNo: true, consented: true })).not.toHaveProperty('saidNo');
  await s.go([TWO]); expect(s.withHis({ clientRef: 'two', saidNo: true })).toMatchObject({ saidNo: true }); expect(s.withHis({ clientRef: 'two' })).not.toHaveProperty('saidNo');
});
it('one that this page holds keeps the time of a second press', async () => { f.mark.mockResolvedValue(false); f.keep.mockRejectedValue(new Error('full')); await s.go([{ ...OLD, pressedAt: 900 }], YES); expect(f.post.mock.calls[0][0]).toEqual({ ...BODY, pressedAt: 900 }); });
