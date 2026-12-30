import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F207 (MD-27): posts that say almost the same are pointed out, never held by themselves; one press by a moderator holds them all; removing
 * them gives each man a rule and a second look; nobody decides his own; private rooms and words for his majita are never looked at.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 spam burst SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('F207: a spam burst (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), posts: typeof import('../../src/lib/server/posts'), burst: typeof import('../../src/lib/server/spam-burst'), holds: typeof import('../../src/lib/server/post-holds'), notices: typeof import('../../src/lib/server/notices');
  let owner: pg.Pool, a: Mod, b: Mod, men: Man[];
  type Man = { accountId: string; handle: string };
  type Mod = Man & { role: 'moderator' };
  const hex = () => randomBytes(4).toString('hex');
  const open = 'c-bo' + hex(), other = 'c-bt' + hex(), shut = 'c-bs' + hex(), kept = 'c-bp' + hex();
  const join = async (): Promise<Man> => {
    const handle = 'B_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { accountId: r.accountId, handle };
  };
  const mod = async (): Promise<Mod> => { const m = await join(); await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [m.accountId]); return { ...m, role: 'moderator' }; };
  /** a text nobody else in this database has: letters only, because numbers are left out of the comparison */
  const word = () => [...randomBytes(8)].map((x) => String.fromCharCode(97 + (x % 26))).join('');
  const advert = (t: string, n: number) => `Join the ${t} club ${t} today and double your ${t} money in ${n} days, ask me how to start`;
  const say = async (m: Man, body: string, o: { roomId?: string; visibility?: 'trusted' | 'room' } = {}) => { const r = await posts.createPost({ accountId: m.accountId, roomId: open, body, ...o }); if (!r.ok) throw new Error(r.reason); return r.postId; };
  const hidden = async (ids: string[]) => (await owner.query(`SELECT count(*)::int AS n FROM operational.posts WHERE id = ANY($1) AND hidden`, [ids])).rows[0].n as number;
  const found = async (m: Mod, p: string) => (await burst.findBursts(m)).find((g) => g.key === p || g.posts.some((x) => x.id === p));
  const five = async (t: string) => { const ids: string[] = []; for (let i = 0; i < 5; i++) ids.push(await say(men[i % 3], advert(t, i), { roomId: i % 2 ? other : open })); return ids; };
  const lines = async (m: Man) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [m.accountId])).rows.map((r) => r.text as string);

  beforeAll(async () => {
    [id, posts, burst, holds, notices] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/posts'), import('../../src/lib/server/spam-burst'), import('../../src/lib/server/post-holds'), import('../../src/lib/server/notices')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    await posts.ensureRooms();
    [a, b] = [await mod(), await mod()]; men = [await join(), await join(), await join()];
    for (const r of [open, other, shut, kept]) { await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by, sensitive) VALUES ($1, $1, 'synthetic', CASE WHEN $3 THEN 'sensitive' ELSE 'open' END, true, $2, $3)`, [r, a.accountId, r === shut]); posts.rememberCommunityRoom({ id: r, name: r, desc: 'synthetic' }); }
  });

  it('points a burst out and holds nothing by itself; four alike, or short ones, are not a burst', async () => {
    const t = word(), ids = await five(t), g = await found(a, ids[0]);
    expect(g).toMatchObject({ men: 3, own: 0 }); expect(g!.posts.map((p) => p.id).sort()).toEqual([...ids].sort()); expect(g!.rooms.sort()).toEqual([open, other].sort());
    expect(await hidden(ids)).toBe(0);
    const few = word(); let last = ''; for (let i = 0; i < 4; i++) last = await say(men[0], advert(few, i)); expect(await found(a, last)).toBeUndefined();
    let hi = ''; for (let i = 0; i < 6; i++) hi = await say(men[i % 3], `Morning ${few} gents`); expect(await found(a, hi)).toBeUndefined();
  });

  it('never looks in a sensitive room, a private one, or at words kept for his majita', async () => {
    const t = word(), u = word(), v = word(); let x = '', y = '', z = '';
    for (let i = 0; i < 6; i++) { x = await say(men[i % 3], advert(t, i), { roomId: shut }); y = await say(men[i % 3], advert(u, i), { visibility: 'trusted' }); z = await say(men[i % 3], advert(v, i), { roomId: kept }); }
    expect(await found(a, z)).toBeDefined(); // open still: the room will be the only reason
    await owner.query(`UPDATE operational.rooms SET tier = 'private', sensitive = true WHERE id = $1`, [kept]);
    for (const p of [x, y, z]) expect(await found(a, p)).toBeUndefined();
  });

  it('one press holds them all, the late ones too, and tells each man once; a member cannot press it', async () => {
    const t = word(), ids = await five(t), late = await say(men[0], advert(t, 9));
    expect(await burst.holdBurst({ accountId: men[0].accountId, role: 'member' }, ids[0])).toEqual({ ok: false, reason: 'forbidden' });
    const [one, two] = await Promise.all([burst.holdBurst(a, ids[2]), burst.holdBurst(b, ids[0])]); // two moderators at the same moment
    expect([one, two].filter((r) => r.ok)).toHaveLength(1); expect([one, two].find((r) => r.ok)).toMatchObject({ held: 6 });
    expect(await hidden([...ids, late])).toBe(6);
    expect((await owner.query(`SELECT count(*)::int AS n FROM operational.post_holds WHERE post_id = ANY($1) AND kind = 'burst' AND state = 'waiting'`, [[...ids, late]])).rows[0].n).toBe(6);
    await expect.poll(async () => (await lines(men[0])).filter((x) => x.includes('waiting for a person')).length).toBe(1);
    expect((await holds.myHeld(men[0].accountId)).map((h) => h.kind)).toContain('burst');
    expect(await burst.holdBurst(a, ids[0])).toEqual({ ok: false, reason: 'gone' });
  });

  it('removes the ones he read with a rule and a second look; a changed one waits; one can be let through', async () => {
    const t = word(), ids = await five(t); expect((await burst.holdBurst(a, ids[0])).ok).toBe(true);
    const mine = (await burst.heldBursts(b)).find((h) => h.posts.some((p) => p.id === ids[0]))!; expect(mine.late).toBe(false);
    const pick = (n: number) => { const p = mine.posts.find((x) => x.id === ids[n])!; return { holdId: p.holdId, seen: p.seen }; };
    expect(await burst.removeBurst(b, [pick(0)], { rule: '' })).toEqual({ ok: false, reason: 'bad_request' });
    expect((await holds.decideHeld(b, pick(1).holdId, 'approved', pick(1).seen)).ok).toBe(true);
    await owner.query(`UPDATE operational.posts SET body = body || ' sorry', edited_at = now() WHERE id = $1`, [ids[2]]);
    expect(await burst.removeBurst(b, [0, 1, 2, 3, 4].map(pick), { rule: 'other', toHim: 'This is an advert.' })).toEqual({ ok: true, removed: 3, changed: 1, gone: 1 });
    expect(await hidden([ids[1]])).toBe(0); expect(await hidden([ids[0], ids[2], ids[3], ids[4]])).toBe(4);
    const his = (await notices.myNotices(men[0].accountId)).filter((x) => x.kind === 'removal' && x.words?.includes(t)); expect(his).toHaveLength(2); // posts 0 and 3, each with its own second look
    await owner.query(`UPDATE operational.spam_bursts SET held_at = now() - interval '25 hours' WHERE id = $1`, [mine.id]);
    expect((await burst.heldBursts(b)).find((h) => h.id === mine.id)).toMatchObject({ late: true, posts: [{ id: ids[2] }] });
  });

  it('a moderator never holds or decides his own', async () => {
    const t = word(), ids = [...(await five(t)), await say(a, advert(t, 7))];
    expect(await found(a, ids[0])).toMatchObject({ own: 1 });
    expect(await burst.holdBurst(a, ids[0])).toMatchObject({ ok: true, held: 5 }); expect(await hidden([ids[5]])).toBe(0);
  });
});
