import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { render } from 'svelte/server';
import cfg from '../../config/stuck-alerts.v0.json';
import { AGE_BUCKETS } from '../../src/lib/help-queue-age.js';
import Panel from '../../src/lib/StuckPhones.svelte';

/**
 * L951 (operator, 27 Dec 2026): a request for a person that is still on a man's phone rings the admins from 30 minutes, day and night.
 * Real database, real reports through the real endpoint; only the phones are a stand-in. Whole-table state is put back after.
 */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_OPERATIONAL && process.env.PG_URL_ANALYTICS && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 stuck-alerts SKIPPED: database not configured. Not closable on a skip.');
const names = vi.hoisted(() => ({ STUCK_ALERT_MAIN: '', STUCK_ALERT_BACKUP: '' }) as Record<string, string>);
vi.mock('$lib/server/private-env.js', async (real) => { const m = await real<{ env: Record<string, string> }>(); return { env: new Proxy(m.env, { get: (t, k: string) => (k in names ? names[k] : t[k]) }) }; });
const page = (view: unknown) => render(Panel as never, { props: { view } as never }).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');

describe.skipIf(!HAVE_DB)('a request stuck on a phone rings the admins (Tier 1)', () => {
  let owner: pg.Client, mod: typeof import('../../src/lib/server/stuck-alerts'), POST: (e: unknown) => Promise<Response>;
  let others: string[] = [], admins: { id: string; handle: string }[] = [], rung: [string, string][] = [];
  let takes: (id: string) => boolean = () => true;
  const START = Date.now(), at = (minutes: number) => new Date(START + minutes * 60_000);
  const tick = (minutes: number) => mod.stuckTick(at(minutes), async (id, text) => { rung.push([admins.find((a) => a.id === id)?.handle.slice(0, 2) ?? '?', text]); return takes(id); });
  /** what the phones said since the last time this was asked, in a fixed order */
  const heard = () => rung.splice(0).sort((a, b) => a[0].localeCompare(b[0]));
  const report = async (ageBucket: string, n = 1) => { for (let i = 0; i < n; i++) expect((await POST({ request: new Request('http://x/', { method: 'POST', body: JSON.stringify({ event: 'help_queue_stuck', deviceClass: 'android', ageBucket }) }), getClientAddress: () => randomBytes(4).join('.') })).status).toBe(200); };
  const say = (step: keyof typeof cfg.steps, n: number) => cfg.steps[step].text.replace('{n}', String(n));
  const all = (step: keyof typeof cfg.steps, n: number) => ['a_', 'b_', 'c_'].map((who) => [who, say(step, n)]);

  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    mod = await import('../../src/lib/server/stuck-alerts');
    POST = (await import('../../src/routes/api/telemetry/net/+server')).POST as never;
    others = (await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE role = 'admin' RETURNING id`)).rows.map((r) => r.id);
    for (const k of ['a', 'b', 'c']) admins.push((await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id, handle`, [`${k}_${randomBytes(5).toString('hex')}`])).rows[0]);
  });
  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    names.STUCK_ALERT_MAIN = names.STUCK_ALERT_BACKUP = ''; takes = () => true; rung = [];
    await owner.query(`DELETE FROM analytics.events WHERE event = 'help_queue_stuck'`);
    await owner.query(`UPDATE monitor.stuck_alerts SET seen_at = now() - interval '1 hour', seen_n = 0, n = 0, told_at = NULL, tried_at = NULL, took = 0`);
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [admins.map((a) => a.id)]);
    await owner.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = ANY($1::uuid[])`, [others]);
    await owner.query(`DELETE FROM analytics.events WHERE event = 'help_queue_stuck'`);
    await owner.query(`DELETE FROM monitor.incidents WHERE detector = 'help_waited_a_day'`);
    await owner.end();
  });

  it('five minutes rings nobody; 30 minutes rings every admin once; 2 hours rings them again', async () => {
    await tick(0); expect(heard()).toEqual([]);
    await report('5m'); await tick(1); expect(heard()).toEqual([]);
    await report('30m'); await tick(2); expect(heard()).toEqual(all('30m', 1));
    await tick(3); await tick(500); expect(heard(), 'told once for one report, however long ago').toEqual([]);
    await report('2h'); await tick(501); expect(heard()).toEqual(all('2h', 1));
  });
  it('a request first heard of after a day rings them too: that phone had no signal until now', async () => {
    await report('1d'); await tick(0); expect(heard()).toEqual(all('2h', 1));
  });
  it('a new report soon after rings again only when the pause is over, with every report since in the number', async () => {
    await report('30m'); await tick(0); heard();
    await report('30m'); await tick(1); expect(heard()).toEqual([]);
    await tick(cfg.againMinutes - 1); expect(heard()).toEqual([]);
    await tick(cfg.againMinutes); expect(heard()).toEqual(all('30m', 1));
  });
  it('new ones are known by their quarter of an hour alone: also one written late into the quarter before, and after old reports were deleted', async () => {
    const late = () => owner.query(`INSERT INTO analytics.events (id, event, props, source, at) OVERRIDING SYSTEM VALUE SELECT -7, 'help_queue_stuck', '{"ageBucket":"30m","deviceClass":"android"}', 'page-beacon', seen_at - interval '15 minutes' FROM monitor.stuck_alerts WHERE step = '30m'`);
    await report('30m'); await tick(0); expect(heard()).toEqual(all('30m', 1)); await tick(100); expect(heard()).toEqual([]);
    await late(); await tick(200); expect(heard(), 'late, into the quarter before').toEqual(all('30m', 1)); await tick(300); expect(heard()).toEqual([]);
    await owner.query(`DELETE FROM analytics.events WHERE event = 'help_queue_stuck'`); await tick(400); expect(heard()).toEqual([]);
    await owner.query(`UPDATE monitor.stuck_alerts SET seen_at = seen_at - interval '90 days'`); await report('30m'); await tick(500); expect(heard(), 'months later').toEqual(all('30m', 1));
  });
  it('three at once ring everybody straight away, whatever their age; two do not', async () => {
    await report('5m', 2); await tick(0); expect(heard()).toEqual([]);
    await report('5m'); await tick(1); expect(heard()).toEqual(all('many', 3));
  });
  it('a report made up to half an hour ago is always on the page and counts for "at once", whatever the minute; one from an hour ago does neither', async () => {
    const put = (quarter: Date) => owner.query(`INSERT INTO analytics.events (id, event, props, source, at) OVERRIDING SYSTEM VALUE SELECT -1 - floor(random() * 9e15)::bigint, 'help_queue_stuck', '{"ageBucket":"5m","deviceClass":"android"}', 'page-beacon', $1`, [quarter]);
    const noon = Date.UTC(2026, 11, 30, 12), quarter = (min: number) => new Date(noon + Math.floor(min / 15) * 15 * 60_000), seen = async (min: number) => (await mod.stuckView(new Date(noon + min * 60_000))).ages.find((a) => a.age === '5m')!.n;
    for (const made of [0, 14, 15, 29]) { await owner.query(`DELETE FROM analytics.events WHERE event = 'help_queue_stuck'`); await put(quarter(made)); for (const later of [0, 1, 17, 30]) expect(await seen(made + later), `made at ${made}, looked ${later} later`).toBe(1); expect(await seen(made + 60)).toBe(0); }
    await owner.query(`DELETE FROM analytics.events WHERE event = 'help_queue_stuck'`); await owner.query(`UPDATE monitor.stuck_alerts SET seen_at = $1`, [new Date(noon - 3_600_000)]);
    for (const min of [14, 14, 31]) await put(quarter(min)); await mod.stuckTick(new Date(noon + 31 * 60_000), async (_, text) => { rung.push(['', text]); return true; }); expect(rung.splice(0).map((r) => r[1])).toEqual(Array(3).fill(say('many', 3)));
  });
  it('three reports spread over more than half an hour are not "at once"', async () => {
    await report('5m', 2); await owner.query(`UPDATE analytics.events SET at = at - make_interval(secs => $1) WHERE event = 'help_queue_stuck'`, [cfg.atOnceSeconds + 900]);
    await report('5m'); await tick(0); expect(heard()).toEqual([]);
  });
  it('one message to each person, about the most serious', async () => {
    await report('30m', 2); await report('2h'); await tick(0); expect(heard()).toEqual(all('2h', 1));
  });
  it('nobody\'s phone took it: tried again until one does, the number grows, and the page says so', async () => {
    const logged = () => vi.mocked(console.error).mock.calls.splice(0).map((c) => String(c[0])).filter((l) => l.includes('stuck_alert_no_phone')).map((l) => JSON.parse(l).count);
    takes = () => false; await report('30m'); await tick(0); expect(heard()).toEqual(all('30m', 1)); expect(logged(), 'and the log').toEqual([1]);
    const v = await mod.stuckView(at(1)); expect(v.unheardSince).toBe(at(0).toISOString());
    expect(page(v)).toContain("No admin's phone has taken the alert of");
    await tick(cfg.retryMinutes - 1); expect(heard()).toEqual([]);
    await tick(cfg.retryMinutes); expect(heard()).toEqual(all('30m', 1));
    await report('30m'); await tick(cfg.retryMinutes + 1); expect(heard(), 'a new one does not wait').toEqual(all('30m', 2));
    expect((await mod.stuckView(at(9))).unheardSince, 'since the first try').toBe(at(0).toISOString());
    takes = (id) => id === admins[1].id; logged(); await tick(3000); expect(heard()).toEqual(all('30m', 2)); expect(logged()).toEqual([]);
    expect((await mod.stuckView(at(3000))).unheardSince).toBeNull();
    await tick(6000); expect(heard()).toEqual([]);
  });
  it('a phone that breaks while it is told counts as one that did not take it', async () => {
    await report('30m'); await mod.stuckTick(at(0), () => Promise.reject(new Error('down')));
    expect((await mod.stuckView(at(0))).unheardSince).not.toBeNull();
  });
  it('two people are named: the first at 30 minutes, both at 2 hours, everybody for three at once', async () => {
    names.STUCK_ALERT_MAIN = ` ${admins[0].handle.toUpperCase()} `; names.STUCK_ALERT_BACKUP = admins[1].handle;
    expect((await mod.stuckView()).named).toBe(true);
    await report('30m'); await tick(0); expect(heard()).toEqual([['a_', say('30m', 1)]]);
    await report('2h'); await tick(1); expect(heard()).toEqual([['a_', say('2h', 1)], ['b_', say('2h', 1)]]);
    await report('5m'); await tick(2); expect(heard()).toEqual(all('many', 3));
  });
  it('the first person\'s phone does not take it: everybody is told in the same round', async () => {
    names.STUCK_ALERT_MAIN = admins[0].handle; names.STUCK_ALERT_BACKUP = admins[1].handle; takes = (id) => id !== admins[0].id;
    await report('30m'); await tick(0); expect(heard()).toEqual(all('30m', 1)); expect((await mod.stuckView(at(0))).unheardSince).toBeNull();
  });
  it.each([['only one is named', () => [admins[0].handle, '']], ['the same person twice', () => [admins[0].handle, admins[0].handle]], ['a name that is no admin', () => [admins[0].handle, 'nobody_here']]] as const)('%s: that is not two people, so all are told', async (_w, set) => {
    [names.STUCK_ALERT_MAIN, names.STUCK_ALERT_BACKUP] = set();
    expect((await mod.stuckView()).named).toBe(false);
    await report('30m'); await tick(0); expect(heard()).toEqual(all('30m', 1));
  });
  it('an admin whose account is on its way out is not told', async () => {
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [admins[2].id]);
    try { await report('30m'); await tick(0); expect(heard().map((x) => x[0])).toEqual(['a_', 'b_']); } finally { await owner.query(`UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1`, [admins[2].id]); }
  });
  it('two servers at the same moment ring a phone once', async () => {
    await report('30m'); let go = () => {}; const slow = new Promise<void>((ok) => { go = ok; });
    const one = mod.stuckTick(at(0), async (id) => { rung.push([id, '']); await slow; return true; });
    await vi.waitFor(() => expect(rung).toHaveLength(3));
    expect(await mod.stuckTick(at(0), async (id) => { rung.push([id, 'second']); return true; })).toBeNull();
    go(); expect(await one).toEqual({ told: 3 }); expect(rung).toHaveLength(3);
  });
  it('a day: an incident of its own opens once and stays open; the page asks for it to be written up', async () => {
    const { runDetectors } = await import('../../src/lib/server/monitor-core.js'), monitor = (await import('../../config/monitor.v0.json')).default;
    const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR }), q = (s: string, p?: unknown[]) => mon.query(s, p);
    try {
      const soon = new Date(Date.now() + 15 * 60_000), run = (now = soon) => runDetectors({ q, now, cfg: monitor, only: ['help_waited_a_day'] });
      await report('2h'); expect(await run()).toEqual([]);
      await report('1d'); expect(await run(new Date()), 'only once that quarter of an hour is over: the time of the incident gives nothing away').toEqual([]); expect(await run()).toEqual([{ detector: 'help_waited_a_day', class: 'net-health', severity: 'page', summary: { n: 1, windowSeconds: 1800 } }]);
    } finally { await mon.end(); }
    expect((await mod.stuckView()).dayOpenSince).toBeNull();
    const { monitorTick } = await import('../../src/lib/server/monitor'); await monitorTick(new Date(Date.now() + 15 * 60_000)); await monitorTick(new Date(Date.now() + 15 * 60_000));
    expect((await owner.query(`SELECT status, severity FROM monitor.incidents WHERE detector = 'help_waited_a_day'`)).rows).toEqual([{ status: 'open', severity: 'page' }]);
    await expect(owner.query(`UPDATE monitor.incidents SET status = 'closed' WHERE detector = 'help_waited_a_day'`), 'never closed without what stops it').rejects.toThrow();
    const v = await mod.stuckView(); expect(v.dayOpenSince).not.toBeNull(); expect(page(v)).toContain('This is a serious failure. Find out why, and write down what happened');
  });
  it('the page: each age with its number, nothing when there is none, and never "none" when it could not be read', async () => {
    const none = await mod.stuckView();
    expect(none).toEqual({ ages: AGE_BUCKETS.map((b) => ({ age: b.label, n: 0 })), unheardSince: null, dayOpenSince: expect.anything(), named: false });
    expect(page(none)).toContain('No phone reported one in the last half hour.'); expect(page(none)).toContain('not named yet');
    await report('5m', 2); await report('1d');
    const some = page(await mod.stuckView()); expect(some).toContain('5 minutes or longer: 2'); expect(some).toContain('a day or longer: 1'); expect(some).not.toContain('30 minutes or longer:');
    expect(page({ ...none, named: true })).not.toContain('not named yet');
    const failed = page(null); expect(failed).toContain('role="alert"'); expect(failed).not.toMatch(/No phone reported|not named/);
  });
  it('what is kept holds no account and nothing about a phone; the monitor can read no more of a report than before', async () => {
    expect((await owner.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'monitor' AND table_name = 'stuck_alerts' ORDER BY 1`)).rows.map((r) => r.column_name)).toEqual(['n', 'seen_at', 'seen_n', 'step', 'told_at', 'took', 'tried_at']);
    const may = (await owner.query(`SELECT attname FROM pg_attribute WHERE attrelid = 'analytics.events'::regclass AND attnum > 0 AND has_column_privilege('mcsa_mon_role', attrelid, attnum, 'SELECT') ORDER BY 1`)).rows.map((r) => r.attname);
    expect(may).toEqual(['at', 'event', 'props']);
  });
});

describe('the words on a lock screen and the numbers', () => {
  it('no alert says that somebody asked for help, or who', () => {
    for (const s of Object.values(cfg.steps)) { expect(s.text).toMatch(/^MCSA: \{n\} waiting [a-z0-9 ]+\. Open MCSA to see it\.$/); expect(s.text).not.toMatch(/help|crisis|safe|request|phone|\bman\b|\bmen\b/i); expect(s.text.length).toBeLessThan(100); }
  });
  it('the operator\'s steps, and only ages a phone can report', () => {
    expect([cfg.steps['30m'].buckets, cfg.steps['2h'].buckets, cfg.steps.many.buckets, cfg.manyAtOnce]).toEqual([['30m'], ['2h', '1d'], AGE_BUCKETS.map((b) => b.label), 3]);
  });
});
