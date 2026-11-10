import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L609 (A5, the composer's visibility pick; the design's own words): Room "Only the room you pick. Default." · Public "Every
 * room's feed." · Trusted "Your grootman and majita you've messaged." A post's visibility decides who sees it on the home
 * feed and in the room. Posts written before this (and API callers that send none) stay public, as they were. Real DB.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 post-visibility SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('post visibility (A5)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let dm: typeof import('../../src/lib/server/dm');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'PV_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, true] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const write = async (accountId: string, visibility?: 'room' | 'public' | 'trusted') => {
    const r = await posts.createPost({ accountId, roomId: 'father', body: 'v ' + randomBytes(4).toString('hex'), ...(visibility ? { visibility } : {}) });
    if (!r.ok) throw new Error('post failed');
    return r.postId;
  };
  const seesOnHome = async (viewer: string, postId: string) => (await feed.feedFor(viewer, { limit: 200 })).some((p) => p.id === postId);
  const seesInRoom = async (viewer: string, postId: string) => (await feed.roomPosts(viewer, 'father', 200)).some((p) => p.id === postId);

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    dm = await import('../../src/lib/server/dm');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    await posts.ensureRooms();
    return async () => { await op.end(); };
  });

  it('none sent: public, as before (every caller written before this keeps working)', async () => {
    const a = await join(), stranger = await join();
    const p = await write(a.accountId);
    expect(await seesOnHome(stranger.accountId, p)).toBe(true);
  });

  it('Room: members of the room see it on Home and in the room; a man outside the room sees it only if he opens the room', async () => {
    const a = await join(), member = await join(), outsider = await join();
    await posts.joinRoom(member.accountId, 'father');
    const p = await write(a.accountId, 'room');
    expect(await seesOnHome(member.accountId, p)).toBe(true);
    expect(await seesOnHome(outsider.accountId, p)).toBe(false);
    expect(await seesInRoom(outsider.accountId, p)).toBe(true); // the room you pick: whoever opens the room reads it
    expect(await seesOnHome(a.accountId, p)).toBe(true); // his own
  });

  it('Trusted: only men he has messaged, never the room or the feed at large', async () => {
    const a = await join(), friend = await join(), member = await join();
    await posts.joinRoom(member.accountId, 'father');
    await posts.joinRoom(friend.accountId, 'father');
    await posts.joinRoom(a.accountId, 'father');
    const lo = a.accountId < friend.accountId ? a.accountId : friend.accountId, hi = lo === a.accountId ? friend.accountId : a.accountId;
    const thread = (await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $3) RETURNING id`, [lo, hi, friend.accountId])).rows[0].id;
    const p = await write(a.accountId, 'trusted');
    // security review of L609: a thread the OTHER man opened, where the author never wrote, does not make him trusted
    expect(await seesOnHome(friend.accountId, p)).toBe(false);
    await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'hi')`, [thread, friend.accountId]);
    expect(await seesOnHome(friend.accountId, p)).toBe(false); // only HIS messages count
    await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'howzit')`, [thread, a.accountId]);
    expect(await seesOnHome(friend.accountId, p)).toBe(true);
    expect(await seesInRoom(friend.accountId, p)).toBe(true);
    expect(await seesOnHome(member.accountId, p)).toBe(false);
    expect(await seesInRoom(member.accountId, p)).toBe(false);
    expect(await seesInRoom(a.accountId, p)).toBe(true);
    void dm;
  });

  it('a blocked thread does not make a man trusted', async () => {
    const a = await join(), b = await join();
    const lo = a.accountId < b.accountId ? a.accountId : b.accountId, hi = lo === a.accountId ? b.accountId : a.accountId;
    const th = (await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $3) RETURNING id`, [lo, hi, a.accountId])).rows[0].id;
    await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'howzit')`, [th, a.accountId]);
    await op.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a.accountId, b.accountId]);
    const p = await write(a.accountId, 'trusted');
    expect(await seesOnHome(b.accountId, p)).toBe(false);
  });

  it('L618: a man who may not see a Trusted post cannot react to it, sticker it, reply to it or open its rally', async () => {
    const reactions = await import('../../src/lib/server/reactions');
    const stickers = await import('../../src/lib/server/stickers');
    const rally = await import('../../src/lib/server/rally');
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      const a = await join(), stranger = await join();
      const p = await write(a.accountId, 'trusted');
      await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [p]);
      expect(await reactions.setReaction(stranger.accountId, p, 'respect', true)).toEqual({ ok: false, reason: 'not_found' });
      expect(await stickers.sendSticker({ accountId: stranger.accountId, role: 'member' }, p, 'Respect', 1)).toEqual({ ok: false, reason: 'not_found' });
      expect(await posts.createPost({ accountId: stranger.accountId, roomId: 'father', body: 'a reply', parentId: p })).toEqual({ ok: false, reason: 'bad_room' });
      expect(await rally.rallyView(stranger.accountId, p)).toBeNull();
      expect(await reactions.setReaction(a.accountId, p, 'respect', true)).toEqual({ ok: true }); // the author still can
      expect(await rally.rallyView(a.accountId, p)).not.toBeNull();
    } finally { await owner.end(); }
  });

  it('L618: the block works both ways: a man who blocked the author no longer sees his Trusted posts', async () => {
    const a = await join(), b = await join();
    const lo = a.accountId < b.accountId ? a.accountId : b.accountId, hi = lo === a.accountId ? b.accountId : a.accountId;
    const th = (await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $3) RETURNING id', [lo, hi, a.accountId])).rows[0].id;
    await op.query("INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'howzit')", [th, a.accountId]);
    const p = await write(a.accountId, 'trusted');
    expect(await seesOnHome(b.accountId, p)).toBe(true); // control: trusted before the block
    await op.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [b.accountId, a.accountId]);
    expect(await seesOnHome(b.accountId, p)).toBe(false);
  });

  it('an unknown visibility is refused', async () => {
    const a = await join();
    expect(await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'x', visibility: 'everyone' as never })).toEqual({ ok: false, reason: 'bad_visibility' });
  });
});
