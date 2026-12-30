import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/flexes.v0.json';

/** F439 (X-41) — a team's board of care actions: opt-in, team totals only, and a board with too few people looks like one with nothing on it. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 flexes SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('Flexes', () => {
  let f: typeof import('../../src/lib/server/flexes'), s: typeof import('../../src/lib/server/staff-choices'), owner: pg.Client;
  const one = async (role = 'moderator') => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['fx_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const choice = () => s.CHOICES.find((c) => c.id === 'flexes')!;
  /** he joined `days` ago */
  const join = async (id: string, days = 60, who: 'moderator' | 'grootman' = 'moderator') => { expect(await s.choose(id, [{ id: 'flexes', wording: choice().wording, yes: true }], who)).toBe(true); await owner.query(`UPDATE operational.staff_choices SET said_at = now() - make_interval(days => $2) WHERE account_id = $1`, [id, days]); };
  /** the Wednesday noon of the week `n` weeks before this one, South African time */
  const WEEK = `((date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg') - make_interval(weeks => $2) + interval '2 days 12 hours') AT TIME ZONE 'Africa/Johannesburg')`;
  const shift = (id: string, weeksAgo: number, note = true) => owner.query(`INSERT INTO operational.staff_shifts (account_id, started_at, ended_at, note_enc) VALUES ($1, ${WEEK} - interval '4 hours', ${WEEK}, ${note ? `'x'::bytea` : 'NULL'})`, [id, weeksAgo]);
  const fresh = async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'fx\\_%'`); await owner.query(`DELETE FROM operational.staff_choices WHERE what = 'flexes'`); };
  const team = async (n: number, days = 60) => { const all: string[] = []; for (let i = 0; i < n; i++) { const id = await one(); await join(id, days); all.push(id); } return all; };
  beforeAll(async () => {
    [f, s] = await Promise.all([import('../../src/lib/server/flexes'), import('../../src/lib/server/staff-choices')]); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await fresh(); await owner.end(); };
  });
  const HAND = cfg.actions.moderator[0].name;
  const of = async (id: string, name = HAND) => (await f.boardFor(id, 'moderator'))!.actions.find((a) => a.name === name)!.weeks;

  it('nobody has a board until he joins; a professional and an admin are not asked and can not join', async () => {
    await fresh(); const [m, pro, boss] = [await one(), await one('expert'), await one('admin')];
    expect(await f.boardFor(m, 'moderator')).toBeNull(); expect(await f.myPart(m, 'moderator')).toBeNull();
    for (const [id, who] of [[pro, 'expert'], [boss, 'admin']] as const) { expect((await s.myChoices(id, who)).map((c) => c.id)).not.toContain('flexes'); expect(await s.choose(id, [{ id: 'flexes', wording: choice().wording, yes: true }], who)).toBe(false); }
    await owner.query(`INSERT INTO operational.staff_choices (account_id, what, yes, wording) VALUES ($1, 'flexes', true, $2)`, [pro, choice().wording]); expect(await f.boardFor(pro, 'moderator')).toBeNull(); // even a line that should not be there
  });

  it('too few joined looks exactly like a team that did nothing; it never says which, or how many', async () => {
    await fresh(); const few = await team(cfg.fewestJoined - 1); await shift(few[0], 1); await shift(few[1], 2); const small = await f.boardFor(few[0], 'moderator');
    await fresh(); const idle = await team(cfg.fewestJoined); expect(await f.boardFor(idle[0], 'moderator')).toEqual(small); expect(small!.total).toBe(0);
    expect(JSON.stringify(small)).not.toMatch(/join|people|fewest/i);
  });

  it('one kind of care counts once a week for the whole team: doing it more, or more of them doing it, changes nothing', async () => {
    await fresh(); const t = await team(cfg.fewestJoined); await shift(t[0], 1); expect(await of(t[3])).toBe(1);
    for (let i = 0; i < 5; i++) await shift(t[0], 1); await shift(t[1], 1); expect(await of(t[3])).toBe(1);
    await shift(t[1], 3); expect(await of(t[3])).toBe(2); expect((await f.boardFor(t[3], 'moderator'))!.total).toBe(2);
    // this week is not finished, five weeks ago is too long ago, and a shift with no note is no handover
    await shift(t[0], 0); await shift(t[0], cfg.weeks + 1); await shift(t[2], 2, false); expect(await of(t[3])).toBe(2);
    expect((await f.myPart(t[0], 'moderator'))!.actions[0].weeks).toBe(1); expect((await f.myPart(t[3], 'moderator'))!.actions[0].weeks).toBe(0); // his own part, for himself
  });

  it('only what people who joined did, and only after they joined; leaving takes his part out', async () => {
    await fresh(); const t = await team(cfg.fewestJoined + 1), out = await one(); await shift(out, 1); expect(await of(t[0])).toBe(0);
    await join(out, 0); expect(await of(t[0])).toBe(0); // done before he joined
    await shift(t[1], 2); expect(await of(t[0])).toBe(1);
    expect(await s.choose(t[1], [{ id: 'flexes', wording: choice().wording, yes: false }], 'moderator')).toBe(true); expect(await of(t[0])).toBe(0); expect(await f.boardFor(t[1], 'moderator')).toBeNull();
  });

  it('a second look answered counts the same whichever way it went, and never for the man who asked', async () => {
    await fresh(); const t = await team(cfg.fewestJoined), man = await one('member'), APPEAL = cfg.actions.moderator[1].name;
    const look = async (outcome: string, weeksAgo: number) => {
      const n = (await owner.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, reason) VALUES ($1, 'removal', 'post', gen_random_uuid(), 'synthetic') RETURNING id`, [man])).rows[0].id;
      await owner.query(`INSERT INTO operational.second_looks (notice_id, account_id, outcome, outcome_reason, decided_by, decided_at) VALUES ($1, $3, $5, 'synthetic', $4, ${WEEK})`, [n, weeksAgo, man, t[0], outcome]);
    };
    await look('kept', 1); expect(await of(t[1], APPEAL)).toBe(1); await look('changed', 2); expect(await of(t[1], APPEAL)).toBe(2);
  });

  it('grootmen have a board of their own: support talks, and only while they walk with somebody', async () => {
    await fresh(); const g: string[] = [], admin = await one('admin');
    for (let i = 0; i < cfg.fewestJoined; i++) { const [x, man] = [await one('member'), await one('member')]; await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man, x]); await join(x, 60, 'grootman'); g.push(x); }
    await owner.query(`INSERT INTO operational.grootman_support (grootman_id, by_id, talked_on) VALUES ($1, $3, (${WEEK} AT TIME ZONE 'Africa/Johannesburg')::date)`, [g[0], 1, admin]);
    expect((await f.boardFor(g[1], 'grootman'))!).toMatchObject({ total: 1, actions: [{ weeks: 1 }] }); expect((await f.myPart(g[0], 'grootman'))!.actions[0].weeks).toBe(1); expect(await f.boardFor(g[1], 'moderator')).toBeNull();
    await owner.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [g[1]]); expect(await f.boardFor(g[1], 'grootman')).toBeNull(); expect((await f.boardFor(g[0], 'grootman'))!.total).toBe(0);
  });
});
