import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
import { runDetectors, USUAL_LIMIT } from '../../src/lib/server/monitor-core.js';

/**
 * LF2 (resilience addendum v1) — the background fail-open paths that were counted but not watched:
 * a failed timeout sweep, a failed s24 deletion purge, a failed audit-queue drain, a failed room
 * bootstrap. The investigative detector reads the in-process counters only — numbers, never an
 * event — and a quiet window fires nothing. No database: the detector never queries one.
 */
const metrics = (failOpen: Record<string, number>) => ({ ticketEndpoint: { calls: 0, errors: 0 }, failOpen, auditQueue: {} });
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };

describe('background_failures (LF2)', () => {
  it('fires from the counters alone, with counts only', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'],
      metrics: metrics({ sweep_failed: 2, deletion_sweep_failed: 1, audit_drain_failed: 0, ensure_rooms_failed: 0, audit_write_failed: 0 }) });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'background_failures', class: 'investigative', severity: 'review' });
    expect(alerts[0].summary).toEqual({ sweepFailures: 2, deletionSweepFailures: 1, auditDrainFailures: 0, roomBootstrapFailures: 0, dbConnectionsDropped: 0, limiterLocalFallbacks: 0, rateBucketPurgeFailures: 0, decryptGuardBlind: 0, expertPagePartFailures: 0, sessionLookupFailures: 0, sessionAnswerFailures: 0, signOutFailures: 0, detectorFailures: 0, monitorTickFailures: 0, pressesNotNoted: 0, yesesNotNoted: 0 }); // L62, L95, L96 add three; L352 adds the blind decryption guard (counts only)
    expect(Object.values(alerts[0].summary).every((v) => typeof v === 'number')).toBe(true);
  });

  it('L352: a blind decryption guard alone, past the threshold, fires it (a person must see that reads went uncounted)', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ decrypt_guard_unavailable: 50 }) });
    expect(alerts).toHaveLength(1);
    expect((alerts[0].summary as Record<string, number>).decryptGuardBlind).toBe(50);
  });

  it.each([['press_not_noted', 'pressesNotNoted'], ['yes_not_noted', 'yesesNotNoted'], ['monitor_tick_failed', 'monitorTickFailures'], ['sweep_failed', 'sweepFailures'], ['deletion_sweep_failed', 'deletionSweepFailures'], ['audit_drain_failed', 'auditDrainFailures'], ['ensure_rooms_failed', 'roomBootstrapFailures'], ['db_connection_dropped', 'dbConnectionsDropped'], ['limiter_local_fallback', 'limiterLocalFallbacks'], ['rate_bucket_purge_failed', 'rateBucketPurgeFailures'], ['decrypt_guard_unavailable', 'decryptGuardBlind'], ['expert_page_part_failed', 'expertPagePartFailures'], ['session_lookup_failed', 'sessionLookupFailures'], ['session_answer_failed', 'sessionAnswerFailures'], ['sign_out_failed', 'signOutFailures'], ['detector_failed', 'detectorFailures']])('%s alone is enough, and is shown under its own name only', async (counter, name) => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ [counter]: 50 }) });
    expect(Object.entries(alerts[0].summary).filter(([, n]) => n !== 0)).toEqual([[name, 50]]);
  });

  it('a quiet window fires nothing; missing counters fire nothing', async () => {
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ sweep_failed: 0 }) })).toEqual([]);
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: undefined })).toEqual([]);
  });

  it('the waiting list that an expert could not see pages by itself; nothing else does it, and a quiet window says nothing', async () => {
    const run = (failOpen?: object) => runDetectors({ q, now: new Date(), cfg, only: ['expert_queue_unreadable'], metrics: failOpen && metrics(failOpen as Record<string, number>) });
    expect(await run({ expert_queue_failed: 1 })).toEqual([{ detector: 'expert_queue_unreadable', class: 'net-health', severity: 'page', summary: { expertQueueFailures: 1 } }]);
    for (const quiet of [{ expert_queue_failed: 0, expert_page_part_failed: 9 }, {}, undefined]) expect(await run(quiet)).toEqual([]);
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ expert_queue_failed: 5 }) }), 'and it is not said twice').toEqual([]);
  });
});

describe('one detector that cannot run does not silence the rest', () => {
  /** `kept`: what the database holds of the rounds that failed, whichever server ran them */
  const down = (stop: string, kept = new Map<string, number>()) => { const did: string[] = []; return { did, q: async (sql: string, p?: unknown[]) => { if (/baselines/.test(sql)) { did.push(p ? 'write' : 'read'); if (p) kept.set(p[0] as string, p[1] as number); return { rows: [...kept].filter(([, n]) => n > 0).map(([detector, n]) => ({ detector, n })) }; } did.push(sql.trim().split(/\s+/).slice(0, 3).join(' ')); if (sql.includes(stop)) throw new Error('down'); return { rows: sql.includes('primary_n') ? [{ primary_n: 0, backup_n: 0 }] : [{ n: 0 }] }; } }; };
  const only = ['alerts_undelivered', 'roster_empty'];
  it("in the server's tick: it is undone alone, named, and the next one still alerts", async () => {
    const failed: string[] = [], { q, did } = down('alert_outbox');
    const alerts = await runDetectors({ q, now: new Date(), cfg, only, inTransaction: true, onFail: (n: string) => failed.push(n) });
    expect([failed, alerts.map((a: { detector: string }) => a.detector)]).toEqual([['alerts_undelivered'], ['roster_empty']]);
    expect(did.filter((d) => /SAVEPOINT/.test(d))).toEqual(['SAVEPOINT detector', 'ROLLBACK TO SAVEPOINT', 'SAVEPOINT detector', 'RELEASE SAVEPOINT detector']);
  });
  it('blind twice in a row: an incident of its own that names it, on every round until it runs again; one bad round is not said', async () => {
    const blind = new Map<string, number>(), rounds: string[] = [];
    const round = async (stop: string) => { const { q, did } = down(stop, blind); const a = await runDetectors({ q, now: new Date(), cfg, only, inTransaction: true }); rounds.push(JSON.stringify(a.filter((x: { detector: string }) => x.detector === 'detector_blind'))); return did; };
    const said = JSON.stringify([{ detector: 'detector_blind', class: 'net-health', severity: 'page', summary: { blindDetectors: ['alerts_undelivered'] } }]);
    await round('alert_outbox'); const did = await round('alert_outbox'); await round('alert_outbox'); await round('nothing fails'); await round('alert_outbox');
    expect(rounds).toEqual(['[]', said, said, '[]', '[]']);
    expect(did.indexOf('write'), 'the count is written after the undoing too').toBeGreaterThan(did.indexOf('ROLLBACK TO SAVEPOINT')); expect(blind.get('alerts_undelivered')).toBe(1);
    expect(did.at(-1), 'written after the failed part was undone, or it would be undone with it').toBe('INSERT INTO monitor.alerts');
  });
  it('a detector that was blind and has since been taken out is not said to be blind for ever', async () => {
    const blind = new Map([['gone_from_the_code', 9], ['alerts_undelivered', 9]]), { q } = down('nothing at all', blind), { alerts_undelivered: _a, ...rest } = cfg.detectors;
    expect((await runDetectors({ q, now: new Date(), cfg: { ...cfg, detectors: rest }, only, inTransaction: true })).filter((x: { detector: string }) => x.detector === 'detector_blind')).toEqual([]);
  });
  it('a detector that is not in the settings is passed over; without the settings for blindness nothing is said of it', async () => {
    const blind = new Map([['alerts_undelivered', 5]]), { q, did } = down('alert_outbox', blind), { detector_blind: _b, roster_empty: _r, ...rest } = cfg.detectors;
    expect(await runDetectors({ q, now: new Date(), cfg: { ...cfg, detectors: rest }, only, inTransaction: true })).toEqual([]); expect(did.some((d) => d.startsWith('INSERT'))).toBe(false); expect(blind.get('alerts_undelivered')).toBe(6);
  });
  it('what is written is what is raised: the time, the check, its class and its counts', async () => {
    const wrote: unknown[] = [], now = new Date(), blind = new Map([['alerts_undelivered', 1]]), { q } = down('alert_outbox', blind);
    const a = await runDetectors({ q: async (sql: string, p?: unknown[]) => { if (/^INSERT INTO monitor\.alerts/.test(sql)) wrote.push(p); return q(sql, p); }, now, cfg, only, inTransaction: true });
    expect(wrote).toEqual(a.map((x: { detector: string; class: string; severity: string; summary: unknown }) => [now, x.detector, x.class, x.severity, JSON.stringify(x.summary)])); expect(wrote).toHaveLength(2);
  });
  it('the walk of the whole log gets longer than the rest, still under the 8 seconds of the pool, and the next one is back to the usual', async () => {
    const asked: string[] = [], q = async (sql: string) => { asked.push(sql); return { rows: [{ broken: null }] }; };
    await runDetectors({ q, now: new Date(), cfg, only: ['audit_chain_broken'], inTransaction: true });
    expect(asked.filter((s) => /statement_timeout/.test(s))).toEqual(["SET LOCAL statement_timeout = '7s'", USUAL_LIMIT]); expect(USUAL_LIMIT).toContain("'4s'");
    asked.length = 0; await runDetectors({ q, now: new Date(), cfg, only: ['audit_chain_broken'] }); expect(asked.some((s) => /statement_timeout/.test(s))).toBe(false);
  });
  it('nobody listening for the name: still no fault', async () => {
    expect(await runDetectors({ q: down('alert_outbox').q, now: new Date(), cfg, only, inTransaction: true })).toHaveLength(1);
  });
  it('the connection itself is gone: the tick fails, and is counted as such', async () => {
    const gone = async (sql: string) => { if (!/^SAVEPOINT/.test(sql)) throw new Error('gone'); return { rows: [] }; };
    await expect(runDetectors({ q: gone, now: new Date(), cfg, only, inTransaction: true })).rejects.toThrow('gone');
  });
  it('a measurement run (no transaction) still fails loudly, and sets no savepoint', async () => {
    const { q, did } = down('alert_outbox');
    await expect(runDetectors({ q, now: new Date(), cfg, only })).rejects.toThrow('down');
    expect(did.some((d) => d.includes('SAVEPOINT'))).toBe(false);
  });
});

describe('phones that could not check the help card for a newer one', () => {
  const rows = (n: number) => async (sql: string, p?: unknown[]) => { if (/^INSERT/.test(sql)) return { rows: [] }; expect(p![2]).toEqual(['help_refresh_failed']); return { rows: [{ event: 'help_refresh_failed', device_class: 'android', n: n - 1 }, { event: 'help_refresh_failed', device_class: 'ios', n: 1 }] }; };
  it('a few are ordinary; ten in a quarter of an hour are worth a look, and never a page', async () => {
    const c = cfg.detectors.help_card_not_refreshed;
    expect([c.class, c.severity, c.threshold]).toEqual(['investigative', 'review', 10]);
    expect(cfg.detectors.help_path_client_failure.events, 'the paging one does not count them').toEqual(['sw_install_failed', 'help_fetch_failed']);
    expect(await runDetectors({ q: rows(9), now: new Date(), cfg, only: ['help_card_not_refreshed'] })).toEqual([]);
    expect((await runDetectors({ q: rows(10), now: new Date(), cfg, only: ['help_card_not_refreshed'] }))[0].summary).toEqual({ failures: [{ event: 'help_refresh_failed', deviceClass: 'android', n: 9 }, { event: 'help_refresh_failed', deviceClass: 'ios', n: 1 }], windowSeconds: 900 });
  });
});

describe('the server is turning visits away to stay up', () => {
  const run = async (name: string, load?: object) => (await runDetectors({ q, now: new Date(), cfg, only: [name], metrics: load as never })).map((a) => a.summary);
  const at = (shed: object, eventLoopLagMs?: number) => ({ load: { shed, eventLoopLagMs } });
  const few = cfg.detectors.load_shedding.threshold, some = cfg.detectors.app_shed.threshold;
  it('art and the feed: both are counted together, and each is named', async () => {
    expect(await run('load_shedding', at({ decorative: few - 1, feed_reactions: 1 }, 70))).toEqual([{ shedDecorative: few - 1, shedFeedReactions: 1, eventLoopLagMs: 70 }]);
    expect(await run('load_shedding', at({ decorative: few }))).toEqual([{ shedDecorative: few, shedFeedReactions: 0, eventLoopLagMs: 0 }]);
    expect(await run('load_shedding', at({ feed_reactions: few }))).toEqual([{ shedDecorative: 0, shedFeedReactions: few, eventLoopLagMs: 0 }]);
    expect(await run('load_shedding', at({ decorative: few - 1, everything_else: 99_999 }))).toEqual([]);
  });
  it('the app itself: said apart, since men could not open it', async () => {
    expect(await run('app_shed', at({ everything_else: some, decorative: 99_999 }, 90))).toEqual([{ shedEverythingElse: some, eventLoopLagMs: 90 }]);
    expect(await run('app_shed', at({ everything_else: some }))).toEqual([{ shedEverythingElse: some, eventLoopLagMs: 0 }]);
    expect(await run('app_shed', at({ everything_else: some - 1, decorative: 99_999 }))).toEqual([]);
    expect(await run('app_shed', at({ decorative: 99_999 }))).toEqual([]);
  });
  it('with no figures at all there is nothing to say, and no fault', async () => {
    for (const name of ['load_shedding', 'app_shed', 'expert_queue_unreadable', 'background_failures']) for (const none of [undefined, {}, { load: {} }]) expect(await run(name, none), name).toEqual([]);
  });
});

describe('what phones say about the help card, counted per event and kind of phone', () => {
  const said = [{ event: 'x', device_class: 'android', n: 2 }, { event: 'y', device_class: 'ios', n: 1 }], now = new Date();
  const look = async (name: 'help_path_client_failure' | 'help_card_not_refreshed', rows: object[], own: object = {}) => {
    const asked: unknown[] = [], c = { ...cfg.detectors[name], ...own };
    const got = await runDetectors({ q: async (sql: string, params: unknown[]) => { if (/^INSERT INTO monitor\.alerts/.test(sql)) return { rows: [] }; asked.push(params); expect(sql).toContain('analytics.events'); return { rows }; }, now, cfg: { ...cfg, detectors: { ...cfg.detectors, [name]: c } }, only: [name] });
    expect(asked).toEqual([[now, c.windowSeconds, c.events]]); return got.map((a: { summary: unknown }) => a.summary);
  };
  it.each(['help_path_client_failure', 'help_card_not_refreshed'] as const)('%s: from its threshold on, all kinds together', async (name) => {
    const all = [{ failures: [{ event: 'x', deviceClass: 'android', n: 2 }, { event: 'y', deviceClass: 'ios', n: 1 }], windowSeconds: cfg.detectors[name].windowSeconds }];
    expect(await look(name, said, { threshold: 3 })).toEqual(all); expect(await look(name, said, { threshold: 4 })).toEqual([]);
    expect(await look(name, said, { threshold: undefined }), 'none set: one is enough').toEqual(all); expect(await look(name, [], { threshold: undefined })).toEqual([]);
  });
});

it('every place that swallows an error has its counter, and each of these is either in this alert or has one of its own', async () => {
  const { snapshotAndReset } = await import('../../src/lib/server/metrics'), names = Object.keys(snapshotAndReset().failOpen);
  expect(names).toEqual(['audit_write_failed', 'audit_store_unavailable', 'sweep_failed', 'deletion_sweep_failed', 'monitor_tick_failed', 'ensure_rooms_failed', 'audit_drain_failed', 'db_connection_dropped', 'limiter_local_fallback', 'rate_bucket_purge_failed',
    'decrypt_guard_unavailable', 'expert_queue_failed', 'expert_page_part_failed', 'session_lookup_failed', 'session_answer_failed', 'sign_out_failed', 'detector_failed', 'press_not_noted', 'yes_not_noted']);
  const silent: string[] = [];
  for (const k of names) if (!(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures', 'expert_queue_unreadable'], metrics: metrics({ [k]: 1000 }) })).length) silent.push(k);
  expect(silent, 'these two have the audit detector').toEqual(['audit_write_failed', 'audit_store_unavailable']);
});
