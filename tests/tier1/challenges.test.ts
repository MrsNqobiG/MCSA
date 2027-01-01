import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/man-power.v0.json';
import { seasonOf } from '../../src/lib/server/challenges';

/**
 * F9 (Tier 1) — Man Power (PF-03, PF-05, BM-25) and Fireside challenges (MJ-25 to MJ-31). Real database; the clock is passed in.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 challenges SKIPPED: database not configured.');
const DAY = 86_400_000, at = (iso: string) => new Date(iso + '+02:00'), plus = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

it('a season is a quarter, in South African time', () => {
  expect(seasonOf(at('2027-03-31T23:59:00'))).toEqual({ start: at('2027-01-01T00:00:00'), end: at('2027-04-01T00:00:00'), label: 'January to March 2027' });
  expect(seasonOf(at('2027-04-01T00:00:00')).label).toBe('April to June 2027');
  expect(seasonOf(at('2026-12-31T23:00:00')).end).toEqual(at('2027-01-01T00:00:00'));
});

describe.skipIf(!HAVE_DB)('Man Power and challenges (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), mp: typeof import('../../src/lib/server/man-power');
  let ch: typeof import('../../src/lib/server/challenges'), rights: typeof import('../../src/lib/server/rights'), learn: typeof import('../../src/lib/server/learn'), notifs: typeof import('../../src/lib/server/notifications');
  let owner: pg.Client;
  type Man = { handle: string; accountId: string };
  beforeAll(async () => {
    [id, auth, mp, ch, rights, learn, notifs] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/man-power'), import('../../src/lib/server/challenges'), import('../../src/lib/server/rights'), import('../../src/lib/server/learn'), import('../../src/lib/server/notifications')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    await owner.query('DELETE FROM operational.fireside_challenges');
    return async () => { await owner.query(`DELETE FROM operational.rooms WHERE id LIKE 't-%'`); await owner.end(); }; // other tests count the private rooms
  });
  async function man(points = 0): Promise<Man> {
    const handle = 'mp_' + randomBytes(4).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    const m = { handle, accountId: (await auth.getSession((r as { sessionId: string }).sessionId))!.accountId };
    if (points) { await mp.setManPower(m.accountId, { on: true }); await owner.query(`INSERT INTO operational.man_power_earned (account_id, day, kind, points, earned_at) SELECT $1, d::date, 'backed', 5, d FROM generate_series('2026-01-01'::timestamptz, '2026-01-01'::timestamptz + make_interval(days => $2 - 1), '1 day') d`, [m.accountId, points / 5]); }
    return m;
  }
  /** an open Fireside with a name of its own; `c-` rooms are off a profile until he says so, so tests that read names use `t-` */
  async function room(over: { tier?: string; wall?: boolean; id?: string } = {}): Promise<string> {
    const r = over.id ?? 't-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive, wall) VALUES ($1, $2, 'x', $3, $4, $5) ON CONFLICT DO NOTHING`, [r, 'Room ' + r, over.tier ?? 'open', (over.tier ?? 'open') !== 'open', over.wall ?? false]);
    return r;
  }
  const join = async (r: string, ...men: Man[]) => { for (const m of men) await owner.query('INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [r, m.accountId]); };
  const now = at('2027-02-01T12:00:00');
  /** three men a side are needed for a result: these add themselves and no Man Power */
  let crowd: Man[] | null = null;
  async function fill(cid: string, ra: string, rb: string) {
    if (!crowd) { crowd = []; for (let i = 0; i < 6; i++) { const m = await man(); await mp.setManPower(m.accountId, { on: true }); crowd.push(m); } }
    for (const [i, m] of crowd.entries()) { await join(i < 3 ? ra : rb, m); expect(await ch.choosePart(m.accountId, cid, { play: i < 3 ? 'from' : 'to', cheer: null }, now)).toEqual({ ok: true }); }
  }
  /** two Firesides with a running challenge, a man in each */
  async function running(pa = 10, pb = 10, when = now) {
    const [a, b] = [await man(pa), await man(pb)], [ra, rb] = [await room(), await room()];
    await join(ra, a); await join(rb, b);
    const s = await ch.sendChallenge(a.accountId, { from: ra, to: rb, theme: 'braai' }, when) as { ok: true; id: string };
    expect(s.ok).toBe(true);
    expect(await ch.acceptChallenge(b.accountId, s.id, when)).toEqual({ ok: true });
    return { a, b, ra, rb, id: s.id };
  }
  const won = async (m: Man, cid: string, when = plus(now, 8)) => (await ch.challengePage(m.accountId, cid, when))!.won;

  it('Man Power: nothing until he switches it on; each kind once a day; 25 a day at most; only he reads it', async () => {
    const m = await man(), d = at('2027-02-01T23:30:00');
    expect(await mp.earn(m.accountId, 'backed', d)).toBeNull();
    expect(await mp.myManPower(m.accountId, d)).toEqual({ on: false, paused: false, total: 0, todayFull: false, recent: [] });
    await mp.setManPower(m.accountId, { on: true });
    expect(await mp.earn(m.accountId, 'backed', d)).toEqual({ points: 5, did: 'backing a brother', dayFull: false });
    expect(await Promise.all([mp.earn(m.accountId, 'backed', d), mp.earn(m.accountId, 'backed', d)])).toEqual([null, null]);
    await mp.earn(m.accountId, 'learned', d); await mp.earn(m.accountId, 'showed_up', d);
    expect(await mp.earn(m.accountId, 'action', d)).toEqual({ points: 10, did: 'a real-life action, confirmed', dayFull: true });
    expect(await mp.myManPower(m.accountId, d)).toMatchObject({ on: true, total: cfg.dayMax, todayFull: true });
    expect(await mp.earn(m.accountId, 'backed', at('2027-02-02T00:10:00'))).toMatchObject({ points: 5, dayFull: false }); // a new day here, still the 1st in UTC
    const x = JSON.stringify(await rights.exportData(m.accountId));
    expect(x).toContain('"manPower"');
    // off: kept and paused, and nothing more is earned; on again: it is all there; off and cleared: gone
    await mp.setManPower(m.accountId, { on: false, keep: true });
    expect(await mp.earn(m.accountId, 'learned', at('2027-02-05T10:00:00'))).toBeNull();
    expect(await mp.myManPower(m.accountId)).toMatchObject({ on: false, paused: true, total: 0, recent: [] });
    await mp.setManPower(m.accountId, { on: true });
    expect((await mp.myManPower(m.accountId)).total).toBe(30);
    await mp.setManPower(m.accountId, { on: false, keep: false });
    expect((await owner.query('SELECT 1 FROM operational.man_power_earned WHERE account_id = $1', [m.accountId])).rowCount).toBe(0);
  });

  it('a finished lesson earns; reading it again does not', async () => {
    const m = await man(); await mp.setManPower(m.accountId, { on: true });
    expect(await learn.saveLessonProgress(m.accountId, 'track', 1)).toBe(true); // further than before: the route decides if the track is finished
    expect(await learn.saveLessonProgress(m.accountId, 'track', 1)).toBe(false);
    expect(await learn.saveLessonProgress(m.accountId, 'track', 0)).toBe(false);
    expect(await learn.saveLessonProgress(m.accountId, 'track', 2)).toBe(true);
  });

  it('only open Firesides take part: never a sensitive, private or crew room, a wall, or one that says something private', async () => {
    const a = await man(), mine = await room(); await join(mine, a);
    const never = [await room({ tier: 'sensitive' }), await room({ tier: 'private' }), await room({ tier: 'crew' }), await room({ wall: true }), await room({ id: 'mind' }), await room({ id: 'faith' }), await room({ id: 'bmj' })];
    const seen = async () => (await ch.challengeHome(a.accountId, now)).firesides.map((f) => f.id);
    expect(await seen()).toContain(mine);
    const seenIn = never.filter((_, i) => i !== 1); // the private one: the database itself refuses a man without his own consent
    for (const r of seenIn) await join(r, a);
    for (const r of never) {
      expect(await seen(), r).not.toContain(r);
      expect(await ch.sendChallenge(a.accountId, { from: mine, to: r, theme: 'braai' }, now), r).toEqual({ ok: false, reason: 'not_found' });
      expect(await ch.sendChallenge(a.accountId, { from: r, to: mine, theme: 'braai' }, now), r).toEqual({ ok: false, reason: 'not_found' });
    }
  });

  it('send and accept: only men in each Fireside; one at a time, even when two are sent at once; an invite lets go by itself', async () => {
    const [a, b, x] = [await man(), await man(), await man()], [ra, rb, rc] = [await room(), await room(), await room()];
    await join(ra, a); await join(rb, b); await join(rc, a);
    expect(await ch.sendChallenge(x.accountId, { from: ra, to: rb, theme: 'braai' }, now)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await ch.sendChallenge(a.accountId, { from: ra, to: ra, theme: 'braai' }, now)).toEqual({ ok: false, reason: 'bad_request' });
    const two = await Promise.all([ch.sendChallenge(a.accountId, { from: ra, to: rb, theme: 'braai' }, now), ch.sendChallenge(a.accountId, { from: ra, to: rc, theme: 'rugby' }, now)]);
    expect(two.filter((r) => r.ok)).toHaveLength(1);
    expect(two.find((r) => !r.ok)).toEqual({ ok: false, reason: 'busy' });
    await owner.query('DELETE FROM operational.fireside_challenges WHERE from_room = $1', [ra]);
    const cid = (await ch.sendChallenge(a.accountId, { from: ra, to: rb, theme: 'braai' }, now) as { id: string }).id;
    expect(await ch.challengePage(x.accountId, cid, now)).toBeNull(); // not his business until it runs
    expect(await ch.acceptChallenge(a.accountId, cid, now)).toEqual({ ok: false, reason: 'not_found' }); // not for his own side
    // one man's "no thanks" is his own
    expect(await ch.hideChallenge(b.accountId, cid)).toEqual({ ok: true });
    expect((await ch.challengeHome(b.accountId, now)).on.map((c) => c.id)).not.toContain(cid);
    expect((await ch.challengePage(a.accountId, cid, now))!.phase).toBe('invited');
    // nobody answers
    expect((await ch.challengePage(a.accountId, cid, plus(now, 4)))!.phase).toBe('lapsed');
    expect(await ch.acceptChallenge(b.accountId, cid, plus(now, 4))).toEqual({ ok: false, reason: 'too_late' });
    const from = ra;
    expect(await ch.sendChallenge(a.accountId, { from, to: rb, theme: 'braai' }, plus(now, 4))).toEqual({ ok: false, reason: 'asked_lately' });
    const again = await ch.sendChallenge(a.accountId, { from, to: rb, theme: 'braai' }, plus(now, 8)) as { ok: true; id: string };
    expect(again.ok).toBe(true);
    expect(await Promise.all([ch.acceptChallenge(b.accountId, again.id, plus(now, 8)), ch.acceptChallenge(b.accountId, again.id, plus(now, 9))])).toEqual([{ ok: true }, { ok: true }]); // twice is once
    const ends = (await owner.query('SELECT ends_at - starts_at = $2::interval AS week FROM operational.fireside_challenges WHERE id = $1', [again.id, '7 days'])).rows[0];
    expect(ends.week).toBe(true);
  });

  it('L1604: the challenge he sent, still waiting, sent again is that same one; anything else about it, or another man, is told the truth: busy', async () => {
    const [a, mate, b] = [await man(), await man(), await man()], [ra, rb, rc] = [await room(), await room(), await room()];
    await join(ra, a, mate); await join(rb, b);
    const send = (m: Man, to = rb, theme = 'braai') => ch.sendChallenge(m.accountId, { from: ra, to, theme }, now);
    const first = await send(a) as { ok: true; id: string };
    expect(first.ok).toBe(true);
    expect(await send(a)).toEqual(first);
    for (const r of [await send(mate), await send(a, rc), await send(a, rb, 'rugby')]) expect(r).toEqual({ ok: false, reason: 'busy' });
    expect((await owner.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'challenge.sent'`, [a.accountId])).rows[0].n).toBe(1);
    expect((await owner.query(`SELECT count(*)::int n FROM operational.fireside_challenges WHERE from_room = $1`, [ra])).rows[0].n).toBe(1);
  });

  it('play counts in full, cheer counts half, a tie is a draw, and no number is ever stored or returned', async () => {
    // 20 play against 15 play + 10 cheer = 20: a draw
    const one = await running(20, 15), c = await man(10);
    await fill(one.id, one.ra, one.rb);
    await ch.choosePart(one.a.accountId, one.id, { play: 'from', cheer: null }, now);
    await ch.choosePart(one.b.accountId, one.id, { play: 'to', cheer: null }, now);
    expect(await ch.choosePart(c.accountId, one.id, { play: null, cheer: 'to' }, now)).toEqual({ ok: true });
    expect(await won(one.a, one.id, plus(now, 6))).toBeNull();
    const page = (await ch.challengePage(one.a.accountId, one.id, plus(now, 8)))!;
    expect(page.won).toBe('draw');
    expect(Object.keys(page).sort()).toEqual(['answerBy', 'blurb', 'endsAt', 'id', 'me', 'phase', 'sides', 'theme', 'won']);
    expect(Object.keys(page.sides.to).sort()).toEqual(['cheering', 'id', 'mine', 'more', 'name', 'playing']);
  });

  it('five more, played, is a win; the same five after the end are not counted', async () => {
    const two = await running(20, 15), late = await running(20, 15), d = await man(20);
    for (const x of [two, late]) { await fill(x.id, x.ra, x.rb); await ch.choosePart(x.a.accountId, x.id, { play: 'from', cheer: null }, now); await ch.choosePart(x.b.accountId, x.id, { play: 'to', cheer: null }, now); }
    await join(two.rb, d);
    await ch.choosePart(d.accountId, two.id, { play: null, cheer: 'to' }, now);
    expect(await won(two.a, two.id)).toBe('to'); // 20 against 15 + 10
    await owner.query(`INSERT INTO operational.man_power_earned (account_id, day, kind, points, earned_at) VALUES ($1, '2027-02-09', 'action', 10, '2027-02-09T10:00:00Z')`, [late.b.accountId]);
    expect(await won(late.a, late.id, plus(now, 10))).toBe('from');
  });

  it('a man with Man Power off adds nothing; one who left the Fireside no longer plays for it; with nobody in it there is no result', async () => {
    const x = await running(20, 50); await fill(x.id, x.ra, x.rb);
    await ch.choosePart(x.a.accountId, x.id, { play: 'from', cheer: null }, now);
    await ch.choosePart(x.b.accountId, x.id, { play: 'to', cheer: null }, now);
    await mp.setManPower(x.b.accountId, { on: false, keep: true });
    expect(await won(x.a, x.id)).toBe('from');
    const y = await running(20, 50); await fill(y.id, y.ra, y.rb);
    await ch.choosePart(y.a.accountId, y.id, { play: 'from', cheer: null }, now);
    await ch.choosePart(y.b.accountId, y.id, { play: 'to', cheer: null }, now);
    await owner.query('DELETE FROM operational.room_members WHERE account_id = $1', [y.b.accountId]); // the row only, as a moderator's tool might
    expect(await won(y.a, y.id)).toBe('from');
    // one man each would tell each of them whose total is higher: no result, and not on the board
    const z = await running(20, 10);
    await ch.choosePart(z.a.accountId, z.id, { play: 'from', cheer: null }, now); await ch.choosePart(z.b.accountId, z.id, { play: 'to', cheer: null }, now);
    expect(await won(z.a, z.id)).toBe('nobody');
    expect((await ch.leaderboard(plus(now, 8))).rows.map((r) => r.id)).not.toContain(z.ra);
  });

  it('who may play or cheer: his own side; in both, one of each; from outside only cheer, one challenge at a time', async () => {
    const x = await running(), y = await running(), out = await man(), dual = await man();
    await join(x.ra, dual); await join(x.rb, dual);
    const pick = (m: Man, c: string, play: 'from' | 'to' | null, cheer: 'from' | 'to' | null, when = now) => ch.choosePart(m.accountId, c, { play, cheer }, when);
    expect(await pick(x.a, x.id, 'to', null)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await pick(x.a, x.id, null, 'to')).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await pick(x.a, x.id, 'from', 'to')).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await pick(dual, x.id, 'from', 'from')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await pick(dual, x.id, 'from', 'to')).toEqual({ ok: true });
    expect((await ch.challengePage(dual.accountId, x.id, now))!.me).toMatchObject({ play: 'from', cheer: 'to' });
    expect(await pick(out, x.id, 'from', null)).toEqual({ ok: false, reason: 'not_allowed' });
    const both = await Promise.all([pick(out, x.id, null, 'from'), pick(out, y.id, null, 'from')]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(both.find((r) => !r.ok)).toEqual({ ok: false, reason: 'one_cheer' });
    const [inIt, other] = both[0].ok ? [x.id, y.id] : [y.id, x.id];
    expect(await pick(out, inIt, null, null)).toEqual({ ok: true }); // he steps out, and may cheer elsewhere
    expect(await pick(out, other, null, 'to')).toEqual({ ok: true });
    expect(await pick(out, other, null, 'from', plus(now, 7))).toEqual({ ok: false, reason: 'too_late' });
  });

  it('names: not a man who hides that Fireside, not one between whom there is a block, and never a total', async () => {
    const x = await running(), hides = await man(35), c = await man();
    await join(x.ra, hides);
    for (const m of [hides, x.a]) await ch.choosePart(m.accountId, x.id, { play: 'from', cheer: null }, now);
    const names = async (m: Man) => (await ch.challengePage(m.accountId, x.id, now))!.sides.from.playing;
    expect((await names(c)).sort()).toEqual([hides.handle, x.a.handle].sort());
    await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, show_on_profile) VALUES ($1, $2, false)`, [hides.accountId, x.ra]);
    expect(await names(c)).toEqual([x.a.handle]);
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [x.a.accountId, c.accountId]);
    expect(await names(c)).toEqual([]);
    expect(JSON.stringify(await ch.challengePage(hides.accountId, x.id, now))).not.toMatch(/\b35\b|points|total|score/i);
    // a room members asked for: off his profile until he says so, so he is not named here either
    const cr = await room({ id: 'c-' + randomBytes(5).toString('hex') }), other = await room(), p = await man(); await join(cr, p); await join(other, c);
    const s = await ch.sendChallenge(p.accountId, { from: cr, to: other, theme: 'rugby' }, now) as { id: string };
    await ch.acceptChallenge(c.accountId, s.id, now); await ch.choosePart(p.accountId, s.id, { play: 'from', cheer: null }, now);
    expect((await ch.challengePage(c.accountId, s.id, now))!.sides.from.playing).toEqual([]);
  });

  it('review of F9: hiding a Fireside and then leaving it does not name him; names end with the challenge', async () => {
    const { leaveRoom, joinRoom } = await import('../../src/lib/server/posts');
    const x = await running(), him = await man(20), c = await man(), real = 'growth';
    await room({ id: real }); await joinRoom(him.accountId, real);
    await owner.query(`UPDATE operational.fireside_challenges SET from_room = $2 WHERE id = $1`, [x.id, real]);
    await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, show_on_profile) VALUES ($1, $2, false)`, [him.accountId, real]);
    expect(await ch.choosePart(him.accountId, x.id, { play: 'from', cheer: null }, now)).toEqual({ ok: true });
    const all = async (when = now) => JSON.stringify(await ch.challengePage(c.accountId, x.id, when));
    expect(await all()).not.toContain(him.handle);
    expect(await leaveRoom(him.accountId, real)).toBe(true);
    expect(await all()).not.toContain(him.handle);
    expect((await owner.query('SELECT 1 FROM operational.challenge_parts WHERE account_id = $1', [him.accountId])).rowCount).toBe(0);
    // a man whose membership went another way is not named as playing either
    await ch.choosePart(x.b.accountId, x.id, { play: 'to', cheer: null }, now);
    expect(await all()).toContain(x.b.handle);
    await owner.query('DELETE FROM operational.room_members WHERE account_id = $1', [x.b.accountId]);
    expect(await all()).not.toContain(x.b.handle);
    await join(x.rb, x.b);
    expect(await all(plus(now, 8))).not.toContain(x.b.handle);
  });

  it('review of F9: a Fireside that becomes sensitive during a challenge leaves the list, the page and the choice at once', async () => {
    const x = await running(), c = await man();
    await owner.query(`UPDATE operational.rooms SET sensitive = true, tier = 'sensitive' WHERE id = $1`, [x.rb]);
    expect(await ch.challengePage(c.accountId, x.id, now)).toBeNull();
    expect((await ch.challengeHome(c.accountId, now)).on.map((l) => l.id)).not.toContain(x.id);
    expect(await ch.choosePart(c.accountId, x.id, { play: null, cheer: 'from' }, now)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('review of F9: an invite never holds the Fireside it was sent to; two yeses can’t start two challenges; he can’t answer himself', async () => {
    const [a, b, c] = [await man(), await man(), await man()], [ra, rb, rc, rd] = [await room(), await room(), await room(), await room()];
    await join(ra, a); await join(rb, b, a); await join(rc, c); await join(rd, c);
    const s1 = await ch.sendChallenge(a.accountId, { from: ra, to: rb, theme: 'braai' }, now) as { id: string };
    const s2 = await ch.sendChallenge(c.accountId, { from: rc, to: rb, theme: 'rugby' }, now) as { id: string };
    const s3 = await ch.sendChallenge(b.accountId, { from: rb, to: rd, theme: 'soccer' }, now) as { ok: boolean; id: string };
    expect(s3.ok).toBe(true); // asked twice, and still free to ask
    expect((await ch.challengePage(a.accountId, s1.id, now))!.me.mayAccept).toBe(false);
    expect(await ch.acceptChallenge(a.accountId, s1.id, now)).toEqual({ ok: false, reason: 'not_allowed' });
    const yes = await Promise.all([ch.acceptChallenge(b.accountId, s1.id, now), ch.acceptChallenge(b.accountId, s2.id, now), ch.acceptChallenge(c.accountId, s3.id, now)]);
    expect(yes.filter((r) => r.ok)).toHaveLength(1);
    expect(yes.filter((r) => !r.ok)).toEqual([{ ok: false, reason: 'busy' }, { ok: false, reason: 'busy' }]);
  });

  it('review of F9: five sent in a day is enough; a refused try is not counted', async () => {
    const a = await man(), from = await room(), to = await room(); await join(from, a);
    for (let i = 0; i < 5; i++) { expect((await ch.sendChallenge(a.accountId, { from, to: await room(), theme: 'braai' }, now)).ok).toBe(true); expect((await ch.sendChallenge(a.accountId, { from, to, theme: 'braai' }, now))).toEqual({ ok: false, reason: 'busy' }); await owner.query(`UPDATE operational.fireside_challenges SET answer_by = sent_at WHERE from_room = $1`, [from]); }
    expect(await ch.sendChallenge(a.accountId, { from, to, theme: 'braai' }, now)).toEqual({ ok: false, reason: 'sent_enough' });
    expect((await ch.sendChallenge(a.accountId, { from, to, theme: 'braai' }, plus(now, 1.1))).ok).toBe(true);
  });

  it('the board ranks Firesides by this season’s record; the same record shares a place; an invite let go is not on it', async () => {
    await owner.query('DELETE FROM operational.fireside_challenges');
    const summer = at('2028-01-05T12:00:00'), [r1, r2, r3, r4] = [await room(), await room(), await room(), await room()];
    const done = (n: number, from: string, to: string, outcome: string | null, d: Date) => owner.query(`INSERT INTO operational.fireside_challenges (id, from_room, to_room, theme, sent_at, answer_by, starts_at, ends_at, outcome) VALUES ($1, $2, $3, 'braai', $4::timestamptz, $4::timestamptz, $5, $6, $7)`,
      ['ch-' + String(n).padStart(10, '0'), from, to, d, outcome ? plus(d, -7) : null, outcome ? d : null, outcome]);
    await done(1, r1, r2, 'from', summer); await done(2, r1, r2, 'from', plus(summer, 8)); await done(3, r3, r4, 'draw', plus(summer, 9));
    await done(4, r2, r1, 'from', at('2027-12-31T12:00:00')); await done(5, r2, r4, null, summer); await done(6, r3, r1, 'nobody', summer);
    const b = await ch.leaderboard(plus(summer, 20));
    expect(b.season).toBe('January to March 2028');
    expect(b.rows.map((r) => [r.place, r.id])).toEqual([[1, r1], ...[r3, r4].sort((x, y) => ('Room ' + x).localeCompare('Room ' + y)).map((r) => [2, r]), [4, r2]]);
    expect(b.rows[0]).toMatchObject({ wins: 2, draws: 0, losses: 0, streak: 2 });
    expect((await ch.leaderboard(at('2028-04-02T12:00:00'))).rows).toEqual([]);
    await owner.query(`UPDATE operational.rooms SET sensitive = true, tier = 'sensitive' WHERE id = $1`, [r1]);
    expect((await ch.leaderboard(plus(summer, 20))).rows.map((r) => r.id)).not.toContain(r1); // it became sensitive: off the board
  });

  it('the result is worked out once, and every man in it is told once; the notices name no Fireside', async () => {
    const x = await running(20, 10), quiet = await man(), off = await man();
    await ch.choosePart(off.accountId, x.id, { play: null, cheer: 'to' }, now);
    await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, notify) VALUES ($1, $2, false)`, [off.accountId, x.rb]);
    await ch.choosePart(x.a.accountId, x.id, { play: 'from', cheer: null }, now);
    const done = await Promise.all([ch.settle(plus(now, 8)), ch.settle(plus(now, 8)), ch.settle(plus(now, 8))]);
    expect(done.reduce((s, n) => s + n, 0)).toBeGreaterThanOrEqual(1);
    const told = (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND ref = $2 AND why = 'challenge_part'`, [x.a.accountId, x.id])).rows;
    expect(told).toEqual([{ text: notifs.lines.challengeDone() }]);
    expect((await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [off.accountId])).rowCount).toBe(0); // he switched that Fireside's notices off
    // the whole Fireside hears of an invite, but not a man who switched that Fireside's notices off, and not the sender
    const [ra, rb] = [await room(), await room()], b = await man(); await join(ra, x.a); await join(rb, b, quiet, x.a);
    await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, notify) VALUES ($1, $2, false)`, [quiet.accountId, rb]);
    const s = await ch.sendChallenge(x.a.accountId, { from: ra, to: rb, theme: 'soccer' }, now) as { id: string };
    const heard = async () => (await owner.query(`SELECT account_id FROM operational.notifications WHERE ref = $1`, [s.id])).rows.map((r) => r.account_id);
    await expect.poll(heard).toEqual([b.accountId]);
  });

  it('his export holds his own part and nobody else’s; deletion takes it', async () => {
    const x = await running(10, 10);
    await ch.choosePart(x.a.accountId, x.id, { play: 'from', cheer: null }, now);
    await ch.choosePart(x.b.accountId, x.id, { play: 'to', cheer: null }, now);
    const e = await rights.exportData(x.a.accountId);
    expect(e.challenges.parts).toEqual([expect.objectContaining({ challengeId: x.id, part: 'play' })]);
    expect(e.challenges.sent).toHaveLength(1);
    expect(JSON.stringify(e.challenges)).not.toContain(x.b.handle);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [x.a.accountId]);
    expect((await owner.query(`SELECT 1 FROM operational.challenge_parts WHERE challenge_id = $1`, [x.id])).rowCount).toBe(1);
    expect((await owner.query(`SELECT sent_by FROM operational.fireside_challenges WHERE id = $1`, [x.id])).rows[0].sent_by).toBeNull();
  });
});
