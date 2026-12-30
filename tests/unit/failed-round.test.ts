import { describe, it, expect, vi, beforeEach } from 'vitest';
import type pg from 'pg';
import cfg from '../../config/monitor.v0.json';

/** A database connection after a fault, and a monitor round that failed: neither may cost the next one anything (L945). Stand-ins, so both ends are seen. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), detect: vi.fn() }));
const on = vi.hoisted(() => ({ map: false }));
vi.mock('../../src/lib/server/db', async (real) => ({ ...(await real<object>()), storeConfigured: () => true, getPool: () => ({ connect: async () => ({ query: f.q, release: f.release }), query: async () => ({ rows: [{ granted: true, version: 'x', on: on.map, province: 'Gauteng' }] }) }) }));
vi.mock('../../src/lib/server/identity', async (real) => ({ ...(await real<object>()), hasConsent: async () => true }));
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

describe('one monitor round', () => {
  it('one at a time across every server, inside one transaction, with the real settings; a check that fails is written down and counted for the next', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {}), now = new Date('2026-12-28T04:00:00Z'), before = process.env.SMS_SENDER; let got: Record<string, unknown> = {};
    f.detect.mockImplementation(async (o: Record<string, unknown>) => { got = o; (o.onFail as (n: string) => void)('some_check'); await (o.q as (s: string, p: unknown[]) => Promise<unknown>)('SELECT his', [1]); return []; });
    try {
      delete process.env.SMS_SENDER; expect(await monitorTick(now)).toBe(0); expect(got).toMatchObject({ now, cfg, smsOff: true, inTransaction: true });
      expect(f.q.mock.calls.slice(0, 4)).toEqual([['BEGIN'], [expect.stringContaining('pg_try_advisory_xact_lock'), ['mcsa.job.monitor-tick']], [`SET LOCAL statement_timeout = '4s'`], ['SELECT his', [1]]]); expect(f.q.mock.calls.at(-1)).toEqual(['COMMIT']);
      expect(JSON.stringify(said.mock.calls)).toMatch(/detector_failed.*some_check/); expect(snapshotAndReset().failOpen.detector_failed).toBe(1);
      process.env.SMS_SENDER = 'winsms'; await monitorTick(now); expect(got.smsOff).toBe(false);
    } finally { said.mockRestore(); if (before === undefined) delete process.env.SMS_SENDER; else process.env.SMS_SENDER = before; }
  });
  it('another server is at it: nothing is looked at or counted off here', async () => {
    recordFailOpen('sweep_failed'); f.q.mockImplementation(async () => ({ rows: [{ got: false }] })); expect(await monitorTick()).toBe(0); expect(f.detect).not.toHaveBeenCalled(); expect(snapshotAndReset().failOpen.sweep_failed).toBe(1);
  });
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

describe('a slow clinical database: a connection that may still be busy is closed, never handed to the next request for a person', () => {
  it('a check-in, and the map count: closed once after a time-out, handed back once when undone or done', async () => {
    const { storeCheckin } = await import('../../src/lib/server/checkin');
    const given = async (fault: string) => { f.release.mockReset(); f.q.mockReset().mockImplementation(async (sql: string) => { if (/INSERT INTO clinical.checkins/.test(sql)) throw new Error(fault); return { rows: [] }; }); await expect(storeCheckin('a', 'heavy')).rejects.toThrow(fault); return f.release.mock.calls; };
    expect(await given('Query read timeout')).toEqual([[true]]); expect(await given('no such column')).toEqual([[]]);
    const { countOnMap } = await import('../../src/lib/server/majita-map'), said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const count = async (fault?: string) => { f.release.mockReset(); f.q.mockReset().mockImplementation(async (sql: string) => { if (fault && /UPDATE clinical.checkins/.test(sql)) throw new Error(fault); return { rows: [] }; }); on.map = true; try { await countOnMap('a', 'c'); } finally { on.map = false; } return f.release.mock.calls; };
    try { expect(await count('Query read timeout')).toEqual([[true]]); expect(await count('no such column')).toEqual([[]]); expect(await count(), 'counted already, or none of his: nothing more is asked').toEqual([[]]); } finally { said.mockRestore(); }
  });
  it('a housekeeping job, and the check of the audit log: the same', async () => {
    const { runOnce } = await import('../../src/lib/server/run-once'), { _walkForTests } = await import('../../src/lib/server/chain-check');
    const given = async (run: () => Promise<unknown>, at: RegExp, fault: string) => { f.release.mockReset(); f.q.mockReset().mockImplementation(async (sql: string) => { if (at.test(sql)) throw new Error(fault); return { rows: [{ got: true }] }; }); await expect(run()).rejects.toThrow(fault); return f.release.mock.calls; };
    for (const [run, at] of [[() => runOnce('clinical', 'made-up', (c) => c.query('HIS WORK')), /HIS WORK/], [() => _walkForTests(), /verify_chain/]] as const) { expect(await given(run, at, 'Query read timeout')).toEqual([[true]]); expect(await given(run, at, 'no such column')).toEqual([[]]); }
    const { readFileSync } = await import('node:fs'); for (const x of ['run-once', 'chain-check']) expect(readFileSync(`src/lib/server/${x}.ts`, 'utf8')).toContain('await giveBack(client, e)');
  });
  it('every transaction on that store gives its connection back this way (source check)', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((x) => /\.(ts|js)$/.test(x)).map((x) => readFileSync(`src/${x}`, 'utf8')).filter((x) => x.includes("getPool('clinical').connect()"));
    expect(files.length).toBeGreaterThan(2); for (const x of files) { expect(x).toContain('giveBack(client, e)'); expect(x).not.toMatch(/finally \{\s*client\.release/); }
  });
});
