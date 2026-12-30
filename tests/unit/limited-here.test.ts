import { afterEach, expect, it, vi } from 'vitest';

/** L948: the limit on "a request is stuck" reports is counted in this process only: a row in the shared store would hold the second each came. */
const asked = vi.hoisted(() => vi.fn());
vi.mock('pg', () => ({ default: { Pool: class { on() {} query = asked; connect = asked; } } }));
const { limitedHere, _localSize } = await import('../../src/lib/server/ratelimit');
afterEach(() => vi.useRealTimers());

it('as many as the limit, then no more until the time is up; each address on its own; the shared store is never asked', () => {
  vi.useFakeTimers({ now: 1_000_000 }); const one = () => limitedHere('beacon:stuck:198.51.100.1', 3, 60_000), before = _localSize();
  expect([one(), one(), one(), one(), one()]).toEqual([false, false, false, true, true]); expect(limitedHere('beacon:stuck:198.51.100.2', 3, 60_000)).toBe(false);
  vi.setSystemTime(1_000_000 + 60_001); expect(one()).toBe(false); expect(_localSize()).toBeGreaterThan(before); expect(asked).not.toHaveBeenCalled();
});
