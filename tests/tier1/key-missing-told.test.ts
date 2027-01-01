import { describe, it, expect, vi, afterEach } from 'vitest';

/** L942: a server that can't read stored words says so once it is up, not when a man is waiting, and goes on asking until it can. The real start-up work. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 key-missing-told SKIPPED: database not configured. Not closable on a skip.');
const keys = vi.hoisted(() => ({ keyProblems: vi.fn() }));
vi.mock('../../src/lib/server/field-reseal', () => keys);
// the other timed jobs are not this file's: its made-up key faults must never reach the real monitor's incidents, and nothing else runs on a clock moved by hand
const jobs = vi.hoisted(() => ({ ran: [] as string[], quiet: (...names: string[]) => async (real: () => Promise<object>) => ({ ...(await real()), ...Object.fromEntries(names.map((n) => [n, async () => { jobs.ran.push(n); return 0; }])) }) }));
vi.mock('../../src/lib/server/monitor', jobs.quiet('monitorTick'));
vi.mock('../../src/lib/server/rights', jobs.quiet('purgeDueDeletions'));
vi.mock('../../src/lib/server/one-post', jobs.quiet('wipeDeletedPosts', 'retryPresort'));
vi.mock('../../src/lib/server/triage', jobs.quiet('sweepTimeouts'));
vi.mock('../../src/lib/server/alert-outbox', jobs.quiet('outboxTick'));
vi.mock('../../src/lib/server/audit-queue', jobs.quiet('drainAuditQueue'));
vi.mock('$lib/server/shoutouts', jobs.quiet('sweepShoutouts'));
vi.mock('$lib/server/booking-followups', jobs.quiet('closeGroups', 'sweepReminders'));
vi.mock('$lib/server/talk', jobs.quiet('sweepTalk'));
vi.mock('$lib/server/goodbye', jobs.quiet('sweepGoodbyes'));
vi.mock('$lib/server/challenges', jobs.quiet('settle'));
vi.mock('../../src/lib/server/ratelimit', jobs.quiet('purgeRateBuckets'));

afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); vi.useRealTimers(); });
type Found = { missing: number[]; wrong: number[]; oldFormat: boolean; unchecked: number; badEntries: number; noKey: boolean; unread?: string[] };
/** where each fault was seen: a column of its own per kind; a check that could not ask names them all, unless the test says which */
const full = (a: Found) => ({ ...a, unread: a.unread ?? (a.unchecked ? ['m', 'w', 'o'] : []), seenIn: { missing: a.missing.length || a.noKey ? ['m'] : [], wrong: a.wrong.length ? ['w'] : [], oldFormat: a.oldFormat ? ['o'] : [] } });
const stopping = vi.hoisted(() => ({ now: false }));
vi.mock('../../src/lib/server/shutdown', async (real) => ({ ...(await real<object>()), isStopping: () => stopping.now }));
const FINE: Found = { missing: [], wrong: [], oldFormat: false, unchecked: 0, badEntries: 0, noKey: false }, MINUTES = 5 * 60_000;

describe.skipIf(!HAVE_DB)('a key that stored words need is not on this server (Tier 1)', () => {
  const start = async (...answers: (Found | Error)[]) => {
    vi.useFakeTimers({ toFake: ['setInterval'] });
    keys.keyProblems.mockReset().mockImplementation(async () => { const a = answers.length > 1 ? answers.shift()! : answers[0]; if (a instanceof Error) throw a; return full(a); });
    const said: string[] = [];
    for (const l of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, l).mockImplementation((...a) => { said.push(a.join(' ')); });
    const { handle } = await import('../../src/hooks.server'), metrics = await import('../../src/lib/server/metrics'), { runDetectors } = await import('../../src/lib/server/monitor-core.js');
    metrics.snapshotAndReset();
    const url = new URL('http://localhost/tools');
    const go = () => (handle as unknown as (a: unknown) => Promise<Response>)({ event: { url, locals: {}, route: { id: null }, cookies: { get: () => undefined }, request: new Request(url) }, resolve: async () => new Response('page') });
    const status = (await go()).status; await go();
    const settle = async (n: number) => { await vi.waitFor(() => expect(keys.keyProblems).toHaveBeenCalledTimes(n)); await new Promise((r) => setTimeout(r, 20)); };
    await settle(1);
    const seen = async () => {
      const snap = metrics.snapshotAndReset();
      const alerts = await runDetectors({ q: async () => ({ rows: [] }), now: new Date(), cfg: (await import('../../config/monitor.v0.json')).default, metrics: snap, only: ['field_keys', 'background_failures'] } as never);
      for (const a of alerts.filter((x: { detector: string }) => x.detector === 'field_keys')) expect([a.class, a.severity], 'it opens an incident, at the level that asks for a person').toEqual(['net-health', 'page']);
      return alerts.map((a: { detector: string; class: string; severity: string; summary: object }) => [a.detector, Object.fromEntries(Object.entries(a.summary).filter(([, n]) => n !== 0))]);
    };
    return { status, seen, later: async (n: number, ticks = 1) => { vi.advanceTimersByTime(ticks * MINUTES); await settle(n); }, said: () => said.filter((l) => l.includes('field_key')).join('\n') };
  };
  it('a key is missing, another is wrong, old values can\'t be read: the monitor says how many, again and again until all is right; no key id in the log', async () => {
    const r = await start({ ...FINE, missing: [77, 78], wrong: [79], oldFormat: true }, { ...FINE, wrong: [79] }, FINE);
    expect([r.status, await r.seen(), await r.seen()]).toEqual([200, ...Array(2).fill([['field_keys', { keysMissing: 2, keysWrong: 1, oldFormatUnreadable: 1 }]])]);
    await r.later(2); expect(await r.seen()).toEqual([['field_keys', { keysWrong: 1 }]]);
    await r.later(3); expect(await r.seen()).toEqual([]);
    vi.advanceTimersByTime(11 * MINUTES); expect(keys.keyProblems, 'all is right: it rests for an hour').toHaveBeenCalledTimes(3);
    expect(r.said()).toContain('field_keys_not_right'); expect(r.said().replace(/"(at|t|time|ts)":"[^"]*"/g, '')).not.toMatch(/7[789]/);
  });
  it('two faults at the same time never cancel each other out', async () => {
    const r = await start({ ...FINE, missing: [77], wrong: [79] }, { ...FINE, missing: [77], oldFormat: true }, { ...FINE, wrong: [79], oldFormat: true }, FINE);
    for (const [n, says] of [[2, { keysMissing: 1, keysWrong: 1 }], [3, { keysMissing: 1, oldFormatUnreadable: 1 }], [4, { keysWrong: 1, oldFormatUnreadable: 1 }]] as const) {
      expect(await r.seen()).toEqual([['field_keys', says]]);
      await r.later(n);
    }
    expect(await r.seen()).toEqual([]);
  });
  it('every key is there: nothing is said', async () => {
    const r = await start(FINE);
    expect([await r.seen(), r.said()]).toEqual([[], '']);
  });
  it('another server starts to write under a key this one lacks: found within the hour, and gone when it is right again', async () => {
    const r = await start(FINE, { ...FINE, missing: [77] }, FINE);
    expect(await r.seen()).toEqual([]);
    vi.advanceTimersByTime(11 * MINUTES); await r.later(2);
    expect(await r.seen()).toEqual([['field_keys', { keysMissing: 1 }]]);
    await r.later(3); expect(await r.seen()).toEqual([]);
  });
  it('no key at all is a missing key; a part that could not be asked is counted, and clears nothing found before', async () => {
    for (const [found, says] of [[{ noKey: true }, { keysMissing: 1 }], [{ missing: [77], wrong: [79], oldFormat: true }, { keysMissing: 1, keysWrong: 1, oldFormatUnreadable: 1 }]] as const) {
      vi.resetModules(); const r = await start({ ...FINE, ...found } as Found, { ...FINE, unchecked: 2 }, FINE);
      expect(await r.seen()).toEqual([['field_keys', says]]);
      await r.later(2);
      expect((await r.seen()).sort(), 'every kind of fault stands until it is asked again in full').toEqual([['background_failures', { fieldKeyChecksFailed: 1 }], ['field_keys', says]]);
      await r.later(3); expect(await r.seen()).toEqual([]);
    }
  });
  it('a fault that was put right is over although another column can not be read; one whose own column can not be read stands, however often', async () => {
    const bad = { ...FINE, missing: [77], wrong: [79] }, r = await start(bad, { ...FINE, unchecked: 1, unread: ['w'] }, { ...FINE, unchecked: 1, unread: ['w'] }, { ...FINE, unchecked: 1, unread: ['m'] });
    expect(await r.seen()).toEqual([['field_keys', { keysMissing: 1, keysWrong: 1 }]]);
    for (const n of [2, 3]) { await r.later(n); expect(await r.seen()).toContainEqual(['field_keys', { keysWrong: 1 }]); }
    await r.later(4); expect((await r.seen()).map((a) => a[0])).toEqual(['background_failures']);
  });
  it('a wrong entry in the list of lost values never keeps an old fault alive', async () => {
    const r = await start({ ...FINE, wrong: [79], badEntries: 1 }, { ...FINE, badEntries: 1 });
    expect((await r.seen()).map((a) => a[0]).sort()).toEqual(['background_failures', 'field_keys']);
    await r.later(2); expect(await r.seen(), 'the value was put right; only the list is still wrong').toEqual([['background_failures', { fieldKeyChecksFailed: 1 }]]);
  });
  it('the server is stopping: a check cut short is no failure and changes no count', async () => {
    const r = await start({ ...FINE, wrong: [79] }, { ...FINE, unchecked: 5 }, new Error('closed'));
    expect(await r.seen()).toEqual([['field_keys', { keysWrong: 1 }]]);
    const said = r.said(), { stop } = keys.keyProblems.mock.calls[0][1]; expect(stop(), 'the check is given the server\'s own stop').toBe(false); stopping.now = true;
    try { expect(stop()).toBe(true); await r.later(2); await r.later(3, 3); expect([await r.seen(), r.said()]).toEqual([[['field_keys', { keysWrong: 1 }]], said]); } finally { stopping.now = false; }
  });
  it('every timed job but the key check is a stand-in here', async () => {
    const hooks = (await import('node:fs')).readFileSync('src/hooks.server.ts', 'utf8'), body = hooks.slice(hooks.indexOf('function initOnce'), hooks.indexOf('initialised = true'));
    const real = [...body.matchAll(/(\w+)\(\)\.catch\(/g)].map((m) => m[1]).filter((n) => n !== 'ensureRooms').sort();
    jobs.ran.length = 0; await start(FINE); vi.advanceTimersByTime(65 * 60_000);
    expect([...new Set(jobs.ran)].sort()).toEqual(real);
  });
  it('none of this reaches the real monitor', async () => {
    const { Client } = (await import('pg')).default, c = new Client({ connectionString: process.env.PG_URL_MONITOR }); await c.connect();
    const open = async () => (await c.query(`SELECT count(*)::int AS n FROM monitor.incidents WHERE detector = 'field_keys'`)).rows[0].n;
    try { jobs.ran.length = 0; const before = await open(), r = await start({ ...FINE, missing: [77] }); await r.later(2); expect([await open(), jobs.ran.includes('monitorTick')]).toEqual([before, true]); } finally { await c.end(); }
  });
  it('the check can not run: the page still opens, the monitor counts it, and it is tried again', async () => {
    const r = await start(new Error('down'), { ...FINE, missing: [77] });
    expect([r.status, await r.seen(), r.said().includes('field_key_check_failed')]).toEqual([200, [['background_failures', { fieldKeyChecksFailed: 1 }]], true]);
    vi.advanceTimersByTime(2 * MINUTES); await new Promise((d) => setTimeout(d, 20)); expect(keys.keyProblems, 'a database that did not answer is not asked again at once').toHaveBeenCalledTimes(1);
    await r.later(2); expect(await r.seen()).toEqual([['field_keys', { keysMissing: 1 }]]);
  });
});
