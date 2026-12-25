import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/walls.v0.json';

/**
 * F3 (N27, MJ-23, PF-06, N101, PF-01), on a real database. The operator's rules: the total only grows; nothing about Help or a
 * check-in is ever counted; "backed" is what another man confirmed; the preview shows what another man would really get.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 progress SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('what he did (F3)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let walls: typeof import('../../src/lib/server/walls');
  let shout: typeof import('../../src/lib/server/shoutouts');
  let one: typeof import('../../src/lib/server/one-post');
  let reactions: typeof import('../../src/lib/server/reactions');
  let learn: typeof import('../../src/lib/server/learn');
  let checkin: typeof import('../../src/lib/server/checkin');
  let rights: typeof import('../../src/lib/server/rights');
  let p: typeof import('../../src/lib/server/progress');
  let prefs: typeof import('../../src/lib/server/room-prefs');
  let details: typeof import('../../src/lib/server/profile-details');
  let owner: pg.Pool;
  type Man = { accountId: string; handle: string; role: string };
  const join = async (all = false): Promise<Man> => {
    const handle = 'PG_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, all, all, all] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle, role: 'member' };
  };
  const today = async () => (await owner.query(`SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date::text AS d`)).rows[0].d as string;
  const days = async (m: Man) => (await p.progress(m.accountId)).days;
  const kinds = async (m: Man) => (await p.progress(m.accountId)).milestones.map((x) => x.kind).sort();
  const post = async (m: Man, roomId = 'father', over = {}) => ((await posts.createPost({ accountId: m.accountId, roomId, body: 'words', ...over })) as { postId: string }).postId;
  const giveDays = (m: Man, n: number) => owner.query(`INSERT INTO operational.show_up_days (account_id, day) SELECT $1, current_date - 200 + g FROM generate_series(1, $2::int) g`, [m.accountId, n]);
  const mentor = (g: Man, m: Man) => owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.accountId, g.accountId]);

  beforeAll(async () => {
    [id, posts, walls, shout, one, reactions, learn, checkin, rights, p, prefs, details] = await Promise.all([
      import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/walls'), import('../../src/lib/server/shoutouts'),
      import('../../src/lib/server/one-post'), import('../../src/lib/server/reactions'), import('../../src/lib/server/learn'), import('../../src/lib/server/checkin'),
      import('../../src/lib/server/rights'), import('../../src/lib/server/progress'), import('../../src/lib/server/room-prefs'), import('../../src/lib/server/profile-details')
    ]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
  });

  it('posting, backing a man and learning each make today a day, once; deleting the post keeps it', async () => {
    const a = await join(), b = await join(), c = await join(), t = await today();
    expect(await days(a)).toEqual([]);
    const x = await post(a); await post(a);
    await reactions.setReaction(b.accountId, x, 'respect', true);
    await learn.saveLessonProgress(c.accountId, 'track', 1);
    for (const m of [a, b, c]) expect(await days(m)).toEqual([t]);
    await one.deletePost(a.accountId, x);
    expect(await days(a)).toEqual([t]);
  });
  it('a check-in is never a day, and joining alone is not one', async () => {
    const a = await join(true);
    const before = (await owner.query('SELECT count(*)::int AS n FROM clinical.checkins WHERE account_ref = $1', [a.accountId])).rows[0].n;
    expect((await checkin.storeCheckin(a.accountId, 'okay')).ok).toBe(true);
    expect((await owner.query('SELECT count(*)::int AS n FROM clinical.checkins WHERE account_ref = $1', [a.accountId])).rows[0].n).toBe(before + 1);
    expect(await days(a)).toEqual([]);
  });
  it('a failure while counting never stops the post itself', async () => {
    const a = await join();
    await owner.query('ALTER TABLE operational.show_up_days RENAME TO show_up_days_away');
    try { expect(await post(a)).toBeTruthy(); } finally { await owner.query('ALTER TABLE operational.show_up_days_away RENAME TO show_up_days'); }
  });
  it('his week: brothers who thanked him or marked his answer, since Monday, and nobody older', async () => {
    const a = await join(), b = await join();
    await mentor(a, b);
    const q = ((await walls.askQuestion(b.accountId, 'How did you do it?')) as { postId: string }).postId;
    const ans = await post(a, cfg.passdown.id, { parentId: q });
    await walls.markHelpful(b.accountId, ans, true);
    await shout.sendShoutout(b, { to: a.handle, line: 'thank you' });
    const w = await p.progress(a.accountId);
    expect([w.backedThisWeek, new Date(w.weekStart + 'T00:00:00Z').getUTCDay()]).toEqual([2, 1]);
    expect((await p.progress(b.accountId)).backedThisWeek).toBe(0);
    await owner.query(`UPDATE operational.shoutouts SET created_at = now() - interval '8 days' WHERE to_id = $1`, [a.accountId]);
    expect((await p.progress(a.accountId)).backedThisWeek).toBe(1);
  });
  it('milestones: each only once it is reached, on the day it was, and kept when what earned it is gone', async () => {
    const a = await join(), b = await join();
    await giveDays(a, 9);
    expect(await kinds(a)).toEqual([]);
    await post(a); // the tenth day, and his first open room
    expect(await kinds(a)).toEqual(['first-fireside', 'ten-days']);
    await mentor(a, b);
    const q = ((await walls.askQuestion(b.accountId, 'How did you do it?')) as { postId: string }).postId;
    const ans = await post(a, cfg.passdown.id, { parentId: q });
    await walls.markHelpful(b.accountId, ans, true);
    await shout.sendShoutout(b, { to: a.handle, line: 'thank you' });
    const all = ['first-fireside', 'first-pass-it-down', 'first-shoutout', 'helped-brother', 'ten-days'];
    expect(await kinds(a)).toEqual(all);
    await one.deletePost(a.accountId, ans);
    await owner.query('DELETE FROM operational.room_members WHERE account_id = $1', [a.accountId]);
    expect(await kinds(a)).toEqual(all);
    const c = await join();
    await giveDays(c, 100);
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '400 days' WHERE id = $1`, [c.accountId]);
    expect(await kinds(c)).toEqual(['hundred-days', 'one-year', 'ten-days', 'thirty-days']);
    const third = (await owner.query(`SELECT day::text FROM operational.show_up_days WHERE account_id = $1 ORDER BY day OFFSET 29 LIMIT 1`, [c.accountId])).rows[0].day;
    expect((await p.progress(c.accountId)).milestones.find((m) => m.kind === 'thirty-days')?.reachedOn).toBe(third);
  });
  it('a shoutout taken back before he saw it earns nothing, and the days are South African ones', async () => {
    const a = await join(), g = await join();
    await mentor(g, a);
    await shout.sendShoutout(g, { to: a.handle, line: 'x' });
    await owner.query('UPDATE operational.shoutouts SET deleted_at = now() WHERE to_id = $1', [a.accountId]);
    expect(await kinds(a)).toEqual([]);
    const q = (await owner.query(`SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date::text AS d`)).rows[0].d;
    expect((await p.progress(g.accountId)).days).toEqual([q]);
  });
  it('a sensitive room, or one whose name says something private, is never "his first Fireside"', async () => {
    const a = await join();
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('bmj', $1), ('mind', $1)`, [a.accountId]);
    expect(await kinds(a)).toEqual([]);
  });
  it('how others see him: his public posts, shown shoutouts and open rooms, and nothing from anywhere private', async () => {
    const a = await join(), g = await join();
    await mentor(g, a);
    const shown = await post(a, 'father', { body: 'for everyone' });
    await post(a, 'father', { body: 'trusted only', visibility: 'trusted' });
    await post(a, 'mind', { body: 'in the mental health room' });
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('bmj', $1)`, [a.accountId]);
    await post(a, 'bmj', { body: 'in the sensitive room' });
    await walls.postWin(a.accountId, { body: 'a win', theme: 'Fatherhood', othersCanTry: false });
    await shout.sendShoutout(g, { to: a.handle, line: 'private line' });
    const f = (await p.publicFace(a.accountId))!;
    expect([f.handle, f.rooms, f.shoutouts, f.posts.map((x) => x.id)]).toEqual([a.handle, ['Fatherhood'], [], [shown]]);
    const [s] = await shout.myShoutouts(a.accountId);
    await shout.showShoutout(a.accountId, s.id, 'profile');
    expect((await p.publicFace(a.accountId))!.shoutouts.map((x) => x.line)).toEqual(['private line']);
  });
  it('F23: his province and languages show only once he picks them, never to a man he blocked, and are in his data copy', async () => {
    const [a, b] = [await join(), await join()];
    const seen = async (who: { accountId: string }) => { const r = await prefs.profileRooms(who.accountId, a.handle); return r.ok ? [r.province, r.languages] : r.reason; };
    expect(await seen(b)).toEqual([null, []]);
    await details.saveDetails(a.accountId, { province: 'Gauteng', languages: ['isiZulu', 'English', 'isiZulu'] });
    expect(await seen(b)).toEqual(['Gauteng', ['English', 'isiZulu']]); // the list's own order, each once
    const f = (await p.publicFace(a.accountId))!; expect([f.province, f.languages, f.crews]).toEqual(['Gauteng', ['English', 'isiZulu'], []]);
    expect((await rights.exportData(a.accountId) as unknown as { profile: object }).profile).toMatchObject({ provinceOnProfile: 'Gauteng', languages: ['English', 'isiZulu'] });
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [a.accountId, b.accountId]);
    expect(await seen(b)).toBe('not_found');
    await details.saveDetails(a.accountId, { province: null, languages: [] });
    expect(await details.detailsOf(a.accountId)).toEqual({ province: null, languages: [], scene: null });
  });
  it('F26: his scene shows once he picks it, never to a man he blocked; saving it leaves his province alone; it is in his data copy', async () => {
    const [a, b] = [await join(), await join()];
    const seen = async () => { const r = await prefs.profileRooms(b.accountId, a.handle); return r.ok ? r.scene : r.reason; };
    expect(await seen()).toBeNull();
    await details.saveDetails(a.accountId, { province: 'Gauteng', languages: [] });
    await details.saveScene(a.accountId, 'workshop');
    expect([await seen(), (await details.detailsOf(a.accountId)).province]).toEqual(['workshop', 'Gauteng']);
    await details.saveDetails(a.accountId, { province: null, languages: [] });
    expect(await seen()).toBe('workshop');
    expect((await rights.exportData(a.accountId) as unknown as { profile: object }).profile).toMatchObject({ scene: 'workshop' });
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [a.accountId, b.accountId]);
    expect(await seen()).toBe('not_found');
  });
  it('it is in his data copy, and goes with his account', async () => {
    const a = await join();
    await giveDays(a, 10);
    await p.progress(a.accountId);
    const copy = (await rights.exportData(a.accountId)) as unknown as { daysShowedUp: string[]; milestones: { kind: string }[] };
    expect([copy.daysShowedUp.length, copy.milestones.map((m) => m.kind)]).toEqual([10, ['ten-days']]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.accountId]);
    for (const t of ['show_up_days', 'milestones']) expect((await owner.query(`SELECT 1 FROM operational.${t} WHERE account_id = $1`, [a.accountId])).rowCount, t).toBe(0);
  });
});
