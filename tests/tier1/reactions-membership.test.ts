import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Recognition (NODE A9: "compute by fixed rule and count only — additive respect; no
 * downvote") and explicit room membership (operator, 22 Sep: "add leave and join buttons
 * for rooms" — opening a room no longer joins it). Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 reactions/membership SKIPPED: database not configured.');

const ACKS = [true, true, true];

describe.skipIf(!HAVE_DB)('reactions + room membership', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let reactions: typeof import('../../src/lib/server/reactions');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'X_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const post = async (accountId: string, roomId: string, body: string) => {
    const r = await posts.createPost({ accountId, roomId, body });
    if (!r.ok) throw new Error('post failed');
    return r.postId;
  };
  const inFeed = async (viewer: string, postId: string) => (await feed.feedFor(viewer, { limit: 200 })).find((p) => p.id === postId);

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    reactions = await import('../../src/lib/server/reactions');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    await posts.ensureRooms();
    return async () => { await op.end(); };
  });

  it('respect and solidarity are counted, per man, once each — setting it twice changes nothing', async () => {
    const a = await join(), b = await join(), c = await join();
    const p = await post(a.accountId, 'father', 'Three weeks sober.');
    expect(await reactions.setReaction(b.accountId, p, 'respect', true)).toMatchObject({ ok: true });
    await reactions.setReaction(b.accountId, p, 'respect', true); // again: idempotent
    await reactions.setReaction(c.accountId, p, 'respect', true);
    await reactions.setReaction(c.accountId, p, 'solidarity', true);
    const seenByB = await inFeed(b.accountId, p);
    expect(seenByB).toMatchObject({ respectN: 2, solidarityN: 1, myRespect: true, mySolidarity: false });
    expect(seenByB!.respectBy).toHaveLength(2); // handles only — the faces the design stacks beside the count
    expect((await inFeed(a.accountId, p))).toMatchObject({ respectN: 2, myRespect: false });
  });

  it('a man can take his own reaction back; there is no downvote and no other kind', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId, 'father', 'Hello.');
    await reactions.setReaction(b.accountId, p, 'respect', true);
    await reactions.setReaction(b.accountId, p, 'respect', false);
    expect(await inFeed(b.accountId, p)).toMatchObject({ respectN: 0, myRespect: false });
    // @ts-expect-error — only the two named reactions exist
    expect(await reactions.setReaction(b.accountId, p, 'downvote', true)).toMatchObject({ ok: false });
    await expect(op.query(`INSERT INTO operational.reactions (post_id, account_id, kind) VALUES ($1, $2, 'downvote')`, [p, b.accountId])).rejects.toThrow();
  });

  it('he cannot react to a post he cannot see (the Better Man Journey wall holds)', async () => {
    const author = await join(), outsider = await join();
    const p = await post(author.accountId, 'bmj', 'Something I have not told anyone.');
    expect(await reactions.setReaction(outsider.accountId, p, 'solidarity', true)).toMatchObject({ ok: false, reason: 'not_found' });
    await posts.joinRoom(outsider.accountId, 'bmj');
    expect(await reactions.setReaction(outsider.accountId, p, 'solidarity', true)).toMatchObject({ ok: true });
  });

  it('membership is explicit: join, leave, and leaving puts Better Man Journey back behind its wall', async () => {
    const author = await join(), man = await join();
    const p = await post(author.accountId, 'bmj', 'Still here.');
    expect(await posts.myRooms(man.accountId)).toEqual([]);
    expect(await feed.roomPosts(man.accountId, 'bmj')).toEqual([]);

    expect(await posts.joinRoom(man.accountId, 'bmj')).toBe(true);
    expect(await posts.myRooms(man.accountId)).toEqual(['bmj']);
    expect((await feed.roomPosts(man.accountId, 'bmj')).map((x) => x.id)).toContain(p);

    expect(await posts.leaveRoom(man.accountId, 'bmj')).toBe(true);
    expect(await posts.myRooms(man.accountId)).toEqual([]);
    expect(await feed.roomPosts(man.accountId, 'bmj')).toEqual([]);
    expect(await inFeed(man.accountId, p)).toBeUndefined();
    expect(await posts.joinRoom(man.accountId, 'no-such-room')).toBe(false);
  });

  it('his reactions are his data: they are in his export and they go when he goes', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId, 'father', 'Hello.');
    await reactions.setReaction(b.accountId, p, 'respect', true);
    const data = await rights.exportData(b.accountId);
    expect(data.reactions).toEqual([expect.objectContaining({ postId: p, kind: 'respect' })]);
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [b.accountId]);
    expect((await op.query('SELECT 1 FROM operational.reactions WHERE account_id = $1', [b.accountId])).rowCount).toBe(0);
  });
});
