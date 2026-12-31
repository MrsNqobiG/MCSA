import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { oldestReport } from '../helpers/oldest-report';
import cfg from '../../config/walls.v0.json';

/**
 * F2 (N96, MJ-17, N97, N102, N103): the Wins wall, Pass it down and shoutouts, on a real database. Operator: "never ranked";
 * counts are the author's alone (25 Oct); "Try this too" only if the author ticked it, and he sees a count, never who;
 * pros get no shoutouts; block works everywhere.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 walls SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('wins, questions and shoutouts (F2)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let walls: typeof import('../../src/lib/server/walls');
  let shout: typeof import('../../src/lib/server/shoutouts');
  let feed: typeof import('../../src/lib/server/feed');
  let one: typeof import('../../src/lib/server/one-post');
  let reactions: typeof import('../../src/lib/server/reactions');
  let reports: typeof import('../../src/lib/server/reports');
  let rights: typeof import('../../src/lib/server/rights');
  let dm: typeof import('../../src/lib/server/dm');
  let n: typeof import('../../src/lib/server/notifications');
  let rally: typeof import('../../src/lib/server/rally');
  let prefs: typeof import('../../src/lib/server/room-prefs');
  let health: typeof import('../../src/lib/server/room-health');
  let owner: pg.Pool;
  type Man = { accountId: string; handle: string; role: string };
  const join = async (role: 'member' | 'expert' = 'member', all = false): Promise<Man> => {
    const handle = 'WL_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, all, all, all] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle, role };
  };
  const win = async (m: Man, over: Partial<{ body: string; theme: string; othersCanTry: boolean; clientRef: string }> = {}) => {
    const r = await walls.postWin(m.accountId, { body: 'a step ' + randomBytes(4).toString('hex'), theme: 'Fatherhood', othersCanTry: false, ...over });
    if (!r.ok) throw new Error(r.reason);
    return r.postId;
  };
  const wall = async (m: Man, theme?: string) => (await walls.winsWall(m.accountId, { theme })).items;
  const question = async (m: Man) => ((await walls.askQuestion(m.accountId, 'How did you handle it?')) as { postId: string }).postId;
  const answer = async (m: Man, q: string) => ((await posts.createPost({ accountId: m.accountId, roomId: cfg.passdown.id, body: 'I slept on it', parentId: q })) as { postId: string }).postId;
  const mentor = (g: Man, m: Man) => owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.accountId, g.accountId]);
  const q1 = async (sql: string, args: unknown[]) => (await owner.query(sql, args)).rows[0];

  beforeAll(async () => {
    [id, posts, walls, shout, feed, one, reactions, reports, rights, dm, n, rally, prefs, health] = await Promise.all([
      import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/walls'), import('../../src/lib/server/shoutouts'),
      import('../../src/lib/server/feed'), import('../../src/lib/server/one-post'), import('../../src/lib/server/reactions'), import('../../src/lib/server/reports'),
      import('../../src/lib/server/rights'), import('../../src/lib/server/dm'), import('../../src/lib/server/notifications'),
      import('../../src/lib/server/rally'), import('../../src/lib/server/room-prefs'), import('../../src/lib/server/room-health')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
  });

  describe('the Wins wall', () => {
    it('a win is there for another man, under its theme, newest first however many react to the older one', async () => {
      const a = await join(), b = await join();
      const first = await win(a), second = await win(a, { theme: 'Skills & work' });
      for (const kind of ['respect', 'solidarity'] as const) await reactions.setReaction(b.accountId, first, kind, true);
      const seen = (await wall(b)).filter((w) => w.handle === a.handle);
      expect(seen.map((w) => w.id)).toEqual([second, first]);
      expect(seen[1]).toMatchObject({ theme: 'Fatherhood', mine: false, myRespect: true, mySolidarity: true, own: null, counts: null });
      expect((await wall(b, 'Skills & work')).some((w) => w.id === first)).toBe(false);
      expect((await wall(b, 'Skills & work'))[0].id).toBe(second);
      expect((await wall(b, 'not a theme')).some((w) => w.id === first)).toBe(true);
      expect((await wall(a)).find((w) => w.id === first)?.counts).toEqual({ respectN: 1, solidarityN: 1 });
      await (await import('../../src/lib/server/one-post')).setShowCounts(a.accountId, first, true); // F4: he shows them
      expect((await wall(b)).find((w) => w.id === first)).toMatchObject({ counts: { respectN: 1, solidarityN: 1 }, own: null });
    });
    it('pages by time, never repeating or skipping one', async () => {
      const a = await join();
      const mine: string[] = [];
      for (let i = 0; i < cfg.perPage + 3; i++) mine.push(await win(a, { theme: 'Relationships' }));
      await owner.query(`UPDATE operational.posts SET created_at = date_trunc('second', now()) + interval '1 hour' WHERE id = ANY($1::uuid[])`, [mine]); // all at once: the id decides
      const p1 = await walls.winsWall(a.accountId, { theme: 'Relationships' });
      const p2 = await walls.winsWall(a.accountId, { theme: 'Relationships', after: p1.more });
      expect(p1.items).toHaveLength(cfg.perPage);
      const got = [...p1.items, ...p2.items].map((w) => w.id).filter((x) => mine.includes(x));
      expect(got.sort()).toEqual([...mine].sort());
      expect((await walls.winsWall(a.accountId, { after: "x'; --_y" })).items.length).toBeGreaterThan(0);
      await owner.query(`UPDATE operational.posts SET created_at = now() - interval '1 hour' WHERE id = ANY($1::uuid[])`, [mine]);
    });
    it('the wall is not a room: not on the home feed, not one of his rooms, not joinable, and an ordinary post cannot go there', async () => {
      const a = await join(), b = await join();
      const w = await win(a);
      expect((await feed.feedFor(b.accountId, { limit: 100 })).some((p) => p.id === w)).toBe(false);
      expect((await q1('SELECT count(*)::int AS n FROM operational.room_members WHERE account_id = $1', [a.accountId])).n).toBe(0);
      expect(await posts.joinRoom(b.accountId, cfg.wins.id)).toBe(false);
      expect(await posts.createPost({ accountId: b.accountId, roomId: cfg.wins.id, body: 'no theme' })).toEqual({ ok: false, reason: 'bad_room' });
      // the review's list: every other way into a room
      expect(await feed.roomPosts(b.accountId, cfg.wins.id)).toEqual([]);
      expect(await prefs.setPref(b.accountId, cfg.wins.id, 'notify', false)).toEqual({ ok: false, reason: 'bad_room' });
      expect(await rally.requestRally(b.accountId, w, true)).toEqual({ ok: false, reason: 'not_found' });
      expect((await one.onePost(b.accountId, w))?.rallyAsk).toBe('closed');
      expect(JSON.stringify(await health.roomHealth())).not.toContain(cfg.wins.name);
      await win(a); await win(a);
      expect((await dm.unlockState(a.accountId)).marks.slice(0, 3)).toEqual([false, false, false]);
    });
    it('an edit can\'t make a win longer than a win may be', async () => {
      const a = await join(), w = await win(a);
      expect(await one.editPost(a.accountId, w, 'x'.repeat(cfg.wins.maxLength + 1))).toEqual({ ok: false, reason: 'too_long' });
      expect(await one.editPost(a.accountId, w, 'x'.repeat(cfg.wins.maxLength))).toEqual({ ok: true, changed: true });
    });
    it('the same win sent twice after a lost answer is there once', async () => {
      const a = await join(), clientRef = randomUUID();
      expect(await win(a, { clientRef })).toBe(await win(a, { clientRef }));
      expect((await wall(a)).filter((w) => w.mine)).toHaveLength(1);
    });
    it('is pre-sorted like every post, with his consent, and is up either way', async () => {
      const a = await join('member', true);
      const w = await win(a, { body: 'there is no point any more' });
      expect((await wall(a)).some((x) => x.id === w)).toBe(true);
      const items = async (p: string) => (await q1('SELECT count(*)::int AS n FROM clinical.review_items WHERE post_ref = $1', [p])).n;
      expect(await items(w)).toBe(1);
      const no = await join(), up = await win(no, { body: 'there is no point any more' }); // no consent: up, and nothing recorded
      expect([(await wall(no)).some((x) => x.id === up), await items(up)]).toEqual([true, 0]);
    });
    it('is gone when it is deleted, hidden, or either man blocks the other', async () => {
      const a = await join(), b = await join(), c = await join();
      const w = await win(a), has = async (m: Man) => (await wall(m)).some((x) => x.id === w);
      expect(await has(b)).toBe(true);
      await dm.setBlock(b.accountId, a.handle, true);
      expect([await has(b), await has(c)]).toEqual([false, true]);
      const d = await join();
      await dm.setBlock(a.accountId, d.handle, true); // the author blocks the reader
      expect(await has(d)).toBe(false);
      for (const [hidden, there] of [[true, false], [false, true]]) { // hidden by a moderator's decision
        await owner.query('UPDATE operational.posts SET hidden = $2 WHERE id = $1', [w, hidden]);
        expect(await has(c)).toBe(there);
      }
      await one.deletePost(a.accountId, w);
      expect(await has(c)).toBe(false);
    });
    it('"Try this too": only where he ticked it, never his own; he sees how many, never who', async () => {
      const a = await join(), b = await join();
      const yes = await win(a, { body: 'phone in another room', othersCanTry: true }), no = await win(a);
      expect(await walls.tryWin(b.accountId, no)).toEqual({ ok: false, reason: 'not_found' });
      expect(await walls.tryWin(a.accountId, yes)).toEqual({ ok: false, reason: 'not_found' });
      expect(await walls.tryWin(b.accountId, 'nope')).toEqual({ ok: false, reason: 'not_found' });
      for (let i = 0; i < 2; i++) expect(await walls.tryWin(b.accountId, yes)).toEqual({ ok: true, body: 'phone in another room', theme: 'Fatherhood' });
      const his = (await wall(a)).find((w) => w.id === yes)!;
      expect(his.own?.triedN).toBe(1);
      expect(JSON.stringify(his)).not.toContain(b.handle);
      expect((await wall(b)).find((w) => w.id === yes)).toMatchObject({ tried: true, own: null });
    });
  });

  describe('Pass it down', () => {
    it('only the man who asked can mark an answer; only the two of them see it; the other man is told once', async () => {
      const a = await join(), b = await join(), c = await join();
      const q = await question(a), ans = await answer(b, q), own = await answer(a, q);
      for (const m of [b, c]) expect(await walls.markHelpful(m.accountId, ans, true)).toEqual({ ok: false, reason: 'not_found' });
      expect(await walls.markHelpful(a.accountId, own, true)).toEqual({ ok: false, reason: 'not_found' });
      for (const on of [true, false, true]) expect(await walls.markHelpful(a.accountId, ans, on)).toEqual({ ok: true, helpful: on });
      const sees = async (m: Man) => (await walls.passItDown(m.accountId)).items.find((x) => x.id === q)!.answers.find((x) => x.id === ans)!.helpful;
      expect([await sees(a), await sees(b), await sees(c)]).toEqual([true, true, false]);
      await new Promise((r) => setTimeout(r, 300));
      expect((await n.listNotifications(b.accountId)).filter((x) => x.text === n.lines.helpful())).toHaveLength(1);
    });
    it('shows a grootman as one, the first answers, and that there are more; a blocked man\'s answer is not there', async () => {
      const a = await join(), g = await join(), b = await join();
      await mentor(g, b);
      const q = await question(a);
      await answer(g, q);
      for (let i = 0; i < 3; i++) await answer(b, q);
      const get = async () => (await walls.passItDown(a.accountId)).items.find((x) => x.id === q)!;
      const before = await get();
      expect([before.answers.length, before.moreAnswers, before.answers[0].grootman, before.answers[1].grootman]).toEqual([3, true, true, false]);
      await dm.setBlock(a.accountId, b.handle, true);
      expect((await get()).answers.map((x) => x.handle)).toEqual([g.handle]);
    });
    it('an answer past the third can be marked on the question\'s own page, by the asker alone', async () => {
      const a = await join(), b = await join(), c = await join();
      const q = await question(a);
      for (let i = 0; i < 3; i++) await answer(b, q);
      const fourth = await answer(b, q), own = await answer(a, q);
      const at = async (m: Man, x: string) => { const r = (await one.onePost(m.accountId, q))!.items.find((i) => i.id === x)!; return [r.canMark, r.helpful]; };
      expect([await at(a, fourth), await at(a, own), await at(b, fourth), await at(c, fourth)]).toEqual([[true, false], [false, false], [false, false], [false, false]]);
      await walls.markHelpful(a.accountId, fourth, true);
      expect([await at(a, fourth), await at(b, fourth), await at(c, fourth)]).toEqual([[true, true], [false, true], [false, false]]);
    });
  });

  describe('shoutouts', () => {
    const send = (from: Man, to: Man, line = 'you showed up') => shout.sendShoutout(from, { to: to.handle, line });
    const NO = { ok: false, reason: 'not_allowed' };
    it('a member thanks his own grootman, a grootman thanks any member; every other pairing gets one same answer', async () => {
      const g = await join(), m = await join(), stranger = await join(), pro = await join('expert');
      await mentor(g, m);
      expect(await send(m, g)).toEqual({ ok: true });
      expect(await send(g, stranger)).toEqual({ ok: true });
      for (const [from, to] of [[m, stranger], [stranger, m], [m, m], [g, pro], [pro, g], [m, { ...m, handle: 'nobody_here' }]] as [Man, Man][]) expect(await send(from, to)).toEqual(NO);
      await dm.setBlock(stranger.accountId, g.handle, true);
      expect(await send(g, stranger)).toEqual(NO);
      expect(await shout.whoCanIThank(m.accountId)).toEqual({ people: [g.handle], anyone: false });
      expect(await shout.whoCanIThank(g.accountId)).toEqual({ people: [m.handle], anyone: true });
      expect(await shout.whoCanIThank(stranger.accountId)).toEqual({ people: [], anyone: false });
      await dm.setBlock(m.accountId, g.handle, true); // his mentee blocks him: nothing on his page says so
      expect(await shout.whoCanIThank(g.accountId)).toEqual({ people: [], anyone: true });
    });
    it('holds the daily cap, even for taps at the same moment', async () => {
      const g = await join(), m = await join();
      await mentor(g, m);
      const all = await Promise.all(Array.from({ length: cfg.shoutouts.dailyCap + 3 }, () => send(m, g)));
      expect(all.filter((r) => r.ok)).toHaveLength(cfg.shoutouts.dailyCap);
      expect(all.find((r) => !r.ok)).toEqual({ ok: false, reason: 'daily_cap' });
      for (const s of await shout.sentShoutouts(m.accountId)) await shout.removeShoutout(m.accountId, s.id);
      expect(await send(m, g)).toEqual({ ok: false, reason: 'daily_cap' }); // taking one back doesn't give it back
      expect(await send(m, { ...g, handle: 'nobody_here' })).toEqual({ ok: false, reason: 'daily_cap' }); // and the cap says nothing about a handle
      await owner.query(`UPDATE operational.shoutout_sends SET at = now() - interval '25 hours' WHERE from_id = $1`, [m.accountId]);
      expect(await send(m, g)).toEqual({ ok: true });
      await shout.sweepShoutouts();
      expect((await q1('SELECT count(*)::int AS n FROM operational.shoutout_sends WHERE from_id = $1', [m.accountId])).n).toBe(1);
    });
    it('the same one sent again after a lost answer lands once', async () => {
      const g = await join(), m = await join(), clientRef = randomUUID();
      await mentor(g, m);
      for (let i = 0; i < 2; i++) expect(await shout.sendShoutout(m, { to: g.handle, line: 'once', clientRef })).toEqual({ ok: true });
      expect(await Promise.all([0, 1].map(() => shout.sendShoutout(m, { to: g.handle, line: 'once', clientRef })))).toEqual([{ ok: true }, { ok: true }]);
      expect(await shout.myShoutouts(g.accountId)).toHaveLength(1);
    });
    it('is private until he shows it; only he can; and it comes down when he hides it, is blocked, or either man deletes it', async () => {
      const g = await join(), m = await join(), c = await join();
      await mentor(g, m);
      await shout.sendShoutout(g, { to: m.handle, line: 'steady hands', reason: 'Showed up' });
      const [s] = await shout.myShoutouts(m.accountId);
      expect(s).toMatchObject({ from: g.handle, line: 'steady hands', reason: 'Showed up', shownOn: 'private' });
      const onWall = async () => (await shout.wallShoutouts(c.accountId, 1000)).some((x) => x.id === s.id);
      const onProfile = async (v = c) => (await shout.profileShoutouts(v.accountId, m.handle)).length;
      expect([await onWall(), await onProfile()]).toEqual([false, 0]);
      for (const x of [g, c]) expect(await shout.showShoutout(x.accountId, s.id, 'wall')).toEqual({ ok: false, reason: 'not_found' });
      expect(await shout.showShoutout(m.accountId, s.id, 'wall')).toEqual({ ok: true, shownOn: 'wall' });
      expect([await onWall(), await onProfile()]).toEqual([true, 0]);
      await shout.showShoutout(m.accountId, s.id, 'profile');
      expect([await onWall(), await onProfile()]).toEqual([false, 1]);
      await dm.setBlock(c.accountId, m.handle, true);
      expect(await onProfile()).toBe(0);
      expect(await shout.removeShoutout(c.accountId, s.id)).toEqual({ ok: false, reason: 'not_found' });
      expect(await shout.sentShoutouts(g.accountId)).toHaveLength(1);
      expect(await shout.removeShoutout(g.accountId, s.id)).toEqual({ ok: true });
      expect(await shout.myShoutouts(m.accountId)).toEqual([]);
      expect(await q1('SELECT 1 FROM operational.shoutouts WHERE id = $1', [s.id])).toBeUndefined();
    });
    it('a report reaches the moderator with the words; taking it back does not empty the report; "removed" takes it down', async () => {
      const g = await join(), m = await join(), c = await join();
      await mentor(g, m);
      await send(g, m, 'words to report');
      const [s] = await shout.myShoutouts(m.accountId);
      const file = (by: Man) => reports.fileReport(by.accountId, { kind: 'shoutout', ref: s.id, reason: 'Harassment' });
      expect((await file(c)).ok).toBe(false); // private: he can't have seen it
      expect((await file(m)).ok).toBe(true);
      await shout.removeShoutout(g.accountId, s.id);
      expect(await shout.myShoutouts(m.accountId)).toEqual([]);
      const report = await q1(`SELECT id FROM operational.reports WHERE target_kind = 'shoutout' AND target_ref = $1`, [s.id]);
      await oldestReport(owner, s.id);
      const listed = JSON.stringify(await reports.openReports());
      expect(listed).toContain('words to report');
      const mod = { accountId: (await join()).accountId, role: 'moderator' };
      expect(await reports.decideReport(mod, report.id, 'removed', 'breaks the rules', { rule: 'shaming' })).toEqual({ ok: true });
      expect((await q1('SELECT removed FROM operational.shoutouts WHERE id = $1', [s.id])).removed).toBe(true);
      await shout.sweepShoutouts();
      expect(await q1('SELECT 1 FROM operational.shoutouts WHERE id = $1', [s.id])).toBeUndefined();
    });
  });

  it('his copy holds all of it, and deleting his account takes all of it', async () => {
    const a = await join(), b = await join();
    await mentor(b, a);
    const w = await win(b, { othersCanTry: true });
    await win(a);
    await walls.tryWin(a.accountId, w);
    const q = await question(a);
    const mp = await import('../../src/lib/server/man-power');
    for (const m of [a, b]) await mp.setManPower(m.accountId, { on: true });
    await walls.markHelpful(a.accountId, await answer(b, q), true);
    await shout.sendShoutout(a, { to: b.handle, line: 'thank you' });
    await shout.sendShoutout(b, { to: a.handle, line: 'and you' });
    // F9: the man who backed a brother earns it (once a day for the two together); marking and sending earn nothing
    for (const m of [a, b]) await expect.poll(async () => (await mp.myManPower(m.accountId)).recent.map((r) => r.did)).toEqual(['backing a brother']);
    // review of F9: off and on again another day is not another time
    const again = (await owner.query(`SELECT answer_id FROM operational.helpful_marks WHERE marked_by = $1 ORDER BY 1 LIMIT 1`, [a.accountId])).rows[0].answer_id;
    await owner.query(`DELETE FROM operational.man_power_earned WHERE account_id = $1`, [b.accountId]);
    await walls.markHelpful(a.accountId, again, false); await walls.markHelpful(a.accountId, again, true);
    await new Promise((r) => setTimeout(r, 200));
    expect((await mp.myManPower(b.accountId)).total).toBe(0);
    const copy = (await rights.exportData(a.accountId)) as unknown as Record<string, unknown[]>;
    expect([copy.wins.length, copy.winsTried.length, copy.answersMarkedHelpful.length, copy.shoutouts]).toEqual([1, 1, 1, expect.arrayContaining([expect.objectContaining({ direction: 'sent', otherMan: b.handle, line: 'thank you' }), expect.objectContaining({ direction: 'received', line: 'and you' })])]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.accountId]);
    for (const [t, c] of [['win_tries', 'account_id'], ['helpful_marks', 'marked_by'], ['shoutouts', 'from_id'], ['shoutouts', 'to_id'], ['shoutout_sends', 'from_id']]) expect(await q1(`SELECT 1 FROM operational.${t} WHERE ${c} = $1`, [a.accountId]), t).toBeUndefined();
    expect(await q1('SELECT 1 FROM operational.post_wins w LEFT JOIN operational.posts p ON p.id = w.post_id WHERE p.id IS NULL', [])).toBeUndefined();
  });
});
