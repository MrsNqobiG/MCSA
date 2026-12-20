import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F-08 (corrector B, 20 Dec) — paging for a room's posts, the same shape as /moderate's (GCF-02): one page of the
 * newest posts, newest first, and a cursor "<created_at ISO µs>|<post id>" to the next (older) page, null on the last.
 * Every post in the room is reachable page by page, with no gap and no repeat; a malformed cursor is refused.
 * The visibility rules are unchanged (the same query base). Real database; synthetic posts in a room of their own making.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 room-posts-paging SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a room pages through every post, newest first (F-08, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let owner: pg.Client;
  let me = '';
  const mine: string[] = []; // oldest first

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    await posts.ensureRooms();
    const res = await id.signUp({ handle: 'RP_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    me = res.accountId;
    for (let i = 0; i < 130; i++) {
      const p = await posts.createPost({ accountId: me, roomId: 'father', body: `synthetic paging post ${i}` });
      if (!p.ok) throw new Error('post failed');
      mine.push(p.postId);
    }
    // two posts share one timestamp, so the cursor's tie-break on id is exercised
    await owner.query(`UPDATE operational.posts SET created_at = (SELECT created_at FROM operational.posts WHERE id = $1) WHERE id = $2`, [mine[60], mine[61]]);
    return async () => { await owner.end(); };
  }, 120_000);

  it('the first page is the newest posts, newest first, with a cursor to older ones', async () => {
    const page = await feed.roomPostsPage(me, 'father', { limit: 50 });
    expect(page.posts).toHaveLength(50);
    expect(page.posts[0].id).toBe(mine[mine.length - 1]);
    const stamps = page.posts.map((p) => p.createdAt);
    expect([...stamps].sort().reverse(), 'newest first').toEqual(stamps);
    expect(page.next).toBeTruthy();
    expect((await feed.roomPosts(me, 'father')).map((p) => p.id), 'roomPosts is the first page').toEqual((await feed.roomPostsPage(me, 'father', { limit: 100 })).posts.map((p) => p.id));
  });

  it('every post in the room is reachable page by page: no gap, no repeat, and the last page has no next', async () => {
    const seen: string[] = [];
    const stamps: string[] = [];
    let before: string | null = null;
    for (let guard = 0; guard < 1000; guard++) {
      const page = await feed.roomPostsPage(me, 'father', { limit: 50, before });
      seen.push(...page.posts.map((p) => p.id));
      stamps.push(...page.posts.map((p) => p.createdAt));
      if (!page.next) break;
      before = page.next;
    }
    expect(seen.length, 'no repeat').toBe(new Set(seen).size);
    const visible = (await feed.roomPostsPage(me, 'father', { limit: 200 })); // sanity: the newest 200 are all in seen
    for (const p of visible.posts) expect(seen).toContain(p.id);
    const myOrder = seen.filter((x) => mine.includes(x));
    expect([...myOrder].sort(), 'every one of his 130 posts, the tied pair included').toEqual([...mine].sort());
    expect([...stamps].sort().reverse(), 'newest first across pages').toEqual(stamps);
  });

  it('a cursor that is not ours is refused (never passed into SQL as is)', async () => {
    for (const bad of ['x', "2026-01-01T00:00:00.000Z|'; DROP TABLE x;--", '|', 'not-a-date|00000000-0000-4000-8000-000000000000', '2026-01-01T00:00:00.000000Z|00000000-0000-4000-8000-000000000000|x']) {
      await expect(feed.roomPostsPage(me, 'father', { before: bad })).rejects.toThrow(/cursor/);
    }
  });
});
