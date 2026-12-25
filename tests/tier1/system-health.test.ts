import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { DETECTOR_NAMES } from '../../src/lib/server/monitor-core.js';

/** F225 (N67) — each check has words an admin can act on, and the page shows what the monitor really wrote down. Real database, the monitor's own login. */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 system-health SKIPPED: databases not configured. Not closable on a skip.');

it('every check the app runs has its own words and one thing to do', async () => {
  const { PROBLEM } = await import('../../src/lib/server/system-health');
  expect(Object.keys(PROBLEM).sort()).toEqual([...DETECTOR_NAMES].sort()); expect(new Set(Object.values(PROBLEM).map((p) => p[0])).size).toBe(DETECTOR_NAMES.length);
  for (const [what, next] of Object.values(PROBLEM)) { expect(what.length).toBeGreaterThan(15); expect(next).toMatch(/\.$/); }
});
describe.skipIf(!HAVE_DB)('system health', () => {
  let h: typeof import('../../src/lib/server/system-health'), owner: pg.Client;
  beforeAll(async () => { h = await import('../../src/lib/server/system-health'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });
  // each test adds and takes out only its own rows; other tests may write to the same tables
  const row = async (d: string) => (await h.systemHealth()).found.find((f) => f.what === h.PROBLEM[d][0]);

  it('a problem that is open shows since when; one only seen today shows how often; older ones that are closed do not show', async () => {
    const d = 'claim_latency_drift', was = (await row(d))?.today ?? 0, ids: number[] = [];
    const alert = async (ago: string) => ids.push((await owner.query(`INSERT INTO monitor.alerts (at, detector, class, severity) VALUES (now() - $2::interval, $1, 'investigative', 'review') RETURNING id`, [d, ago])).rows[0].id);
    await alert('1 minute'); await alert('2 hours'); await alert('3 days'); expect(await row(d)).toMatchObject({ today: was + 2, openSince: null });
    const i = (await owner.query(`INSERT INTO monitor.incidents (opened_at, detector, class, severity, alert_summary) VALUES (now() - interval '5 days', $1, 'investigative', 'review', '{}') RETURNING id`, [d])).rows[0].id;
    const open = await row(d); expect(Date.now() - open!.openSince!.getTime()).toBeGreaterThan(4.9 * 86_400_000); expect((await h.systemHealth()).found[0].openSince).not.toBeNull();
    await owner.query(`UPDATE monitor.incidents SET status = 'guarded', guard = 'test' WHERE id = $1`, [i]); expect((await row(d))!.openSince).toBeNull();
    await owner.query('DELETE FROM monitor.alerts WHERE id = ANY($1)', [ids]); await owner.query('DELETE FROM monitor.incidents WHERE id = $1', [i]);
  });
  it('the help card: seven days, newest first, each problem on its own day in South Africa', async () => {
    const before = (await h.systemHealth()).card; expect(before).toHaveLength(7); expect(before.map((d) => d.day)).toEqual(before.map((d) => d.day).sort().reverse());
    const ids = []; for (const [e, ago] of [['sw_install_failed', 0], ['help_fetch_failed', 2], ['help_fetch_failed', 9], ['something_else', 0]] as const) ids.push((await owner.query(`INSERT INTO analytics.events (event, props, source, at) VALUES ($1, '{"deviceClass":"android"}', 't', (((now() AT TIME ZONE 'Africa/Johannesburg')::date - $2::int) + time '00:30') AT TIME ZONE 'Africa/Johannesburg') RETURNING id`, [e, ago])).rows[0].id);
    const now = (await h.systemHealth()).card; expect(now[0].saved).toBeGreaterThan(before[0].saved); expect(now[2].opened).toBe(before[2].opened + 1); expect(now[2].saved).toBe(before[2].saved);
    await owner.query('DELETE FROM analytics.events WHERE id = ANY($1)', [ids]);
  });
  it('nothing in it points at a person', async () => { expect(JSON.stringify(await h.systemHealth())).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}|deviceClass|hash/); });
});
