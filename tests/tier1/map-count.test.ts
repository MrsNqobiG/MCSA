import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import triageCfg from '../../config/triage.v0.json';

/**
 * The Majita map's real count (A13; operator, 19 Oct and 23 Dec) — Tier 1, real database, synthetic men. The guarantees:
 *  - a man is counted ONLY if he opted in; off by default, and off again from the moment he takes it back;
 *  - once a day, however often he checks in, also when two arrive at the same moment;
 *  - what is kept is one number per province for today: no man, no mood, no time, no earlier day;
 *  - the count never delays or stops a check-in, or the help request a heavy one raises;
 *  - fewer than 10 is never shown, and what is shown is rounded.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'ANALYTICS', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 map-count SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the Majita map counts only men who opted in', () => {
  let id: typeof import('../../src/lib/server/identity');
  let checkin: typeof import('../../src/lib/server/checkin');
  let map: typeof import('../../src/lib/server/majita-map');
  let rights: typeof import('../../src/lib/server/rights');
  let db: typeof import('../../src/lib/server/db');
  let route: typeof import('../../src/routes/api/map/+server');
  let op: pg.Pool, cl: pg.Pool, an: pg.Pool, au: pg.Pool, owner: pg.Pool;

  beforeAll(async () => {
    [id, checkin, map, rights, db, route] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/checkin'), import('../../src/lib/server/majita-map'),
      import('../../src/lib/server/rights'), import('../../src/lib/server/db'), import('../../src/routes/api/map/+server')]);
    [op, cl, an, au, owner] = ['OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
  });
  const clear = () => owner.query('DELETE FROM analytics.map_today');
  afterEach(async () => { vi.restoreAllMocks(); await settle(); await clear(); });
  afterAll(async () => { await Promise.all([op, cl, an, au, owner].map((p) => p.end())); });

  const man = async () => {
    const r = await id.signUp({ handle: 'M_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  /**
   * The count runs after the check-in has been answered. F113: a fixed 150 ms was not always enough on a slow machine (CI, 24 Dec:
   * the count landed after the look, and then into the next test). Each count is now followed to its end; the short pause only
   * lets a check-in that was just answered start its count. A count that never ends is given up on after 5 s.
   */
  const running = new Set<Promise<void>>();
  const PAUSE_MS = Number(process.env.MAP_COUNT_TEST_DELAY_MS ?? 0); // only to prove the wait: makes every count slow
  beforeEach(() => {
    const real = map.countOnMap;
    vi.spyOn(map, 'countOnMap').mockImplementation((a, c) => {
      const p: Promise<void> = (PAUSE_MS ? new Promise((r) => setTimeout(r, PAUSE_MS)).then(() => real(a, c)) : real(a, c)).finally(() => running.delete(p));
      running.add(p);
      return p;
    });
  });
  /** Every count that has started is over (or given up on after 5 s). */
  const counted = () => Promise.race([Promise.allSettled([...running]), new Promise((r) => setTimeout(r, 5000))]);
  const settle = async () => {
    await new Promise((r) => setTimeout(r, 150));
    await counted();
  };
  const counts = async () => { await settle(); return Object.fromEntries((await an.query('SELECT province, n FROM analytics.map_today WHERE n > 0')).rows.map((r) => [r.province, r.n])); };
  const provinceOf = async (a: string) => (await op.query('SELECT province FROM operational.profiles WHERE account_id = $1', [a])).rows[0].province;
  const answers = async (a: string) => (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'majita_map' ORDER BY id`, [a])).rows.map((r) => r.granted);
  const event = (accountId: string | null, body?: unknown) => ({ locals: { session: accountId ? { accountId, handle: 'x', role: 'member' } : null }, setHeaders: () => {},
    request: new Request('http://x/api/map', body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }) }) as never;

  it('off by default: his check-in is kept and not counted', async () => {
    const a = await man();
    expect(await map.mapSetting(a)).toEqual({ on: false, province: null });
    expect(await checkin.storeCheckin(a, 'okay')).toEqual({ ok: true });
    expect(await counts()).toEqual({});
  });

  it('opted in: counted once today in his province, however often he checks in', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Gauteng' });
    for (const mood of ['okay', 'okay', 'okay']) await checkin.storeCheckin(a, mood);
    expect(await counts()).toEqual({ Gauteng: 1 });
    const b = await man();
    await map.setMap(b, { on: true, province: 'Gauteng' });
    await Promise.all(Array.from({ length: 6 }, () => checkin.storeCheckin(b, 'okay')));
    expect(await counts()).toEqual({ Gauteng: 2 });
    expect((await cl.query('SELECT count(*)::int AS n FROM clinical.checkins WHERE account_ref = $1', [b])).rows[0].n, 'every check-in is still kept').toBe(6);
  });

  it('several counted at the very same moment: still one each', async () => {
    const men = await Promise.all(Array.from({ length: 8 }, man));
    for (const a of men) {
      for (let i = 0; i < 4; i++) await checkin.storeCheckin(a, 'okay'); // before his yes: kept, not counted
      await counted(); // F114: those four are over before his yes. One still running while he says yes can see "yes" before his province is saved.
      await map.setMap(a, { on: true, province: 'Gauteng' });
      const ids = (await cl.query('SELECT id FROM clinical.checkins WHERE account_ref = $1', [a])).rows.map((r) => r.id);
      await Promise.all(ids.map((c) => map.countOnMap(a, c)));
    }
    expect(await counts()).toEqual({ Gauteng: 8 });
  });

  it('he opts in after today\'s first check-in: his next one counts', async () => {
    const a = await man();
    await checkin.storeCheckin(a, 'okay');
    await map.setMap(a, { on: true, province: 'Limpopo' });
    await checkin.storeCheckin(a, 'okay');
    expect(await counts()).toEqual({ Limpopo: 1 });
  });

  it('a re-sent check-in counts once', async () => {
    const a = await man(), ref = randomUUID();
    await map.setMap(a, { on: true, province: 'Limpopo' });
    await checkin.storeCheckin(a, 'okay', undefined, ref);
    await checkin.storeCheckin(a, 'okay', undefined, ref);
    expect(await counts()).toEqual({ Limpopo: 1 });
  });

  it('no province given: counted for the country only', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: null });
    await checkin.storeCheckin(a, 'okay');
    expect(await counts()).toEqual({ none: 1 });
  });

  it('he takes it back: his province is erased, his next check-in is not counted, both answers stay on record', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Free State' });
    expect(await provinceOf(a)).toBe('Free State');
    await map.setMap(a, { on: false });
    expect(await provinceOf(a)).toBeNull();
    await checkin.storeCheckin(a, 'okay');
    expect(await counts()).toEqual({});
    expect(await answers(a)).toEqual([true, false]);
  });

  it('F70: his yes and his province land together: nobody can see the yes without the province', async () => {
    const a = await man();
    const slow = await owner.connect();
    try {
      await slow.query('BEGIN');
      await slow.query('SELECT 1 FROM operational.profiles WHERE account_id = $1 FOR UPDATE', [a]); // the province has to wait
      const saving = map.setMap(a, { on: true, province: 'Gauteng' });
      for (let i = 0; i < 100; i++) { // until his save is held up on that row
        if ((await owner.query(`SELECT 1 FROM pg_locks l JOIN pg_stat_activity s USING (pid) WHERE NOT l.granted AND s.datname = current_database() AND s.query LIKE '%operational.profiles%'`)).rowCount) break;
        await new Promise((r) => setTimeout(r, 20));
      }
      expect(await map.mapSetting(a), 'half-saved is not saved').toEqual({ on: false, province: null });
      await slow.query('COMMIT');
      expect(await saving).toEqual({ on: true, province: 'Gauteng' });
    } finally { await slow.query('ROLLBACK').catch(() => {}); slow.release(); }
    expect(await map.mapSetting(a)).toEqual({ on: true, province: 'Gauteng' });
    expect(await answers(a)).toEqual([true]);
  });

  it('changing only his province is not a second yes', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Free State' });
    await map.setMap(a, { on: true, province: 'North West' });
    expect(await answers(a)).toEqual([true]);
    expect(await map.mapSetting(a)).toEqual({ on: true, province: 'North West' });
  });

  it('a check-in that waited since an earlier day is kept, never counted as today', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Gauteng' });
    expect(await checkin.storeCheckin(a, 'okay', 2 * 24 * 3600)).toEqual({ ok: true });
    expect(await counts()).toEqual({});
    await checkin.storeCheckin(a, 'okay');
    expect(await counts(), 'and it does not use up his count for today').toEqual({ Gauteng: 1 });
  });

  it('a new day starts at one: nothing of an earlier day is kept or shown', async () => {
    await owner.query(`INSERT INTO analytics.map_today (province, day, n) VALUES ('Gauteng', (now() AT TIME ZONE 'Africa/Johannesburg')::date - 1, 40)`);
    expect((await map.mapToday()).nationalShownCount, 'yesterday is not today').toBeNull();
    const a = await man();
    await map.setMap(a, { on: true, province: 'Gauteng' });
    await checkin.storeCheckin(a, 'okay');
    expect(await counts()).toEqual({ Gauteng: 1 });
  });

  it('the count failing, or never answering, never stops or holds up a heavy check-in and the help it raises', async () => {
    for (const broken of [() => Promise.reject(new Error('analytics store down')), () => new Promise(() => {})]) {
      const a = await man();
      await map.setMap(a, { on: true, province: 'Gauteng' });
      const spy = vi.spyOn(db.getPool('analytics'), 'query').mockImplementation(broken as never);
      const t = Date.now();
      expect(await checkin.storeCheckin(a, triageCfg.checkinEscalates[0])).toEqual({ ok: true });
      expect(Date.now() - t).toBeLessThan(3000);
      await settle();
      expect(spy).toHaveBeenCalled();
      expect((await cl.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE raised_by = $1', [a])).rows[0].n).toBe(1);
      vi.restoreAllMocks();
    }
  });

  it('his setting cannot be read: the check-in is kept, and he is not counted', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Gauteng' });
    const pool = db.getPool('operational'), real = pool.query.bind(pool);
    vi.spyOn(pool, 'query').mockImplementation(((q: string, p: unknown[]) => /majita_map/.test(q) ? Promise.reject(new Error('down')) : real(q, p)) as never);
    expect(await checkin.storeCheckin(a, 'okay')).toEqual({ ok: true });
    expect(await counts()).toEqual({});
  });

  it('what the analytics store holds: a province, a day and a number, and only its own login can read it', async () => {
    const cols = (await owner.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'analytics' AND table_name = 'map_today' ORDER BY 1`)).rows.map((r) => r.column_name);
    expect(cols).toEqual(['day', 'n', 'province']);
    for (const p of [op, cl, au]) await expect(p.query('SELECT * FROM analytics.map_today')).rejects.toThrow(/permission denied/);
    await expect(an.query('DELETE FROM analytics.map_today')).rejects.toThrow(/permission denied/);
    await expect(an.query(`INSERT INTO analytics.map_today (province, day, n) VALUES ('Soweto', current_date, 1)`), 'only the nine provinces, or none').rejects.toThrow(/check constraint/);
  });

  it('shown: fewer than 10 is hidden, the rest is rounded to 5, and one hidden province cannot be worked out', async () => {
    const put = (rows: [string, number][]) => Promise.all(rows.map(([p, n]) => owner.query(`INSERT INTO analytics.map_today (province, day, n) VALUES ($1, (now() AT TIME ZONE 'Africa/Johannesburg')::date, $2)`, [p, n])));
    await put([['Gauteng', 9]]);
    expect((await map.mapToday()).nationalShownCount).toBeNull();
    await clear();
    await put([['Gauteng', 23], ['Limpopo', 9], ['none', 4]]);
    const s = await map.mapToday();
    expect(s.nationalShownCount).toBe(35);
    expect(s.provinces.find((p) => p.province === 'Gauteng')!.shownCount).toBe(25);
    expect(s.provinces.filter((p) => p.province !== 'Gauteng').every((p) => p.shownCount === null)).toBe(true);
    await clear();
    await put([['Eastern Cape', 20], ['Free State', 20], ['Gauteng', 20], ['KwaZulu-Natal', 20], ['Limpopo', 20], ['Mpumalanga', 20], ['Northern Cape', 3], ['North West', 20], ['Western Cape', 12]]);
    expect((await map.mapToday()).provinces.filter((p) => p.shownCount === null).map((p) => p.province)).toEqual(['Northern Cape', 'Western Cape']);
  });

  it('his download shows his setting and which check-ins were counted; the audit log never names his province', async () => {
    const a = await man();
    await map.setMap(a, { on: true, province: 'Mpumalanga' });
    await checkin.storeCheckin(a, 'okay');
    await settle(); // F178: without it the second count could be over first, and then the second one is the counted one
    await checkin.storeCheckin(a, 'okay');
    await settle(); // F113: the download was read with no wait at all for the count
    const x = JSON.parse(JSON.stringify(await rights.exportData(a)));
    expect(JSON.stringify(x)).toContain('Mpumalanga');
    expect(x.checkIns.map((c: { countedOnMap: boolean }) => c.countedOnMap)).toEqual([true, false]);
    const log = (await au.query(`SELECT * FROM audit.log WHERE at > now() - interval '1 minute'`)).rows;
    expect(JSON.stringify(log)).not.toContain('Mpumalanga');
  });

  it('F154: a page left open cannot turn it back on: a new province is kept only while his yes stands', async () => {
    const a = await man(), put = (body: unknown) => route.POST(event(a, body));
    await map.setMap(a, { on: true, province: 'Gauteng' });
    expect(await (await put({ province: 'Limpopo' })).json()).toEqual({ ok: true, on: true, province: 'Limpopo' });
    expect(await answers(a), 'moving is not a new yes').toEqual([true]);
    await map.setMap(a, { on: false }); // he stopped it on another page or phone
    const r = await put({ province: 'Gauteng' });
    expect([r.status, await r.json()]).toEqual([409, { ok: false, reason: 'stopped' }]);
    expect(await answers(a), 'his no is still his last answer').toEqual([true, false]);
    expect((await op.query(`SELECT province FROM operational.profiles WHERE account_id = $1`, [a])).rows[0].province).toBeNull();
    // his no and an old page's province at the same moment: whichever lands first, he ends off with nothing kept
    for (let i = 0; i < 8; i++) {
      await map.setMap(a, { on: true, province: 'Gauteng' });
      await Promise.all([map.setMap(a, { on: false }), put({ province: 'Limpopo' })]);
      expect(await map.mapSetting(a)).toEqual({ on: false, province: null });
      expect((await op.query(`SELECT province FROM operational.profiles WHERE account_id = $1`, [a])).rows[0].province).toBeNull();
    }
  });

  it('the address: signed in only; it takes a yes, a no and a known province, and gives rounded numbers only', async () => {
    expect((await route.GET(event(null))).status).toBe(401);
    expect((await route.POST(event(null, { on: true }))).status).toBe(401);
    const a = await man();
    for (const bad of [{}, { on: 'yes' }, { on: true, province: 'Soweto' }, { on: true, province: 'none' }, { on: true, who: 'someone else' }]) expect((await route.POST(event(a, bad))).status, JSON.stringify(bad)).toBe(400);
    expect(await answers(a)).toEqual([]);
    expect(await (await route.POST(event(a, { on: true, province: 'Gauteng' }))).json()).toEqual({ ok: true, on: true, province: 'Gauteng' });
    await checkin.storeCheckin(a, 'okay');
    await settle();
    const got = await (await route.GET(event(a))).json();
    expect(got).toMatchObject({ ok: true, on: true, province: 'Gauteng', checkedInToday: true, counted: true, national: null });
    expect(got.provinces).toHaveLength(9);
    expect(got.words, 'the words on record are the words the screen is given').toBe((await op.query(`SELECT w.wording FROM operational.consent_records r JOIN operational.consent_wordings w ON w.version = r.wording_version WHERE r.account_id = $1 AND r.purpose = 'majita_map'`, [a])).rows[0].wording.split('\n')[0]);
    expect(JSON.stringify(got)).not.toMatch(/"n":|raw/);
  });
});
