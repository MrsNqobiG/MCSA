import { afterEach, describe, it, expect } from 'vitest';
import cfg from '../../config/load-shed.v0.json';
import { decide, loadShedConfig, startLagSampler, lagMeter } from '../../src/lib/server/load-shed.js';

/** L838: the overload meter read 0 when the server was blocked worst (Node's histogram drops the first wait after each reset, and it was reset every second). */
const c = loadShedConfig(cfg), everything = cfg.tiers[2].aboveLagMs, first = cfg.tiers[0].aboveLagMs;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const block = (ms: number) => { const t = performance.now(); while (performance.now() - t < ms); };

describe('the overload meter on a real clock', () => {
  let s: { current: () => number; maxSeen: () => number; stop: () => void } | undefined;
  afterEach(() => { s?.stop(); s = undefined; });

  for (const [busy, free, times] of [[1100, 2, 8], [1100, 25, 8], [1500, 2, 7], [1500, 300, 7], [2500, 2, 5]]) it(`blocked ${busy} ms with ${free} ms free, again and again: every reading says so, and it is back to normal by itself`, { timeout: 40_000 }, async () => {
    s = startLagSampler(cfg.sampleSeconds); await wait(100);
    const read: number[] = [];
    for (let i = 0; i < times; i++) { block(busy); await wait(free); read.push(s!.current()); }
    const steady = read.slice(3); // it takes two bad readings in a row to call it strain
    expect(Math.min(...steady), `read ${read}`).toBeGreaterThan(everything);
    expect(decide('/', 'GET', s!.current(), c)).toBe('everything_else');
    expect(decide('/help', 'GET', s!.current(), c)).toBeNull();
    await expect.poll(() => s!.current(), { timeout: 2500 + busy, interval: 50 }).toBeLessThan(first);
  });

  it('one block of 1.5 s turns nobody away, then or in the seconds after it', { timeout: 15_000 }, async () => {
    s = startLagSampler(cfg.sampleSeconds); await wait(1300); block(1500);
    for (let i = 0; i < 60; i++) { await wait(50); expect(s!.current()).toBeLessThan(first); }
  });
});

describe('the overload meter, wait by wait', () => {
  const run = (gaps: number[]) => { const m = lagMeter(1000); return gaps.map((g) => { m.add(g); return m.current() as number; }); };
  const idle = (seconds: number) => Array<number>(seconds * 50).fill(20);

  it('nothing to do: 20, the time between two looks, as before', () => { expect(run(idle(5)).at(-1)).toBe(20); });
  it('steady strain reads what it is, and every threshold is crossed where the config says', () => {
    for (const [ms, tier] of [[140, null], [160, '/avatars/a1.png'], [410, '/api/feed'], [1010, '/']] as const) { const now = run(Array<number>(40).fill(ms)).at(-1)!; expect(now).toBe(ms); if (tier) expect(decide(tier, 'GET', now, c)).not.toBeNull(); else expect(decide('/avatars/a1.png', 'GET', now, c)).toBeNull(); }
  });
  it('a machine that slept or was paused, for a second or an hour, is not strain', () => {
    for (const ms of [1500, 30_000, 3_600_000]) expect(Math.max(...run([...idle(3), ms, ...idle(5)])), `${ms}`).toBeLessThan(first);
  });
  it('one hiccup, wherever in the second it falls, is not strain', () => {
    for (const ms of [300, 900, 2000]) for (let at = 100; at < 150; at++) expect(Math.max(...run([...idle(at).slice(0, at), ms, ...idle(4)])), `${ms} after ${at} looks`).toBeLessThan(first);
  });
  it('back to normal within two readings of the last long wait', () => {
    const read = run([...Array<number>(5).fill(3000), ...idle(2)]); expect(read[4]).toBe(3000); expect(read.at(-1)).toBe(20);
  });
});
