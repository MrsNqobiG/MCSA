import { describe, it, expect, vi, beforeEach } from 'vitest';
import type pg from 'pg';

/** A database connection after a fault, and a monitor round that failed: neither may cost the next one anything (L945). Stand-ins, so both ends are seen. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), detect: vi.fn() }));
vi.mock('../../src/lib/server/db', async (real) => ({ ...(await real<object>()), storeConfigured: () => true, getPool: () => ({ connect: async () => ({ query: f.q, release: f.release }) }) }));
vi.mock('../../src/lib/server/monitor-core.js', async (real) => ({ ...(await real<object>()), runDetectors: f.detect }));
import { giveBack } from '../../src/lib/server/db';
import { monitorTick } from '../../src/lib/server/monitor';
import { putBack, recordFailOpen, snapshotAndReset } from '../../src/lib/server/metrics';

beforeEach(() => { f.release.mockReset(); f.detect.mockReset(); f.q.mockReset().mockImplementation(async () => ({ rows: [{ got: true }] })); snapshotAndReset(); });

describe('giving a connection back after a fault', () => {
  const back = async (e: unknown, undone = true) => { f.q.mockImplementation(async () => { if (!undone) throw new Error('gone'); }); await giveBack({ query: f.q, release: f.release } as unknown as pg.PoolClient, e); return [f.q.mock.calls, f.release.mock.calls]; };
  it('undone, then handed on', async () => expect(await back(new Error('a rule was broken'))).toEqual([[['ROLLBACK']], [[]]]));
  it.each([['Query read timeout'], ['canceling statement due to statement TIMEOUT']])('"%s": something may still be running there, so it is closed and nothing more is asked of it', async (m) => expect(await back(new Error(m))).toEqual([[], [[true]]]));
  it('it can not even be undone: closed', async () => expect(await back(new Error('x'), false)).toEqual([[['ROLLBACK']], [[true]]]));
  it('not an error at all: undone as ever', async () => expect(await back('timeout')).toEqual([[['ROLLBACK']], [[]]]));
});

describe('a monitor round that failed', () => {
  it('what it had counted is there for the next one, beside what came in since', async () => {
    recordFailOpen('sweep_failed'); recordFailOpen('sweep_failed');
    f.detect.mockImplementation(async () => { recordFailOpen('sweep_failed'); throw new Error('the monitor store is down'); });
    await expect(monitorTick()).rejects.toThrow('the monitor store is down');
    expect(f.q.mock.calls.map((c) => c[0])).toContain(`SET LOCAL statement_timeout = '4s'`);
    let seen: ReturnType<typeof snapshotAndReset> | undefined; f.detect.mockImplementation(async (o: { metrics: typeof seen }) => { seen = o.metrics; return []; });
    expect(await monitorTick()).toBe(0); expect(seen!.failOpen.sweep_failed).toBe(3);
    await monitorTick(); expect(seen!.failOpen.sweep_failed, 'told once').toBe(0);
  });
  it('it failed before it had counted anything: nothing is made up', async () => {
    recordFailOpen('sweep_failed'); f.q.mockRejectedValue(new Error('down')); await expect(monitorTick()).rejects.toThrow('down'); expect(snapshotAndReset().failOpen.sweep_failed).toBe(1);
  });
  it('every count goes back, each to its own', () => {
    const empty = snapshotAndReset(), some = { ...empty, ticketEndpoint: { ...empty.ticketEndpoint, requests: 5, errors: 2 }, failOpen: Object.fromEntries(Object.keys(empty.failOpen).map((k, i) => [k, i + 1])), load: { ...empty.load, shed: Object.fromEntries(Object.keys(empty.load.shed).map((k, i) => [k, i + 7])) } } as typeof empty;
    putBack(some); putBack(some); const now = snapshotAndReset(), twice = (o: object) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, n * 2]));
    expect([now.ticketEndpoint, now.failOpen, now.load.shed]).toEqual([twice(some.ticketEndpoint), twice(some.failOpen), twice(some.load.shed)]);
  });
});
