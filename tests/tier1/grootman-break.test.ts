import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F148 (GM-34, GM-45) — a grootman takes a break. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-break SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a grootman takes a break', () => {
  let id: typeof import('../../src/lib/server/identity'), b: typeof import('../../src/lib/server/grootman-break'), n: typeof import('../../src/lib/server/notifications');
  let gm: typeof import('../../src/lib/server/grootman'), td: typeof import('../../src/lib/server/today'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool;
  const join = async () => {
    const handle = 'B_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = (m: { id: string }, g: { id: string }) => op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.id, g.id]);
  const day = async (d: number) => (await op.query(`SELECT ((now() AT TIME ZONE 'Africa/Johannesburg')::date + $1::int)::text AS d`, [d])).rows[0].d as string;
  const heard = async (who: { id: string }, why: string) => (await n.listNotifications(who.id)).filter((x) => x.why === why);
  beforeAll(async () => {
    [id, b, n, gm, td, rights, log] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/notifications'), import('../../src/lib/server/grootman'), import('../../src/lib/server/today'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('only his own men are told, once; coming back is told too, and a second "I\'m back" does nothing', async () => {
    const [g, m1, m2, other] = await Promise.all([join(), join(), join(), join()]);
    await pair(m1, g); await pair(m2, g);
    expect(await b.takeBreak(other.id, null)).toEqual({ ok: false, reason: 'not_grootman' });
    expect(await b.takeBreak(g.id, null)).toEqual({ ok: true });
    expect(await b.breakNow(g.id)).toMatchObject({ backOn: null });
    expect(await b.grootmanAway(m1.id)).toEqual({ backOn: null });
    expect(await b.grootmanAway(other.id)).toBeNull();
    await expect.poll(async () => (await heard(m1, 'grootAway')).length + (await heard(m2, 'grootAway')).length).toBe(2);
    expect((await heard(m1, 'grootAway'))[0]).toMatchObject({ text: `${g.handle} is on a break. Your goals carry on.`, href: '/?screen=bigbro' });
    const back = await day(5);
    expect(await b.takeBreak(g.id, back)).toEqual({ ok: true }); // the same break with a day, not a second one
    expect(await b.grootmanAway(m2.id)).toEqual({ backOn: back });
    expect(await b.comeBack(g.id)).toBe(true);
    expect(await b.comeBack(g.id)).toBe(false);
    expect(await b.grootmanAway(m1.id)).toBeNull();
    await expect.poll(async () => (await heard(m1, 'grootBack')).length).toBe(1);
    expect(await heard(m1, 'grootAway')).toHaveLength(1);
    expect(await heard(other, 'grootAway')).toHaveLength(0);
    expect((await op.query('SELECT 1 FROM operational.grootman_breaks WHERE grootman_id = $1', [g.id])).rowCount).toBe(1);
  });

  it('a day must be from tomorrow to the last allowed; one whose day has come is over by itself, and a new one can start', async () => {
    const [g, m] = await Promise.all([join(), join()]);
    await pair(m, g);
    for (const d of [0, -1, b.MOST_DAYS + 1]) expect(await b.takeBreak(g.id, await day(d)), String(d)).toEqual({ ok: false, reason: 'bad_day' });
    expect(await b.breakNow(g.id)).toBeNull();
    expect(await b.takeBreak(g.id, await day(b.MOST_DAYS))).toEqual({ ok: true });
    await op.query(`UPDATE operational.grootman_breaks SET back_on = $2::date WHERE grootman_id = $1`, [g.id, await day(0)]); // its day is today: he is back
    expect(await b.breakNow(g.id)).toBeNull();
    expect(await b.grootmanAway(m.id)).toBeNull();
    expect(await b.comeBack(g.id)).toBe(false);
    expect(await b.takeBreak(g.id, null)).toEqual({ ok: true });
    const rows = (await op.query('SELECT ended_at IS NULL AS open FROM operational.grootman_breaks WHERE grootman_id = $1 ORDER BY captured_at', [g.id])).rows;
    expect(rows.map((r) => r.open)).toEqual([false, true]);
  });

  it('two taps at once make one break', async () => {
    const [g, m] = await Promise.all([join(), join()]);
    await pair(m, g);
    await Promise.all([1, 2, 3].map(() => b.takeBreak(g.id, null)));
    expect((await op.query('SELECT 1 FROM operational.grootman_breaks WHERE grootman_id = $1', [g.id])).rowCount).toBe(1);
    await expect.poll(async () => (await heard(m, 'grootAway')).length).toBe(1);
  });

  it('while he rests, a goal shared with him waits and Home does not ask him; it does again when he is back', async () => {
    const [g, m] = await Promise.all([join(), join()]);
    await pair(m, g);
    await b.takeBreak(g.id, null);
    expect((await gm.shareGoal(m.id, { title: 'Walk daily', step: 'before work', daysShowedUp: 1, consented: true })).ok).toBe(true);
    const asks = async () => (await td.today(g.id, 'member')).filter((w) => w.href === '/grootman/requests').length;
    expect(await asks()).toBe(0);
    expect((await gm.myMen(g.id))[0]).toMatchObject({ handle: m.handle, toCosign: 1 });
    await b.comeBack(g.id);
    expect(await asks()).toBe(1);
  });

  it('an admin sees which men have nobody walking with them; each one named sees the read; an ended pairing is not listed', async () => {
    const [g, m, past, admin] = await Promise.all([join(), join(), join(), join()]);
    await pair(m, g); await pair(past, g);
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1`, [past.id]);
    await b.takeBreak(g.id, null);
    expect(await b.menWithoutGrootman()).toBeGreaterThanOrEqual(1);
    const mine = (await b.restingGrootmen({ accountId: admin.id, role: 'admin' })).find((x) => x.grootman === g.handle);
    expect(mine).toMatchObject({ backOn: null, men: [m.handle] });
    for (const who of [m, g]) expect((await log.accessLogFor(who.id)).map((x) => x.purpose)).toContain('saw that a grootman is on a break, and who walks with him');
    expect(await log.accessLogFor(past.id)).toEqual([]);
  });

  it('his breaks are in his copy of his data and go with his account; every row says where it came from', async () => {
    const [g, m] = await Promise.all([join(), join()]);
    await pair(m, g);
    await b.takeBreak(g.id, null); await b.comeBack(g.id);
    const copy = await rights.exportData(g.id) as unknown as { grootman: { breaks: { endedAt: string | null }[] } };
    expect(copy.grootman.breaks).toHaveLength(1);
    expect(copy.grootman.breaks[0].endedAt).not.toBeNull();
    expect((await op.query('SELECT source, captured_at, pipeline_version FROM operational.grootman_breaks WHERE grootman_id = $1', [g.id])).rows[0]).toMatchObject({ source: 'app', pipeline_version: 'v0' });
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [g.id]);
    expect((await op.query('SELECT 1 FROM operational.grootman_breaks WHERE grootman_id = $1', [g.id])).rowCount).toBe(0);
  });
});
