import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeptSender, inTime } from '../../src/lib/kept-send.js';
import cfg from '../../config/crisis-retry.v0.json';

/** L946: a request from an earlier visit, once he has said yes, goes by the phone's own queue and never by the live request of the page. */
const OLD = { clientRef: 'old', tappedAt: 1000 }, TWO = { clientRef: 'two', tappedAt: undefined }, YES = { askedNow: true, yesAt: 5 }, BODY = { source: 'help', hint: 'not_safe', consented: true, ...OLD, ...YES };
let f: Record<'mark' | 'keep' | 'flush' | 'post' | 'say', ReturnType<typeof vi.fn>>, s: ReturnType<typeof createKeptSender>;
beforeEach(() => { vi.useFakeTimers(); f = { mark: vi.fn(async () => true), keep: vi.fn(async () => {}), flush: vi.fn(async () => {}), post: vi.fn(async () => {}), say: vi.fn() }; s = createKeptSender(f as never); });
afterEach(() => vi.useRealTimers());
const said = () => f.say.mock.calls.flat(), n = () => [f.mark, f.keep, f.flush, f.post].map((x) => x.mock.calls.length);

it('his answer is in the copy before anything goes; then the queue is asked, and he is told once it is answered', async () => {
  let written!: (v: boolean) => void; f.mark.mockReturnValue(new Promise((ok) => { written = ok; }));
  const going = s.go([OLD], YES); expect([said(), n()]).toEqual([[true], [1, 0, 0, 0]]); expect(f.mark.mock.calls[0]).toEqual(['old', YES]);
  written(true); await going; expect(n()).toEqual([1, 0, 1, 0]);
  expect([s.answered('another'), said(), s.answered('old'), s.answered('old'), said()]).toEqual([false, [true], true, false, [true, false]]);
  await vi.advanceTimersByTimeAsync(600_000); expect(n()[2], 'answered: no more tries').toBe(1);
});
it('no answer: tried on the same steps as a request made now, and then left to the queue', async () => {
  await s.go([OLD]); const at = cfg.attemptsAtSeconds;
  for (let i = 1; i < at.length; i++) { await vi.advanceTimersByTimeAsync((at[i] - at[i - 1]) * 1000 - 1); expect(n()[2]).toBe(i); await vi.advanceTimersByTimeAsync(1); expect(n()[2]).toBe(i + 1); }
  await vi.advanceTimersByTimeAsync(3_600_000); expect([n()[2], said()]).toEqual([at.length, [true]]);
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
  it('it is kept again, the same request with his answer', async () => { await s.go([OLD], YES); expect(f.keep.mock.calls).toEqual([[BODY]]); expect([n(), s.loose('old')]).toEqual([[1, 1, 1, 0], false]); });
  it('the phone keeps nothing: this page sends it at every try, until it is answered', async () => {
    f.keep.mockRejectedValue(new Error('full')); await s.go([OLD], YES); expect(f.post.mock.calls).toEqual([[BODY]]); expect(s.loose('old')).toBe(true);
    await vi.advanceTimersByTimeAsync((cfg.attemptsAtSeconds[1] - cfg.attemptsAtSeconds[0]) * 1000); expect(n()[3]).toBe(2); s.answered('old'); await vi.advanceTimersByTimeAsync(600_000); expect([n()[3], s.loose('old')]).toEqual([2, false]);
  });
  it('answered while his answer was being written: not kept again', async () => { f.mark.mockImplementation(async () => { s.answered('old'); return false; }); await s.go([OLD]); expect([n()[1], n()[3]]).toEqual([0, 0]); });
  it('it had no reference: never a second copy, which could be a second request', async () => { await s.go([{ clientRef: undefined, tappedAt: 1 }]); expect([n()[1], n()[3], said()]).toEqual([0, 0, [true, false]]); });
});
describe('log-out, deletion or wipe', () => {
  it('nothing goes any more, and one held by this page alone is lost', async () => {
    f.mark.mockResolvedValue(false); f.keep.mockRejectedValue(new Error('full')); await s.go([OLD]); expect(s.stop()).toBe(true); expect(said()).toEqual([true, false]);
    await vi.advanceTimersByTimeAsync(600_000); expect(n()[2]).toBe(1); expect([s.stop(), said()]).toEqual([false, [true, false]]);
  });
  it('one of two is held by this page alone: that one is lost', async () => { f.mark.mockImplementation(async (ref: string) => ref !== 'old'); f.keep.mockRejectedValue(new Error('full')); await s.go([OLD, TWO]); expect(s.stop()).toBe(true); });
  it('one on the phone is not lost with the page', async () => { await s.go([OLD]); expect(s.stop()).toBe(false); });
});
it('is his answer in the copy? a fault is no, and too slow is not "gone"', async () => {
  expect([await inTime(Promise.resolve(true)), await inTime(Promise.resolve(false)), await inTime(Promise.reject(new Error('x')))]).toEqual([true, false, false]);
  let got: unknown = 'none'; void inTime(new Promise<boolean>(() => {})).then((v) => { got = v; }); await vi.advanceTimersByTimeAsync(999); expect(got).toBe('none'); await vi.advanceTimersByTimeAsync(1); expect(got).toBe(true);
});
