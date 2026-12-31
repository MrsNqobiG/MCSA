import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import net from 'node:net';

/**
 * L810: what planted bugs in ratelimit.ts got past every other test. Mostly this process counting alone (no shared store),
 * where the clock can be held still; the last one uses a store that takes the connection and never answers.
 */
describe('the limiter, the edges (Tier 1)', () => {
  let m: typeof import('../../src/lib/server/ratelimit');
  const load = async (env: object) => { vi.resetModules(); vi.doMock('$lib/server/private-env.js', () => ({ env })); m = await import('../../src/lib/server/ratelimit'); };
  const no = async () => ({ ok: false as const }), yes = async () => ({ ok: true as const });
  beforeEach(() => load({}));
  afterEach(() => { vi.useRealTimers(); vi.doUnmock('$lib/server/private-env.js'); });

  it('half of a limit of one is still one: the first attempt is never refused', async () => {
    expect(await m.limited('signup:edge', 1, 60_000)).toBe(false);
    expect(await m.limited('signup:edge', 1, 60_000)).toBe(true);
  });

  it('a check that breaks is not a wrong guess: it is passed on, and all his tries are still there', async () => {
    for (let i = 0; i < 10; i++) await expect(m.guardedAttempt('edge:broken', 3, 60_000, async () => { throw new Error('database away'); })).rejects.toThrow('database away');
    for (let i = 0; i < 3; i++) expect(await m.guardedAttempt('edge:broken', 3, 60_000, no)).toEqual({ limited: false, result: { ok: false } });
    expect(await m.guardedAttempt('edge:broken', 3, 60_000, no)).toEqual({ limited: true });
  });

  it('attempts that are refused are not added to the count', async () => {
    for (let i = 0; i < 9; i++) await m.guardedAttempt('edge:refused', 3, 60_000, no);
    expect(await m.peek('edge:refused')).toBe(3);
  });

  it('a success that ends after its window has closed gives nothing back to the next one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    let end: (() => void) | null = null;
    const slow = m.guardedAttempt('edge:late', 2, 60_000, async () => { await new Promise<void>((r) => { end = r; }); return yes(); });
    await vi.waitFor(() => expect(end).not.toBeNull()); // it is being checked now
    vi.setSystemTime(Date.now() + 61_000);
    await m.guardedAttempt('edge:late', 2, 60_000, no);
    end!(); await slow;
    expect(await m.peek('edge:late')).toBe(1);
  });

  it('when there is no room left to count, other people\'s help requests never make his look like a flood', async () => {
    m._setSketchWidth(1); // everyone shares one place, the worst case
    m._setLocalCap(1);
    await m.count('help-flood:first', 60_000, 50, 'flood');
    for (let i = 0; i < 30; i++) await m.count('help-flood:other' + i, 60_000, 50, 'flood');
    expect(await m.count('help-flood:his', 60_000, 50, 'flood')).toBe(1);
  });

  it('a store that never answers: forty people at once, and only a few wait for it; the others are counted here', async () => {
    const stall = net.createServer(() => {});
    await new Promise<void>((r) => stall.listen(0, '127.0.0.1', () => r()));
    const url = `postgres://x:y@127.0.0.1:${(stall.address() as net.AddressInfo).port}/stall`;
    try {
      await load(new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : k === 'PG_URL_OPERATIONAL' ? url : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER' }));
      const all = Promise.all(Array.from({ length: 40 }, (_, i) => m.count('edge:person' + i, 60_000)));
      await new Promise((r) => setTimeout(r, 20));
      expect(m._poolStats().auth!.waiting).toBeGreaterThan(0);
      expect(m._poolStats().auth!.waiting).toBeLessThanOrEqual(m.MAX_WAITING);
      expect(m._queriesIssued()).toBeLessThan(10);
      expect(await all).toEqual(Array(40).fill(1));
    } finally { stall.close(); }
  });

  it('a save that fails while others wait: the attempts are added together, none is lost', async () => {
    // a store answered by hand, so each answer comes at the exact moment
    const asked: { n: number; answer: () => void; fail: () => void }[] = [];
    vi.doMock('pg', () => ({ default: { Pool: class { waitingCount = 0; on() {}
      query(_sql: string, v: unknown[]) { return new Promise((ok, no) => asked.push({ n: v[2] as number, answer: () => ok({ rows: [{ n: 1, reset_at: 'x' }] }), fail: () => no(new Error('away')) })); } } } }));
    try {
      await load(new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER' }));
      const sent = (n: number) => vi.waitFor(() => expect(asked.map((q) => q.n)).toHaveLength(n));
      const go = () => m.count('edge:together', 60_000);
      const all = [go(), go(), go()]; // one is asked, two wait behind it
      await sent(1);
      asked[0].answer();
      await sent(2);
      expect(asked[1].n).toBe(2); // the two that waited, saved together
      all.push(go(), go()); // meanwhile: one more is asked, one more waits
      await sent(3);
      asked[1].fail(); // the two could not be saved: they join the one that waits
      await new Promise((r) => setTimeout(r, 5));
      asked[2].answer();
      await sent(4);
      expect(asked[3].n).toBe(3);
      asked[3].answer();
      await Promise.all(all);
      expect(m._pendingSize()).toBe(0);
    } finally { vi.doUnmock('pg'); }
  });
});
