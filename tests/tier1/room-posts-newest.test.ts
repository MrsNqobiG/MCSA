import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Corrector B (gemini/crisis-fix-tests, 20 Dec 2026), finding F-08 — RED on purpose until the code is fixed.
 * `roomPosts` (src/lib/server/feed.ts) answers `ORDER BY created_at ASC LIMIT 100` with no paging, and both callers
 * (`/api/rooms/[id]/posts`, used by MockupApp and /firesides) ask for the default. Once a room holds 100 older posts, a
 * NEW post — his own included — is on no screen. Found when `reports.test.ts` "kept leaves the post visible" failed on
 * the second suite run (181 posts in "father"); CI's fresh database has too few posts to show it, so this case makes
 * the condition itself. Same shape as F-02 (the reports queue), which GCF-02 fixed. Real database; synthetic posts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 room-posts-newest SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a room shows its newest posts, however many older ones it holds (F-08)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let owner: pg.Client;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('RED until fixed: with 120 older posts in the room, a new post is in what the room returns', async () => {
    const res = await id.signUp({ handle: 'RN_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const older: string[] = [];
    for (let i = 0; i < 120; i++) {
      const p = await posts.createPost({ accountId: res.accountId, roomId: 'father', body: `synthetic older post ${i}` });
      if (!p.ok) throw new Error('post failed');
      older.push(p.postId);
    }
    // they are older than anything the test writes next (a day back, a second apart, oldest first)
    await owner.query(
      `UPDATE operational.posts SET created_at = now() - interval '1 day' + make_interval(secs => array_position($1::uuid[], id))
        WHERE id = ANY($1::uuid[])`, [older]);
    const fresh = await posts.createPost({ accountId: res.accountId, roomId: 'father', body: 'synthetic newest post' });
    if (!fresh.ok) throw new Error('post failed');
    const shown = await feed.roomPosts(res.accountId, 'father');
    expect(shown.find((x) => x.id === fresh.postId), 'the newest post is on the room screen').toBeTruthy();
  });
});
