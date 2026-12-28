import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/crews-community.v0.json';
import { giveAwards, huddleAt, type Slot } from '../../src/lib/server/crew-huddles';

/**
 * F8 (Tier 1) — the weekly huddle (N90), monthly awards (MJ-34, MJ-35) and the merge offer (MJ-20). Real database. The clock is
 * passed in, so a huddle is really upcoming, on and over here.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 crew-huddles SKIPPED: database not configured.');
const T = cfg.crews, SUN = T.times[2], N = T.awardNames;
const at = (iso: string) => new Date(iso + '+02:00');
const min = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

describe('the clock and the giving, without a database', () => {
  it('finds the huddle on now or today, else the next one, in South African time', () => {
    const slots: Record<string, Slot> = T.huddle.slots, day = (iso: string) => huddleAt(slots[SUN], at(iso));
    expect(day('2027-01-03T15:59:00')).toEqual({ day: '2027-01-03', start: at('2027-01-03T16:00:00'), end: at('2027-01-03T17:00:00') });
    expect(day('2027-01-03T23:59:00').day).toBe('2027-01-03'); // still today's, now over
    expect(day('2027-01-04T00:01:00').day).toBe('2027-01-10');
    expect(day('2027-01-03T00:30:00').day).toBe('2027-01-03'); // Saturday evening in UTC
    expect(Object.keys(slots)).toEqual(T.times); // every time a man can pick has a day
  });
  it('gives every man exactly one: the most suggested, else the least used; a name no longer approved is never given', () => {
    const names = ['a', 'b', 'c'];
    const got = giveAwards(['x', 'y', 'z'], [{ to: 'x', name: 'b' }, { to: 'x', name: 'b' }, { to: 'x', name: 'a' }, { to: 'y', name: 'gone' }, { to: 'left', name: 'c' }], names);
    expect([...got.keys()]).toEqual(['x', 'y', 'z']);
    expect(got.get('x')).toBe('b');
    expect(new Set(got.values()).size).toBe(3);
    expect(giveAwards(['x'], [{ to: 'x', name: 'c' }, { to: 'x', name: 'a' }], names).get('x')).toBe('a'); // a tie never depends on the order they came in
    expect(giveAwards(Array.from({ length: 8 }, (_, i) => 'm' + i), [], names).size).toBe(8); // more men than names
  });
});

describe.skipIf(!HAVE_DB)('huddles, awards and merging (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), crews: typeof import('../../src/lib/server/crews');
  let hud: typeof import('../../src/lib/server/crew-huddles'), rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Client;
  let mod: { accountId: string; role: string };
  type Man = { handle: string; accountId: string };
  beforeAll(async () => {
    [id, auth, crews, hud, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/crews'), import('../../src/lib/server/crew-huddles'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    mod = { accountId: (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id, role: 'moderator' };
    await owner.query(`UPDATE operational.crews SET status = 'closed' WHERE status = 'open'`);
    await owner.query('DELETE FROM operational.crew_award_names');
    return async () => { await owner.end(); };
  });
  async function man(): Promise<Man> {
    const handle = 'ch_' + randomBytes(4).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    return { handle, accountId: (await auth.getSession((r as { sessionId: string }).sessionId))!.accountId };
  }
  async function crewOf(men: Man[], over: Partial<import('../../src/lib/server/crews').Picks> = {}) {
    const r = await crews.requestCrew(men[0].accountId, { theme: 'fatherhood', language: 'Afrikaans', time: SUN, province: null, ...over, name: 'Crew ' + randomBytes(3).toString('hex') });
    const crewId = (r as { id: string }).id;
    await crews.decideCrew(mod, crewId, { yes: true, reason: '' });
    for (const m of men.slice(1)) expect(await crews.joinCrew(m.accountId, crewId)).toEqual({ ok: true });
    return crewId;
  }
  it('F201 (GM-15): the crew\'s grootman backup takes no turn, opens when the man whose turn it is can\'t, and stands down when he may not stand by', async () => {
    const back = await import('../../src/lib/server/crew-backup'), men = [await man(), await man(), await man(), await man()], [groot, second] = men, crewId = await crewOf(men), other = await man();
    const s = at('2027-03-07T16:00:00'), h = async (m: Man, w = 0) => (await hud.huddle(m.accountId, crewId, min(s, -60 + w * 7 * 1440)))!;
    expect(await back.setBackup(groot.accountId, crewId, true)).toEqual({ ok: false, reason: 'not_grootman' });
    for (const g of [groot, second, other]) await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [(await man()).accountId, g.accountId]);
    expect(await back.setBackup(other.accountId, crewId, true)).toEqual({ ok: false, reason: 'not_found' }); // not in the crew
    expect(await back.setBackup(groot.accountId, crewId, true)).toEqual({ ok: true });
    expect(await back.setBackup(second.accountId, crewId, true)).toEqual({ ok: false, reason: 'taken' });
    for (let w = 0; w < 6; w++) expect((await h(men[2], w)).opener!.handle).not.toBe(groot.handle);
    expect((await h(men[2])).backup).toEqual({ handle: groot.handle, me: false }); expect((await h(groot)).backup).toEqual({ handle: groot.handle, me: true });
    const mine = await back.crewsIGuide(groot.accountId); expect(mine).toMatchObject([{ id: crewId, backup: 'me' }]); expect((await back.crewsIGuide(second.accountId))[0].backup).toBe('other');
    expect(JSON.stringify(mine)).not.toContain('body'); // no man's words on that page
    const opener = async (w = 0) => (await h(men[2], w)).opener!.handle, who = async (w = 0) => men[(await Promise.all(men.map(async (m) => (await h(m, w)).opener!.me))).indexOf(true)];
    const one = await who(); expect(await hud.cantOpen(one.accountId, crewId, min(s, -30))).toBe(true); expect(await opener()).toBe(groot.handle);
    expect(await hud.cantOpen(groot.accountId, crewId, min(s, -20))).toBe(true); const next = await opener(); expect([groot.handle, one.handle]).not.toContain(next); // he can't either: the next man
    const wk = await who(1); await owner.query(`INSERT INTO operational.grootman_breaks (grootman_id) VALUES ($1)`, [groot.accountId]);
    expect((await h(men[2], 1)).backup).toBeNull(); await hud.cantOpen(wk.accountId, crewId, min(s, 7 * 1440 - 30)); expect(await opener(1)).toBe(men[(men.indexOf(wk) + 1) % 4].handle); // on a break he is a man like the others: the turn simply goes on
    expect(await back.setBackup(groot.accountId, crewId, false)).toEqual({ ok: true }); expect(await back.setBackup(second.accountId, crewId, true)).toEqual({ ok: true });
    await crews.leaveCrew(second.accountId, crewId); expect((await h(men[2], 2)).backup).toBeNull();
  });
  const start = at('2027-03-07T16:00:00'); // a Sunday
  /** four men who have taken part since January 2027 */
  const inAwards = async (over = {}, n = 4) => { const men: Man[] = []; for (let i = 0; i < n; i++) men.push(await man()); const crewId = await crewOf(men, over); for (const m of men) await hud.awardsSwitch(m.accountId, crewId, true, at('2027-01-10T12:00:00')); return { men, crewId }; };
  const approve = async () => { for (const n of N.slice(0, 3)) await hud.decideAwardName(mod, n, true); };

  it('everyone sees who opens in advance; the turn moves each week; a man who can’t opens the way for the next', async () => {
    const men = [await man(), await man(), await man()], x = await man(), crewId = await crewOf(men);
    const opens = async (m: Man, w = 0) => (await hud.huddle(m.accountId, crewId, min(start, -60 + w * 7 * 1440)))!.opener!;
    const first = (await opens(men[0])).handle;
    expect((await opens(men[1])).handle).toBe(first);
    expect(new Set([first, (await opens(men[0], 1)).handle, (await opens(men[0], 2)).handle]).size).toBe(3);
    const o = men.find((m) => m.handle === first)!, others = men.filter((m) => m !== o);
    expect((await opens(o)).me).toBe(true);
    // the turn stays his when the number of men changes
    const late = await man();
    await crews.joinCrew(late.accountId, crewId);
    expect((await opens(men[1])).handle).toBe(first);
    await crews.leaveCrew(late.accountId, crewId);
    expect((await opens(men[1])).handle).toBe(first);
    expect(await hud.cantOpen(others[0].accountId, crewId, start)).toBe(false); // not his turn
    expect(await hud.cantOpen(o.accountId, crewId, start)).toBe(true);
    const second = (await opens(o)).handle;
    expect(second).not.toBe(first);
    // the opener leaves: another man's turn, at once
    await crews.leaveCrew(men.find((m) => m.handle === second)!.accountId, crewId);
    expect((await opens(o)).handle).toBe(men.find((m) => m.handle !== first && m.handle !== second)!.handle);
    expect(await hud.huddle(x.accountId, crewId, start)).toBeNull();
    expect(await hud.closeHuddle(x.accountId, crewId, start)).toBe(false);
    expect(await hud.here(x.accountId, crewId, start)).toBeNull();
  });

  it('a man who hid his name and a man who blocked him read exactly the same: a turn with no name', async () => {
    const a = await man(), b = await man(), crewId = await crewOf([a, b]), now = min(start, 10);
    const own = (await hud.huddle(a.accountId, crewId, now))!.opener!.me ? a : b, other = own === a ? b : a;
    const seen = async () => (await hud.huddle(other.accountId, crewId, now))!;
    expect((await seen()).opener).toEqual({ handle: own.handle, me: false });
    await crews.setMine(own.accountId, crewId, { hideRow: true });
    const hidden = await seen();
    expect(hidden.opener).toEqual({ handle: null, me: false });
    expect((await hud.huddle(own.accountId, crewId, now))!.opener!.me).toBe(true);
    await crews.setMine(own.accountId, crewId, { hideRow: false });
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [own.accountId, other.accountId]);
    expect(await seen()).toEqual(hidden);
  });

  it('opens and ends by the clock; shows only what was said in it; only the man who opens can close it early', async () => {
    const a = await man(), b = await man(), crewId = await crewOf([a, b]);
    const say = async (m: Man, body: string, when: Date) => { const r = await crews.sayInCrew(m.accountId, crewId, body); await owner.query('UPDATE operational.posts SET created_at = $2 WHERE id = $1', [(r as { postId: string }).postId, when]); };
    await say(a, 'before', min(start, -5)); await say(b, 'in it', min(start, 5));
    expect(await hud.huddle(a.accountId, crewId, min(start, -1))).toMatchObject({ state: 'upcoming', messages: [], mayClose: false });
    const live = (await hud.huddle(a.accountId, crewId, min(start, 10)))!;
    expect(live.state).toBe('live');
    expect(live.messages.map((m) => m.body)).toEqual(['in it']);
    const [o, other] = live.opener!.me ? [a, b] : [b, a];
    expect(await hud.closeHuddle(o.accountId, crewId, min(start, -1))).toBe(false);
    expect(await hud.closeHuddle(other.accountId, crewId, min(start, 20))).toBe(false);
    expect(await hud.closeHuddle(o.accountId, crewId, min(start, 20))).toBe(true);
    await say(a, 'after', min(start, 30));
    const over = (await hud.huddle(a.accountId, crewId, min(start, 40)))!;
    expect(over.state).toBe('ended');
    expect(over.messages.map((m) => m.body)).toEqual(['in it']);
    expect(await hud.cantOpen(o.accountId, crewId, min(start, 40))).toBe(false);
    expect((await hud.huddle(a.accountId, crewId, min(start, 7 * 1440 + 61)))!.state).toBe('ended'); // the hour is up by itself
  });

  it('F389 (GM-16): a quiet huddle is said to the man who opens only, after ten minutes, never in a small crew, and never who or how many', async () => {
    const men = [await man(), await man(), await man(), await man()], crewId = await crewOf(men), see = async (m: Man, mins: number) => (await hud.huddle(m.accountId, crewId, min(start, mins)))!;
    const first = await see(men[0], 1), opens = men.find((m) => first.opener!.me ? m === men[0] : m.handle === first.opener!.handle)!, rest = men.filter((m) => m !== opens);
    for (const m of [opens, rest[0]]) await hud.here(m.accountId, crewId, min(start, 1));
    expect((await see(opens, 9)).quiet).toBe(false); const q = await see(opens, 10); expect(q.quiet).toBe(true); expect(Object.keys(q)).not.toContain('men');
    expect((await see(rest[0], 10)).quiet).toBe(false); // nobody else is told
    await hud.here(rest[1].accountId, crewId, min(start, 11)); expect((await see(opens, 12)).quiet).toBe(false); expect((await see(opens, 61)).quiet).toBe(false);
    const few = [await man(), await man(), await man()], small = await crewOf(few), all = await Promise.all(few.map((m) => hud.huddle(m.accountId, small, min(start, 20)))); expect(all.filter((h) => h!.opener?.me)).toHaveLength(1); expect(all.some((h) => h!.quiet)).toBe(false);
  });

  it('showing up counts after 15 minutes, once, and the crew is never told who was there', async () => {
    const a = await man(), b = await man(), crewId = await crewOf([a, b]);
    const days = async () => (await owner.query(`SELECT 1 FROM operational.show_up_days WHERE account_id = $1 AND day = '2027-03-07'`, [a.accountId])).rowCount;
    expect(await hud.here(a.accountId, crewId, min(start, -1))).toBeNull();
    expect(await hud.here(a.accountId, crewId, min(start, 1))).toMatchObject({ counted: false });
    expect(await hud.here(a.accountId, crewId, min(start, 15))).toMatchObject({ counted: false });
    expect(await days()).toBe(0);
    await (await import('../../src/lib/server/man-power')).setManPower(a.accountId, { on: true });
    expect(await hud.here(a.accountId, crewId, min(start, 16))).toEqual({ counted: true, manPower: { points: 5, did: 'showing up', dayFull: false } }); // F9
    expect(await hud.here(a.accountId, crewId, min(start, 17))).toEqual({ counted: true, manPower: null });
    expect(await days()).toBe(1);
    expect(JSON.stringify(await hud.huddle(b.accountId, crewId, min(start, 18)))).not.toMatch(/present|counted|first_at/i);
    expect((await rights.exportData(a.accountId)).crews.huddles).toHaveLength(1);
  });

  it('no award name is used until a person said yes to it', async () => {
    const { men: [a], crewId } = await inAwards();
    expect((await hud.awards(a.accountId, crewId, start))!.state).toBe('no_names');
    expect(await hud.decideAwardName({ accountId: a.accountId, role: 'member' }, N[0], true)).toBe(false);
    expect(await hud.decideAwardName(mod, 'made up', true)).toBe(false);
    expect(await hud.awardNames({ role: 'member' })).toEqual([]);
    { await hud.decideAwardName(mod, N[3], true); const at = async (role: string) => (await hud.awardNames({ role })).find((n) => n.name === N[3])!; expect(Object.keys(await at('moderator')).sort()).toEqual(['name', 'ok']); expect(await at('admin')).toMatchObject({ ok: true, at: expect.any(String), by: (await owner.query('SELECT handle FROM operational.accounts WHERE id = $1', [mod.accountId])).rows[0].handle }); } // F405
    await approve();
    await hud.decideAwardName(mod, N[3], false);
    expect((await hud.awards(a.accountId, crewId, start))!.suggest.names).toEqual(N.slice(0, 3));
  });

  it('awards: only for men who opted in, one each, from last month’s private suggestions, and off takes his away', async () => {
    await approve();
    const { men: [a, b, d, e], crewId } = await inAwards(), out = await man();
    await crews.joinCrew(out.accountId, crewId);
    const feb = at('2027-02-10T12:00:00'), mar = at('2027-03-01T00:30:00');
    expect(await hud.awards(out.accountId, crewId, mar)).toMatchObject({ state: 'off', given: [], suggest: { men: [] } });
    expect(await hud.suggestAwards(out.accountId, crewId, [{ handle: a.handle, name: N[0] }], feb)).toEqual({ ok: false, reason: 'awards_off' });
    expect(await hud.suggestAwards(a.accountId, crewId, [{ handle: b.handle, name: N[0] }, { handle: b.handle, name: N[1] }], feb)).toEqual({ ok: false, reason: 'bad_request' });
    // a man who is not taking part, himself, and a name nobody approved: skipped, and he is told how many
    expect(await hud.suggestAwards(a.accountId, crewId, [{ handle: out.handle, name: N[0] }, { handle: a.handle, name: N[0] }, { handle: b.handle, name: N[4] }], feb)).toEqual({ ok: true, skipped: 3 });
    expect((await owner.query('SELECT 1 FROM operational.crew_award_picks WHERE crew_id = $1', [crewId])).rowCount).toBe(0);
    for (const n of [N[0], N[2]]) expect(await hud.suggestAwards(a.accountId, crewId, [{ handle: b.handle, name: n }], feb)).toEqual({ ok: true, skipped: 0 }); // he changed his mind
    expect((await hud.awards(a.accountId, crewId, feb))!).toMatchObject({ next: '2027-03-01', suggest: { men: expect.arrayContaining([{ handle: b.handle, pick: N[2] }]) } });
    const his = (await hud.awards(b.accountId, crewId, feb))!; // he can't see it coming
    expect(his.suggest.men.map((m) => m.pick)).toEqual([null, null, null]);
    expect(Object.keys(his).sort()).toEqual(['given', 'next', 'on', 'state', 'suggest']);
    const both = await Promise.all([hud.awards(a.accountId, crewId, mar), hud.awards(d.accountId, crewId, mar)]); // two look at once
    for (const x of both) { expect(x!.given).toHaveLength(4); expect(new Set(x!.given.map((g) => g.name)).size).toBe(3); }
    expect(both[0]!.given.find((g) => g.handle === b.handle)!.name).toBe(N[2]);
    expect(Object.keys(both[0]!.given[0]).sort()).toEqual(['handle', 'me', 'name']); // no counts, no suggester
    // BM-26: the same award in his own list, for him alone, with nothing about who suggested it
    const his2 = await hud.myAwards(b.accountId, mar);
    expect(his2.awards.map((x) => x.month)).toEqual(['2027-03-01', '2027-02-01']); // February's was given when he looked then
    expect(his2.awards[0]).toEqual({ crewId, crew: expect.any(String), month: '2027-03-01', name: N[2] });
    expect(await hud.myAwards(out.accountId, mar)).toEqual({ inCrew: true, awards: [] });
    expect(await hud.myAwards((await man()).accountId, mar)).toEqual({ inCrew: false, awards: [] });
    // one man off: three are left, and three could work out who suggested what
    await hud.awardsSwitch(b.accountId, crewId, false);
    expect(await hud.awards(a.accountId, crewId, mar)).toMatchObject({ state: 'few_men', given: [], suggest: { men: [] } });
    expect((await owner.query('SELECT 1 FROM operational.crew_award_picks WHERE $1 IN (from_id, to_id)', [b.accountId])).rowCount).toBe(0);
    expect((await owner.query('SELECT 1 FROM operational.crew_awards WHERE account_id = $1', [b.accountId])).rowCount).toBe(0);
    await crews.leaveCrew(e.accountId, crewId);
    expect((await owner.query('SELECT 1 FROM operational.crew_awards WHERE account_id = $1', [e.accountId])).rowCount).toBe(0);
  });

  it('my awards (BM-26): given when he looks there first; months stay, newest first; a name a person took back is gone; off empties it', async () => {
    await approve();
    const { men: [a, b], crewId } = await inAwards(), apr = at('2027-04-02T12:00:00');
    const mar = await hud.myAwards(a.accountId, at('2027-03-02T12:00:00'));
    expect(mar.awards).toHaveLength(1);
    expect((await hud.awards(b.accountId, crewId, at('2027-03-02T12:00:00')))!.given).toHaveLength(4); // for everybody, not only for him
    const both = (await hud.myAwards(a.accountId, apr)).awards;
    expect(both.map((x) => x.month)).toEqual(['2027-04-01', '2027-03-01']);
    await owner.query(`UPDATE operational.crew_awards SET name = $3 WHERE crew_id = $1 AND account_id = $2 AND month = '2027-03-01'`, [crewId, a.accountId, N[1]]);
    await hud.decideAwardName(mod, N[1], false);
    expect((await hud.myAwards(a.accountId, apr)).awards.some((x) => x.name === N[1])).toBe(false);
    await approve();
    await hud.awardsSwitch(a.accountId, crewId, false);
    expect((await hud.myAwards(a.accountId, apr)).awards).toEqual([]);
  });

  it('my awards (BM-26): from both his crews; off in one, or leaving and coming back, takes only that crew’s away', async () => {
    await approve();
    const { men, crewId: one } = await inAwards(), him = men[0], mar = at('2027-03-02T12:00:00');
    const rest = [await man(), await man(), await man()], two = await crewOf([rest[0], him, ...rest.slice(1)]);
    for (const m of [him, ...rest]) await hud.awardsSwitch(m.accountId, two, true, at('2027-01-10T12:00:00'));
    const crewsOf = async () => (await hud.myAwards(him.accountId, mar)).awards.map((x) => x.crewId).sort();
    expect(await crewsOf()).toEqual([one, two].sort());
    await hud.awardsSwitch(him.accountId, two, false);
    expect(await crewsOf()).toEqual([one]);
    await crews.leaveCrew(him.accountId, one);
    expect(await hud.myAwards(him.accountId, mar)).toMatchObject({ awards: [], inCrew: true });
    expect(await crews.joinCrew(him.accountId, one)).toEqual({ ok: true });
    expect(await crewsOf()).toEqual([]);
  });

  it('awards: every man gets one even when nobody suggested; a man who joined in this month waits for the next; a name taken back is replaced', async () => {
    await approve();
    const { men, crewId } = await inAwards(), late = await man(), apr = at('2027-04-02T09:00:00');
    await crews.joinCrew(late.accountId, crewId);
    await hud.awardsSwitch(late.accountId, crewId, true, at('2027-04-01T08:00:00'));
    const seen = (await hud.awards(late.accountId, crewId, apr))!;
    expect(seen.given.map((g) => g.handle).sort()).toEqual(men.map((m) => m.handle).sort());
    const taken = seen.given[0];
    await hud.decideAwardName(mod, N[3], true);
    await hud.decideAwardName(mod, taken.name, false);
    const after = (await hud.awards(late.accountId, crewId, apr))!;
    expect(after.given).toHaveLength(4);
    expect(after.given.map((g) => g.name)).not.toContain(taken.name);
    expect(await hud.awards(late.accountId, crewId, apr)).toEqual(after); // and it stays
    expect((await hud.awards(late.accountId, crewId, at('2027-05-01T09:00:00')))!.given).toHaveLength(5);
    await owner.query('DELETE FROM operational.crew_award_names');
  });

  it('a crew on a private theme has awards only when more than half of the men want them', async () => {
    await approve();
    const { men, crewId } = await inAwards(), rest: Man[] = [];
    for (let i = 0; i < 4; i++) { const m = await man(); rest.push(m); await crews.joinCrew(m.accountId, crewId); }
    await owner.query(`UPDATE operational.crews SET theme = 'habits' WHERE id = $1`, [crewId]); // F131: a crew from before the private theme was switched off
    expect((await hud.awards(men[0].accountId, crewId, start))!.state).toBe('group_off'); // four of eight
    await hud.awardsSwitch(rest[0].accountId, crewId, true);
    expect((await hud.awards(men[0].accountId, crewId, start))!.state).toBe('on');
  });

  it('merge: of two crews the same size only one is offered the other; a yes sent twice is still a yes; a refused crew is not offered again', async () => {
    const same = { theme: 'faith', language: 'Setswana' };
    if (!T.themes.some((t) => t.id === same.theme)) same.theme = T.themes.find((t) => !t.sensitive)!.id;
    const one = [await man(), await man()], two = [await man(), await man()], x = await crewOf(one, same), y = await crewOf(two, same);
    const offers = [await hud.mergeOffer(one[0].accountId, x), await hud.mergeOffer(two[0].accountId, y)];
    expect(offers.filter(Boolean)).toHaveLength(1);
    const [m, from, to] = offers[0] ? [one[0], x, y] : [two[0], y, x];
    expect(await hud.mergeOffer(m.accountId, from, [to])).toBeNull();
    expect(await hud.joinThem(m.accountId, from, to)).toEqual({ ok: true });
    expect(await hud.joinThem(m.accountId, from, to)).toEqual({ ok: true }); // the first answer was lost
    expect((await crews.myCrews(m.accountId)).crews.map((c) => c.id)).toEqual([to]);
  });

  it('merge: a small crew is offered one like it; his yes moves only him; no two crews are offered each other', async () => {
    const same = { theme: 'body', language: 'isiXhosa' };
    const a = await man(), b = await man(), small = await crewOf([a, b], same);
    expect(await hud.mergeOffer(a.accountId, small)).toBeNull(); // no other crew like it
    const tiny = await man(), one = await crewOf([tiny], same);
    const offer = (await hud.mergeOffer(tiny.accountId, one))!;
    expect(offer.id).toBe(small);
    expect(JSON.stringify(offer)).not.toMatch(/count|member|code/i);
    expect(await hud.mergeOffer(a.accountId, small)).toBeNull(); // the bigger one is not offered the smaller one
    expect(await hud.stayAsWeAre(tiny.accountId, one)).toBe(true);
    expect(await hud.mergeOffer(tiny.accountId, one)).toBeNull(); // he said stay: not asked again for a month
    await owner.query('UPDATE operational.crew_members SET stay_until = current_date WHERE account_id = $1', [tiny.accountId]);
    expect((await hud.mergeOffer(tiny.accountId, one))!.id).toBe(small);
    expect(await hud.joinThem(a.accountId, small, one)).toEqual({ ok: false, reason: 'not_open' });
    const x = await man();
    expect(await hud.joinThem(x.accountId, one, small)).toEqual({ ok: false, reason: 'not_found' });
    // a man in it who blocked him: no move, and he is still in his own crew
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [b.accountId, tiny.accountId]);
    expect(await hud.joinThem(tiny.accountId, one, small)).toEqual({ ok: false, reason: 'not_open' });
    expect((await crews.myCrews(tiny.accountId)).crews.map((c) => c.id)).toEqual([one]);
    await owner.query('DELETE FROM operational.dm_blocks WHERE blocker_id = $1', [b.accountId]);
    expect(await hud.joinThem(tiny.accountId, one, small)).toEqual({ ok: true });
    expect((await crews.myCrews(tiny.accountId)).crews.map((c) => c.id)).toEqual([small]);
    expect((await crews.crewPage(a.accountId, small))!.members).toHaveLength(3);
    // four men is not small any more
    const four = [await man(), await man(), await man(), await man()], big = await crewOf(four, same);
    expect(await hud.mergeOffer(four[0].accountId, big)).toBeNull();
    expect((await hud.mergeOffer(a.accountId, small))!.id).toBe(big);
  });
});
