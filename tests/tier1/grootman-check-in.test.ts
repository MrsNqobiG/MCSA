import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F153 (GM-13) — a grootman and his man plan a time to talk. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-check-in SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('planning a time to talk', () => {
  let id: typeof import('../../src/lib/server/identity'), c: typeof import('../../src/lib/server/grootman-check-in'), n: typeof import('../../src/lib/server/notifications');
  let brk: typeof import('../../src/lib/server/grootman-break'), dm: typeof import('../../src/lib/server/dm'), rights: typeof import('../../src/lib/server/rights'), op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'C_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  /** a pair; `talk`: they have a conversation already, so both may write */
  const pair = async (talk = true) => {
    const [man, g] = [await join(), await join()];
    const m = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
    if (talk) await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]);
    return { man, g, m };
  };
  const day = (d: number) => new Date(Date.now() + 2 * 3_600_000 + d * 86_400_000).toISOString().slice(0, 10);
  const heard = async (who: Man, why: string) => (await n.listNotifications(who.id)).filter((k) => k.why === why).length;
  const plan = async (who: Man, m: string) => (await c.checkInView(who.id, m))!.plan;
  const move = (m: string, by: string) => op.query(`UPDATE operational.grootman_check_ins SET starts_at = now() + $2::interval WHERE mentorship_id = $1`, [m, by]);
  beforeAll(async () => {
    [id, c, n, brk, dm, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-check-in'), import('../../src/lib/server/notifications'), import('../../src/lib/server/grootman-break'), import('../../src/lib/server/dm'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('one suggests, the other says yes; both see the same South African time, and it is in both men\'s copies', async () => {
    const { man, g, m } = await pair();
    expect(await c.suggest(man.id, m, day(2), '18:30', true)).toEqual({ ok: true });
    const his = (await plan(g, m))!;
    expect(his).toMatchObject({ mine: false, accepted: false, past: false, remindMe: false, at: new Date(`${day(2)}T16:30:00Z`).toISOString() });
    expect(await c.sayYes(man.id, m, his.id, false)).toEqual({ ok: false, reason: 'changed' }); // never his own yes for the other
    expect(await c.sayYes(g.id, m, his.id, false)).toEqual({ ok: true });
    expect(await plan(man, m)).toMatchObject({ mine: true, accepted: true, remindMe: true });
    await expect.poll(async () => [await heard(g, 'checkInAsked'), await heard(man, 'checkInYes')]).toEqual([1, 1]);
    expect((await n.listNotifications(g.id)).find((k) => k.why === 'checkInAsked')).toMatchObject({ href: `/grootman/check-in/${m}` });
    expect(Object.keys(await c.plansOf(g.id))).toEqual([m]);
    expect((await rights.exportData(man.id) as unknown as { grootman: { checkIns: unknown[] } }).grootman.checkIns).toEqual([{ with: g.handle, at: his.at, agreed: true, suggestedByYou: true, reminder: true }]);
  });

  it('another time takes the old one\'s place: a yes to the old one is refused, and the yes is asked again', async () => {
    const { man, g, m } = await pair();
    await c.suggest(man.id, m, day(2), '18:30', false);
    const old = (await plan(g, m))!;
    expect(await c.suggest(g.id, m, day(3), '07:00', false)).toEqual({ ok: true });
    expect(await c.sayYes(g.id, m, old.id, false)).toEqual({ ok: false, reason: 'changed' });
    const now = (await plan(man, m))!;
    expect(now).toMatchObject({ mine: false, accepted: false });
    // both at once: a yes and a call-off, one plan; only one of them counts
    const r = await Promise.all([c.sayYes(man.id, m, now.id, false), c.sayYes(man.id, m, now.id, false)]);
    expect(r).toEqual([{ ok: true }, { ok: true }]); expect(await c.sayYes(man.id, m, now.id, false)).toEqual({ ok: true }); // F500: the same yes again is a yes
    await expect.poll(() => heard(g, 'checkInYes')).toBe(1); await new Promise((d) => setTimeout(d, 200)); expect(await heard(g, 'checkInYes')).toBe(1); // told once
    expect(await c.callOff(man.id, m, now.id)).toEqual({ ok: true });
    expect(await plan(g, m)).toBeNull();
    expect(await c.callOff(g.id, m, now.id)).toEqual({ ok: false, reason: 'changed' });
    await expect.poll(() => heard(g, 'checkInOff')).toBe(1);
  });

  it('F500: the same time sent twice asks once and a yes to it stands; one that waited never takes the place of a time he has not seen', async () => {
    const { man, g, m } = await pair();
    expect(await c.suggest(man.id, m, day(2), '18:30', false, '')).toEqual({ ok: true });
    const his = (await plan(g, m))!; await c.sayYes(g.id, m, his.id, false);
    expect(await c.suggest(man.id, m, day(2), '18:30', true, '')).toEqual({ ok: true }); expect(await plan(man, m)).toMatchObject({ id: his.id, accepted: true, remindMe: true });
    await new Promise((d) => setTimeout(d, 200)); expect(await heard(g, 'checkInAsked')).toBe(1);
    expect(await c.suggest(man.id, m, day(4), '10:00', false, '')).toEqual({ ok: false, reason: 'changed' }); expect((await plan(man, m))!.id).toBe(his.id);
    expect(await c.suggest(man.id, m, day(4), '10:00', false, his.id)).toEqual({ ok: true }); expect(await plan(man, m)).toMatchObject({ accepted: false });
  });

  it('nobody outside the pair can see, suggest, agree or call off', async () => {
    const { man, g, m } = await pair(), other = await join();
    await c.suggest(man.id, m, day(1), '12:00', false);
    const p = (await plan(g, m))!;
    expect(await c.checkInView(other.id, m)).toBeNull();
    for (const r of [await c.suggest(other.id, m, day(2), '12:00', false), await c.sayYes(other.id, m, p.id, false), await c.callOff(other.id, m, p.id)]) expect(r).toEqual({ ok: false, reason: 'not_yours' });
    expect(await plan(g, m)).toEqual(p);
    // another pair's id with this plan's id does nothing either
    const b = await pair();
    expect(await c.callOff(b.man.id, b.m, p.id)).toEqual({ ok: false, reason: 'changed' });
  });

  it('it opens nothing new: no messages between them, no plan; a block closes it and tells nobody', async () => {
    const shut = await pair(false);
    expect(await c.checkInView(shut.man.id, shut.m)).toMatchObject({ open: 'no_messages' });
    expect(await c.suggest(shut.man.id, shut.m, day(1), '12:00', false)).toEqual({ ok: false, reason: 'closed' });
    const { man, g, m } = await pair();
    await c.suggest(man.id, m, day(1), '12:00', true); await c.sayYes(g.id, m, (await plan(g, m))!.id, true);
    await dm.setBlock(g.id, man.handle, true);
    const [a, b] = [await c.checkInView(man.id, m), await c.checkInView(g.id, m)];
    if (a?.active) { expect(a.open).toBe('no_messages'); expect(b!.open).toBe('no_messages'); } // the same words for both: it never says who
    await move(m, '30 minutes'); await c.sweepCheckIns();
    expect([await heard(man, 'checkInSoon'), await heard(g, 'checkInSoon')]).toEqual([0, 0]);
  });

  it('only a time that is still to come, on the list, and not too far', async () => {
    const { man, m } = await pair();
    for (const [d, t] of [[day(-1), '12:00'], [day(60), '12:00'], [day(2), '03:00'], [day(2), '12:07'], ['2026-02-31', '12:00'], [day(2), '']]) expect(await c.suggest(man.id, m, d, t, false), `${d} ${t}`).toEqual({ ok: false, reason: 'bad_time' });
  });

  it('a reminder goes once, only to the one who asked, and only for a time both agreed; the plan is gone the day after', async () => {
    const { man, g, m } = await pair();
    await c.suggest(man.id, m, day(1), '12:00', true);
    await move(m, '30 minutes'); await c.sweepCheckIns();
    expect(await heard(man, 'checkInSoon')).toBe(0); // not agreed
    await c.sayYes(g.id, m, (await plan(g, m))!.id, false);
    await move(m, '3 hours'); await c.sweepCheckIns();
    expect(await heard(man, 'checkInSoon')).toBe(0); // too early
    await move(m, '30 minutes'); await Promise.all([c.sweepCheckIns(), c.sweepCheckIns(), c.sweepCheckIns()]);
    expect([await heard(man, 'checkInSoon'), await heard(g, 'checkInSoon')]).toEqual([1, 0]);
    await move(m, '-1 hour'); await c.sweepCheckIns();
    expect(await plan(man, m)).toMatchObject({ past: true });
    expect(await c.plansOf(man.id)).toEqual({});
    await move(m, '-25 hours'); await c.sweepCheckIns();
    expect(await plan(man, m)).toBeNull();
  });

  it('a break calls the time off and nothing is planned until he is back; an ended pair keeps nothing', async () => {
    const { man, g, m } = await pair();
    await c.suggest(man.id, m, day(1), '12:00', true);
    await brk.takeBreak(g.id, null);
    expect(await c.checkInView(man.id, m)).toMatchObject({ open: 'break', plan: null });
    expect(await c.suggest(man.id, m, day(1), '12:00', false)).toEqual({ ok: false, reason: 'closed' });
    await brk.comeBack(g.id);
    expect(await c.suggest(man.id, m, day(1), '12:00', false)).toEqual({ ok: true });
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]);
    expect(await c.checkInView(man.id, m)).toMatchObject({ active: false, plan: null });
    expect(await c.suggest(man.id, m, day(1), '12:00', false)).toEqual({ ok: false, reason: 'closed' });
    await c.sweepCheckIns();
    expect((await op.query('SELECT 1 FROM operational.grootman_check_ins WHERE mentorship_id = $1', [m])).rowCount).toBe(0);
  });
});
