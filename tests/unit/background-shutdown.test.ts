import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * L927b (gate): the shutdown behaviours themselves — the child-process test (tests/tier1/graceful-shutdown.test.ts)
 * only proves the process exits; it never has a tick in flight. Here, with the pools mocked and fake timers:
 *   - a running tick is awaited before the pools close; a hung one for exactly SHUTDOWN_TICK_WAIT_MS, then they close;
 *   - no tick starts after shutdown began, timed or tracked (the Tier-1 "alert now" tick goes through track());
 *   - a tick that rejects does not stop the pools closing; a second shutdown call does nothing.
 */
const order: string[] = [];
let poolsHang = false;
vi.mock('../../src/lib/server/db', () => ({ endPools: vi.fn(async () => { if (poolsHang) return new Promise(() => {}); order.push('endPools'); }) }));
vi.mock('../../src/lib/server/ratelimit', () => ({ endLimiterPools: vi.fn(async () => { order.push('endLimiterPools'); }) }));
vi.mock('../../src/lib/server/log', () => ({ log: { info: vi.fn(), error: vi.fn() } }));

type Mod = typeof import('../../src/lib/server/background');
let bg: Mod;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  order.length = 0;
  poolsHang = false;
  bg = await import('../../src/lib/server/background');
});
afterEach(() => { vi.useRealTimers(); });

const later = (ms: number, tag: string) => () => new Promise<void>((r) => setTimeout(() => { order.push(tag); r(); }, ms));

describe('background shutdown (L927b)', () => {
  it('a tick running at shutdown finishes BEFORE the pools close', async () => {
    bg.track(later(3_000, 'tick done'));
    const done = bg.shutdownBackground('SIGTERM');
    await vi.advanceTimersByTimeAsync(3_000);
    await done;
    expect(order).toEqual(['tick done', 'endPools', 'endLimiterPools']);
  });

  it('a TIMED tick (every) running at shutdown is awaited too, not only a tracked one', async () => {
    bg.every(100, later(3_000, 'timed tick done'));
    await vi.advanceTimersByTimeAsync(100);
    const done = bg.shutdownBackground('SIGTERM');
    await vi.advanceTimersByTimeAsync(3_000);
    await done;
    expect(order).toEqual(['timed tick done', 'endPools', 'endLimiterPools']);
  });

  it('a hung tick is waited for SHUTDOWN_TICK_WAIT_MS exactly, then the pools close anyway', async () => {
    bg.track(() => new Promise(() => {}));
    let finished = false;
    const done = bg.shutdownBackground('SIGTERM').then(() => { finished = true; });
    await vi.advanceTimersByTimeAsync(bg.SHUTDOWN_TICK_WAIT_MS - 1);
    expect(finished).toBe(false);
    expect(order).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(order).toEqual(['endPools', 'endLimiterPools']);
  });

  it('no tick starts once shutdown has begun: neither a timed one nor a tracked one', async () => {
    const job = vi.fn(async () => {});
    bg.every(1_000, job);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(job).toHaveBeenCalledTimes(1);
    await bg.shutdownBackground('SIGTERM');
    const tracked = vi.fn(async () => {});
    bg.track(tracked);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(job).toHaveBeenCalledTimes(1);
    expect(tracked).not.toHaveBeenCalled();
    expect(bg._backgroundState()).toMatchObject({ stopping: true, inflight: 0 });
  });

  it('L927c: pools that cannot close (a tick still holds a client) are given SHUTDOWN_POOL_WAIT_MS, then shutdown reports it must exit', async () => {
    poolsHang = true;
    let result: boolean | undefined;
    const done = bg.shutdownBackground('SIGTERM').then((r) => { result = r; });
    await vi.advanceTimersByTimeAsync(bg.SHUTDOWN_POOL_WAIT_MS - 1);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(result, 'false: the listener then exits the process').toBe(false);
    expect(bg.isStopping()).toBe(true);
  });

  it('L928c: shutdownAndExit exits the process when the pools hang, and not when they close', async () => {
    poolsHang = true;
    const exit = vi.fn();
    const done = bg.shutdownAndExit('SIGTERM', exit);
    await vi.advanceTimersByTimeAsync(bg.SHUTDOWN_POOL_WAIT_MS);
    await done;
    expect(exit, 'a forced exit is not reported as a clean stop').toHaveBeenCalledWith(1);
    vi.resetModules(); poolsHang = false;
    const fresh = await import('../../src/lib/server/background');
    const exit2 = vi.fn();
    await fresh.shutdownAndExit('SIGTERM', exit2);
    expect(exit2).not.toHaveBeenCalled();
  });

  it("L928d: adapter-node's 'sveltekit:shutdown' event is wired to shutdownAndExit (hung pools: the process exits 1)", async () => {
    poolsHang = true;
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    try {
      process.emit('sveltekit:shutdown' as 'beforeExit', 'SIGTERM' as unknown as number);
      await vi.advanceTimersByTimeAsync(bg.SHUTDOWN_POOL_WAIT_MS);
      expect(exit).toHaveBeenCalledWith(1);
      expect(bg.isStopping()).toBe(true);
    } finally { exit.mockRestore(); }
  });

  it('L928e: the test-only stop switch refuses in production (it would silence every tick, the Tier-1 outbox included)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      expect(() => bg._setStoppingForTest(true)).toThrow(/for tests only/);
      expect(bg.isStopping()).toBe(false);
    } finally { vi.unstubAllEnvs(); }
    bg._setStoppingForTest(true);
    expect(bg.isStopping()).toBe(true);
  });

  it('a clean shutdown reports true (the listener does not force an exit)', async () => {
    expect(await bg.shutdownBackground('SIGTERM')).toBe(true);
  });

  it('a tick that rejects does not stop the pools closing; a second call is a no-op', async () => {
    bg.track(() => Promise.reject(new Error('boom')));
    await bg.shutdownBackground('SIGTERM');
    await bg.shutdownBackground('SIGINT');
    expect(order).toEqual(['endPools', 'endLimiterPools']);
  });

  it('the Tier-1 "alert now" tick is tracked (alert-outbox.ts requestTick goes through track)', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/lib/server/alert-outbox.ts', 'utf8');
    expect(src).toMatch(/track\(\(\) => outboxTick\(\)/);
    expect(src, 'no fire-and-forget tick left').not.toMatch(/void outboxTick\(/);
  });
});
