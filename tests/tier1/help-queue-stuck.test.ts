import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';
import { AGE_BUCKETS, bucketFor } from '../../src/lib/help-queue-age.js';

/**
 * O6 (supervisor's offline list, 21 Nov: "Queue health for staff: an alert when queued help requests stop draining;
 * counts and ages only, never content"; done-check "Tier-1: a stuck item raises the alert; log-scan shows no content").
 * The server has no help-request queue (a ticket is made at once), so "queued help requests" are the ones kept on his
 * phone. The phone says, content-free, that a kept help request is still unsent after a flush (event name, a coarse
 * age bucket, a coarse device class); a net-health detector opens an incident from those rows. Written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_ANALYTICS && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 help-queue-stuck SKIPPED: database not configured. Not closable on a skip.');

describe('age buckets (shared by the phone and the server)', () => {
  it('a kept help request is "stuck" only from the first bucket; each age maps to the largest bucket it has passed', () => {
    expect(bucketFor(0)).toBeNull();
    expect(bucketFor(AGE_BUCKETS[0].seconds - 1)).toBeNull();
    expect(bucketFor(AGE_BUCKETS[0].seconds)).toBe(AGE_BUCKETS[0].label);
    expect(bucketFor(AGE_BUCKETS[1].seconds + 5)).toBe(AGE_BUCKETS[1].label);
    expect(bucketFor(10 * 365 * 86400)).toBe(AGE_BUCKETS[AGE_BUCKETS.length - 1].label);
    expect(bucketFor(Number.NaN)).toBeNull();
  });
});

describe.skipIf(!HAVE_DB)('a help request stuck on the phone opens an incident (O6, Tier 1)', () => {
  let mon: pg.Pool, owner: pg.Client;
  let POST: (e: unknown) => Promise<Response>;
  const q = (sql: string, params?: unknown[]) => mon.query(sql, params);
  const call = (body: unknown) => POST({ request: new Request('http://x/api/telemetry/net', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), getClientAddress: () => '198.51.100.' + (randomBytes(1)[0] % 250) });

  beforeAll(async () => {
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    POST = (await import('../../src/routes/api/telemetry/net/+server')).POST as unknown as typeof POST;
    return async () => { await Promise.all([mon.end(), owner.end()]); };
  });

  it('the beacon stores the event name, the age bucket and the device class — and nothing else', async () => {
    const before = new Date(Math.floor(Date.now() / 900_000) * 900_000 - 1);
    const r = await call({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket: AGE_BUCKETS[1].label });
    expect(r.status).toBe(200);
    const rows = (await owner.query(`SELECT event, props, source FROM analytics.events WHERE event = 'help_queue_stuck' AND at >= $1`, [before])).rows;
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows).toContainEqual({ event: 'help_queue_stuck', props: { ageBucket: AGE_BUCKETS[1].label, deviceClass: 'android' }, source: 'page-beacon' });
    for (const row of rows) expect(Object.keys(row.props).sort()).toEqual(['ageBucket', 'deviceClass']);
    const times = (await owner.query(`SELECT at, captured_at FROM analytics.events WHERE event = 'help_queue_stuck' AND at >= $1 AND source = 'page-beacon'`, [before])).rows as Record<string, Date>[];
    for (const t of times) expect([t.at.getTime() % 900_000, t.captured_at.getTime() % 900_000], 'a quarter of an hour, never the moment').toEqual([0, 0]);
    expect(cfg.detectors.help_queue_stuck.windowSeconds, 'so the monitor looks back far enough to see it').toBeGreaterThanOrEqual(1800);
  });

  it('refuses anything more: an unknown bucket, a missing bucket, a bucket on another event, an extra field', async () => {
    expect((await call({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket: '7m' })).status).toBe(400);
    expect((await call({ event: 'help_queue_stuck', deviceClass: 'android' })).status).toBe(400);
    expect((await call({ event: 'help_fetch_failed', deviceClass: 'android', ageBucket: AGE_BUCKETS[0].label })).status).toBe(400);
    expect((await call({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket: AGE_BUCKETS[0].label, handle: 'someone' })).status).toBe(400);
    expect((await call({ event: 'help_fetch_failed', deviceClass: 'ios' })).status).toBe(200); // the old beacon is unchanged
  });

  it('stuck rows in the window raise one net-health alert with counts per age and device only; none raise nothing', async () => {
    // a synthetic past day of its own (the analytics store is shared with other suites), so the window is ours alone
    const base = Date.parse('2002-01-01T08:00:00Z') + (randomBytes(2).readUInt16BE(0) % 3000) * 86400e3;
    const c = cfg.detectors.help_queue_stuck as { windowSeconds: number; class: string; severity: string };
    expect(c).toMatchObject({ class: 'net-health', severity: 'page' });
    const quiet = await runDetectors({ q, now: new Date(base), cfg, only: ['help_queue_stuck'] });
    expect(quiet).toHaveLength(0);
    const ins = (bucket: string, dev: string, at: number) => owner.query(`INSERT INTO analytics.events (event, props, source, at) VALUES ('help_queue_stuck', $1, 'sw-beacon', $2)`, [JSON.stringify({ ageBucket: bucket, deviceClass: dev }), new Date(at)]);
    await ins(AGE_BUCKETS[0].label, 'ios', base + 60e3);
    await ins(AGE_BUCKETS[0].label, 'ios', base + 90e3);
    await ins(AGE_BUCKETS[2].label, 'android', base + 120e3);
    await ins(AGE_BUCKETS[0].label, 'ios', base - (c.windowSeconds + 60) * 1000); // long before the window
    const look = (after: number) => runDetectors({ q, now: new Date(base + after), cfg, only: ['help_queue_stuck'] });
    expect([await look(180e3), await look(900e3 - 1)], 'the quarter is not over: an alert now would give away to the half minute when he pressed').toEqual([[], []]);
    const alerts = await look(900e3);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'help_queue_stuck', class: 'net-health', severity: 'page' });
    const s = alerts[0].summary as unknown as { stuck: { ageBucket: string; deviceClass: string; n: number }[]; oldestBucket: string; windowSeconds: number };
    expect(Object.keys(s).sort()).toEqual(['oldestBucket', 'stuck', 'windowSeconds']);
    expect(s.windowSeconds).toBe(c.windowSeconds);
    expect(s.oldestBucket).toBe(AGE_BUCKETS[2].label);
    expect(s.stuck).toEqual([
      { ageBucket: AGE_BUCKETS[0].label, deviceClass: 'ios', n: 2 },
      { ageBucket: AGE_BUCKETS[2].label, deviceClass: 'android', n: 1 }
    ]);
  });

  it('its place in the table does not give back the minute that was rounded away: the reports on either side keep theirs', async () => {
    const top = async () => Number((await owner.query('SELECT coalesce(max(id), 0) m FROM analytics.events')).rows[0].m), before = await top();
    await call({ event: 'help_refresh_failed', deviceClass: 'ios' });
    for (let i = 0; i < 2; i++) await call({ event: 'help_queue_stuck', deviceClass: 'ios', ageBucket: AGE_BUCKETS[0].label });
    await call({ event: 'help_refresh_failed', deviceClass: 'ios' });
    expect((await owner.query('SELECT DISTINCT event FROM analytics.events WHERE id > $1', [before])).rows).toEqual([{ event: 'help_refresh_failed' }]);
    const ids = (await owner.query("SELECT id FROM analytics.events WHERE event = 'help_queue_stuck' AND source = 'page-beacon'")).rows.map((r) => Number(r.id));
    expect(ids.every((n) => n < 0)).toBe(true); expect(new Set(ids).size).toBe(ids.length);
  });

  it('the app\'s own counting account can read what a report says, never its number or where it came from, which could give its minute back', async () => {
    const an = new pg.Client({ connectionString: process.env.PG_URL_ANALYTICS }); await an.connect();
    try {
      for (const hidden of ['id', 'source', '*']) await expect(an.query(`SELECT ${hidden} FROM analytics.events LIMIT 1`), hidden).rejects.toMatchObject({ code: '42501' });
      await expect(an.query('SELECT at, event, props FROM analytics.events LIMIT 1')).resolves.toBeTruthy();
    } finally { await an.end(); }
  });
  it('the monitor tick opens one incident for it (the staff surface: monitor.alerts, incidents, /api/health counts)', async () => {
    await call({ event: 'help_queue_stuck', deviceClass: 'desktop', ageBucket: AGE_BUCKETS[0].label });
    await owner.query(`UPDATE monitor.incidents SET status = 'closed', guard = 'tests/tier1/help-queue-stuck.test.ts' WHERE detector = 'help_queue_stuck' AND status = 'open'`); // one from another test proves nothing
    const { monitorTick } = await import('../../src/lib/server/monitor');
    await monitorTick(new Date(Date.now() + 900_000)); // the quarter it came in is over
    const open = (await owner.query(`SELECT count(*)::int n FROM monitor.incidents WHERE detector = 'help_queue_stuck' AND status = 'open'`)).rows[0].n;
    expect(open).toBe(1);
  });
});
