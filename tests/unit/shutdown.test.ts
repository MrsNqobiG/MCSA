import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/** F42: once a stop has begun, nothing new starts; what is running is waited for. The real server is tested in tests/tier1/clean-shutdown.test.ts. */
describe('a clean stop', () => {
  const exit = vi.fn();
  let signals: Record<string, () => void>;
  let mod: typeof import('../../src/lib/server/shutdown');
  beforeEach(async () => {
    vi.resetModules(); vi.useFakeTimers(); exit.mockReset(); signals = {};
    vi.stubEnv('DEV', false);
    vi.spyOn(process, 'exit').mockImplementation(exit as never);
    const on = process.on.bind(process) as (s: string, f: () => void) => NodeJS.Process;
    vi.spyOn(process, 'on').mockImplementation(((s: string, f: () => void) => { if (!s.startsWith('SIG')) return on(s, f); signals[s] = f; return process; }) as never); // once() goes through on()
    mod = await import('../../src/lib/server/shutdown');
  });
  afterEach(() => { process.removeAllListeners('sveltekit:shutdown' as never); vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers(); });
  const webServerClosed = () => (process.emit as (e: string) => boolean)('sveltekit:shutdown');

  it('no timer and no asked-for job starts after the signal; the running one is finished first', async () => {
    let finish!: () => void;
    const tick = vi.fn(async () => {}), late = vi.fn(async () => {}), ended = vi.fn();
    mod.stopCleanly();
    mod.every(1000, tick);
    mod.whenStopping(ended);
    mod.background(() => new Promise<void>((r) => { finish = r; }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(tick).toHaveBeenCalledTimes(1);
    signals.SIGTERM();
    expect(ended).toHaveBeenCalledTimes(1);
    mod.background(late);
    webServerClosed();
    await vi.advanceTimersByTimeAsync(5000);
    expect([tick.mock.calls.length, late.mock.calls.length]).toEqual([1, 0]);
    expect(exit, 'a job is still running').not.toHaveBeenCalled();
    finish();
    await vi.advanceTimersByTimeAsync(50);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('a job that throws never stops the exit; installing twice changes nothing; a second signal exits at once', async () => {
    mod.stopCleanly();
    const first = signals.SIGTERM;
    mod.stopCleanly();
    expect(signals.SIGTERM).toBe(first);
    mod.background(async () => { throw new Error('x'); });
    signals.SIGTERM();
    expect(exit).not.toHaveBeenCalled();
    signals.SIGTERM();
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('a notification line, even one a last request starts while stopping, is written before the database closes', async () => {
    const done: (() => void)[] = [];
    vi.doMock('../../src/lib/server/db', () => ({ closePools: async () => {}, getPool: () => ({ query: () => new Promise((r) => { done.push(() => r({ rows: [], rowCount: 1 })); }) }) }));
    try {
      vi.resetModules();
      mod = await import('../../src/lib/server/shutdown');
      const { notify, notifyReaction } = await import('../../src/lib/server/notifications');
      mod.stopCleanly();
      void notify('a', 'System', 'x');
      signals.SIGTERM();
      void notifyReaction('p', 'a'); // the last request, still being answered
      webServerClosed();
      await vi.advanceTimersByTimeAsync(5000);
      expect(done).toHaveLength(2);
      expect(exit, 'two lines are still being written').not.toHaveBeenCalled();
      for (const f of done) f();
      await vi.advanceTimersByTimeAsync(50);
      expect(exit).toHaveBeenCalledWith(0);
    } finally { vi.doUnmock('../../src/lib/server/db'); }
  });

  // L788: these two were not waited for, so a man could miss being told of a message when the server restarted
  it.each(['a new message', 'a challenge'])('the notice of %s is written before the database closes', async (what) => {
    const done: (() => void)[] = [];
    vi.doMock('../../src/lib/server/db', () => ({ closePools: async () => {}, getPool: () => ({ query: () => new Promise((r) => { done.push(() => r({ rows: [], rowCount: 1 })); }) }) }));
    try {
      vi.resetModules();
      mod = await import('../../src/lib/server/shutdown');
      const n = await import('../../src/lib/server/notifications');
      mod.stopCleanly();
      void (what === 'a challenge' ? n.notifyRoom(['r'], 'x', 'c', 'challenge', 'a') : n.notifyMessage('a', 't', 'm', { id: 'b', handle: 'x' }));
      signals.SIGTERM();
      webServerClosed();
      await vi.advanceTimersByTimeAsync(5000);
      expect(done).toHaveLength(1);
      expect(exit, 'the notice is still being written').not.toHaveBeenCalled();
      done[0]();
      await vi.advanceTimersByTimeAsync(50);
      expect(exit).toHaveBeenCalledWith(0);
    } finally { vi.doUnmock('../../src/lib/server/db'); }
  });

  it('workDone waits for what is running, and for what that starts', async () => {
    const ends: (() => void)[] = [], over = vi.fn();
    const job = () => new Promise<void>((r) => { ends.push(r); });
    mod.background(async () => { await job(); mod.background(job); });
    void mod.workDone().then(over);
    ends[0]();
    await vi.advanceTimersByTimeAsync(50);
    expect(over).not.toHaveBeenCalled();
    ends[1]();
    await vi.advanceTimersByTimeAsync(50);
    expect(over).toHaveBeenCalledTimes(1);
    await mod.workDone(); // nothing running: at once
  });
});
