import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

/** F33 (A16): the search over all posts shows only what Home could show him, and no sensitive room at all. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('search all posts (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), posts: typeof import('../../src/lib/server/posts'), feed: typeof import('../../src/lib/server/feed');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); posts = await import('../../src/lib/server/posts'); feed = await import('../../src/lib/server/feed');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const handle = 'se_' + randomBytes(5).toString('hex');
    const r = (await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return { handle, id: (await auth.getSession(r.sessionId))!.accountId };
  };
  const say = async (who: { id: string }, body: string, over: object = {}) => ((await posts.createPost({ accountId: who.id, roomId: 'father', body, ...over })) as { postId: string }).postId;

  it('every word must be there, in any order and case; a sign that means something to the database is only a letter', async () => {
    const a = await man(), b = await man(), w = 'zq' + randomBytes(4).toString('hex');
    const one = await say(a, `${w} walked the Dog 100% today`), two = await say(a, `${w} walked alone`);
    const ids = async (words: string) => (await feed.searchPosts(b.id, words)).map((p) => p.id);
    expect(await ids(`DOG ${w}`)).toEqual([one]);
    expect(await ids(w)).toEqual([two, one]); // newest first
    expect(await ids(`${w} 100%`)).toEqual([one]);
    expect(await ids(`${w}_walked`)).toEqual([]);
    expect(await ids(`${w} %`)).toEqual([one]);
    expect(await ids('   ')).toEqual([]);
    const row = (await feed.searchPosts(a.id, `dog ${w}`))[0];
    expect(row).toMatchObject({ handle: a.handle, mine: true });
    expect(Object.keys(row).sort()).toEqual(['body', 'createdAt', 'handle', 'id', 'mine', 'roomName']);
  });

  it('never a sensitive room (his own post there too), a room-only or trusted post, a reply, a deleted or hidden one, or a man who blocked him or is muted', async () => {
    const a = await man(), b = await man(), w = 'zr' + randomBytes(4).toString('hex');
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT 'bmj', x FROM unnest($1::uuid[]) x`, [[a.id, b.id]]);
    await say(a, `${w} sensitive`, { roomId: 'bmj' });
    await say(a, `${w} room only`, { visibility: 'room' });
    await say(a, `${w} trusted`, { visibility: 'trusted' });
    const open = await say(a, `${w} open`), gone = await say(a, `${w} gone`), hid = await say(a, `${w} hid`);
    await say(a, `${w} reply`, { parentId: open });
    await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [gone]);
    await owner.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [hid]);
    const seen = async (who: { id: string }) => (await feed.searchPosts(who.id, w)).map((p) => p.body.slice(w.length + 1));
    expect(await seen(b)).toEqual(['open']);
    expect(await seen(a)).toEqual(['open', 'trusted', 'room only']);
    for (const [on, off, x, y] of [
      ['INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', 'DELETE FROM operational.dm_blocks WHERE blocker_id = $1 AND blocked_id = $2', a.id, b.id],
      ['INSERT INTO operational.mutes (muter_id, muted_id) VALUES ($1, $2)', 'DELETE FROM operational.mutes WHERE muter_id = $1 AND muted_id = $2', b.id, a.id]]) {
      await owner.query(on, [x, y]); expect(await seen(b)).toEqual([]); await owner.query(off, [x, y]);
    }
    expect(await seen(b)).toEqual(['open']);
  });
});
