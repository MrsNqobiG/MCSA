import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F435 (BM-09, GM-11; Δ135) — a man asks his grootman to check in weekly on a Plan: he sees only the start and the ticks. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 weekly-ask SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a weekly check-in on a Plan', () => {
  let id: typeof import('../../src/lib/server/identity'), W: typeof import('../../src/lib/server/weekly-ask'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'W_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = async (man: Man, g: Man) => (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
  const two = async () => { const [man, g] = [await join(), await join()]; return { man, g, m: await pair(man, g) }; };
  const plan = (days = 3, first = true, ref: string = randomUUID()) => ({ ref, started: '2026-12-01', days, first });
  const heard = async (g: Man) => (await n.listNotifications(g.id)).filter((k) => k.why === 'weeklyAsked').length;
  beforeAll(async () => {
    [id, W, n, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/weekly-ask'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('his grootman sees the start and the ticks, follows a new tick, and is told once, however often he asks', async () => {
    const { man, g, m } = await two(), p = plan();
    expect(await Promise.all([1, 2, 3].map(() => W.askWeekly(man.id, p)))).toEqual(['ok', 'ok', 'ok']);
    expect(await W.weeklyFor(g.id)).toEqual({ [m]: [{ startedOn: '2026-12-01', days: 3 }] });
    expect(await W.askWeekly(man.id, { ...p, days: 4, first: false })).toBe('ok'); expect((await W.weeklyFor(g.id))[m]).toEqual([{ startedOn: '2026-12-01', days: 4 }]);
    const [mine] = await W.myWeekly(man.id); expect(mine).toMatchObject({ ref: p.ref, days: 4, by: g.handle });
    expect(await W.stopWeekly(g.id, mine.id)).toBe(false); expect(await W.stopWeekly(man.id, mine.id)).toBe(true); expect(await W.weeklyFor(g.id)).toEqual({});
    await expect.poll(() => heard(g)).toBe(1); await W.askWeekly(man.id, p); await new Promise((r) => setTimeout(r, 300)); expect(await heard(g)).toBe(1);
    expect((await n.listNotifications(g.id)).find((k) => k.why === 'weeklyAsked')).toMatchObject({ href: '/grootman' });
  });

  it('once stopped, a new tick does not start it again: only his own tap does', async () => {
    const { man, g } = await two(), p = plan(); await W.askWeekly(man.id, p); await W.stopWeekly(man.id, (await W.myWeekly(man.id))[0].id);
    expect(await W.askWeekly(man.id, { ...p, days: 9, first: false })).toBe('not_asked'); expect(await W.weeklyFor(g.id)).toEqual({});
  });

  it('it ends with the pairing: the grootman sees nothing more, a new one sees nothing until he is asked', async () => {
    const { man, g, m } = await two(), next = await join(), p = plan(); await W.askWeekly(man.id, p);
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]); expect(await W.weeklyFor(g.id)).toEqual({});
    expect((await W.myWeekly(man.id))[0].by).toBeNull(); expect(await W.askWeekly(man.id, { ...p, first: false })).toBe('not_asked'); expect(await W.askWeekly(man.id, p)).toBe('no_grootman');
    const m2 = await pair(man, next); expect(await W.weeklyFor(next.id)).toEqual({}); expect(await W.askWeekly(man.id, p)).toBe('ok');
    expect(Object.keys(await W.weeklyFor(next.id))).toEqual([m2]); expect(await W.weeklyFor(g.id)).toEqual({}); expect(await W.myWeekly(man.id)).toHaveLength(1);
  });

  it('a man without a grootman can ask nobody, and at most ten Plans are on at once', async () => {
    const alone = await join(); expect(await W.askWeekly(alone.id, plan())).toBe('no_grootman');
    const { man } = await two(); const got = []; for (let i = 0; i < 11; i++) got.push(await W.askWeekly(man.id, plan())); expect(got.slice(9)).toEqual(['ok', 'too_many']);
  });

  it('nothing about the Plan but the start and the ticks is stored; it is in his copy, not in the grootman\'s, and goes with his account', async () => {
    const { man, g } = await two(); await W.askWeekly(man.id, plan(7));
    const cols = Object.keys((await op.query('SELECT * FROM operational.weekly_asks WHERE owner_id = $1', [man.id])).rows[0]).sort();
    expect(cols).toEqual(['captured_at', 'days_ticked', 'derived_from', 'id', 'mentorship_id', 'owner_id', 'pipeline_version', 'plan_ref', 'source', 'started_on', 'ticked_at', 'wording_version']);
    const of = async (x: Man) => (await rights.exportData(x.id) as unknown as { grootman: { weeklyCheckInsYouAskedFor: object[] } }).grootman.weeklyCheckInsYouAskedFor;
    expect(await of(man)).toEqual([{ planStartedOn: '2026-12-01', daysTicked: 7, grootman: g.handle }]); expect(await of(g)).toEqual([]);
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [man.id]); expect((await op.query('SELECT 1 FROM operational.weekly_asks WHERE owner_id = $1', [man.id])).rowCount).toBe(0);
  });
});
