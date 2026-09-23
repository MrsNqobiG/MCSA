import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/** AD2 — shedding is reported to the monitor as counts per tier; the app-shed tier is net-health. No database. */
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('must not read the database'); return { rows: [] }; };
const metrics = (shed: Record<string, number>, lag = 0) => ({ ticketEndpoint: { requests: 0, errors: 0 }, failOpen: {}, auditQueue: {}, load: { eventLoopLagMs: lag, maxLagMs: lag, shed } });
const only = ['load_shedding', 'app_shed'];

describe('load-shedding detectors (AD2)', () => {
  it('art or feed shed → one investigative alert with counts; the app tier untouched → no page', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only, metrics: metrics({ decorative: 12, feed_reactions: 3, everything_else: 0 }, 420) });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'load_shedding', class: 'investigative', severity: 'review', summary: { shedDecorative: 12, shedFeedReactions: 3, eventLoopLagMs: 420 } });
  });
  it('the app itself shed → a net-health page, carrying a count and the lag only', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only, metrics: metrics({ decorative: 0, feed_reactions: 0, everything_else: 7 }, 1300) });
    expect(alerts.map((a: { detector: string }) => a.detector)).toEqual(['app_shed']);
    expect(alerts[0]).toMatchObject({ class: 'net-health', severity: 'page', summary: { shedEverythingElse: 7, eventLoopLagMs: 1300 } });
    expect(Object.values(alerts[0].summary).every((v) => typeof v === 'number')).toBe(true);
  });
  it('a quiet window, or a snapshot without load figures, fires nothing', async () => {
    expect(await runDetectors({ q, now: new Date(), cfg, only, metrics: metrics({ decorative: 0, feed_reactions: 0, everything_else: 0 }) })).toEqual([]);
    expect(await runDetectors({ q, now: new Date(), cfg, only, metrics: { ticketEndpoint: { requests: 0, errors: 0 } } })).toEqual([]);
  });
});
