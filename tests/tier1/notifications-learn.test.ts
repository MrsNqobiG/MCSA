import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M5.1/M5.2 (Tier 1) — notifications are server-composed lines from ids and counts (never a post
 * body, never anything clinical), one Rooms line per post that updates its count; a reply tells the
 * parent's author; mark-all-read is his own. Learn progress is a count per track, his own, never
 * decreasing. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 notifications-learn SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];
const SECRET_BODY = 'SECRET-BODY-' + randomBytes(3).toString('hex');

describe.skipIf(!HAVE_DB)('notifications and learn progress (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let reactions: typeof import('../../src/lib/server/reactions');
  let n: typeof import('../../src/lib/server/notifications');
  let learn: typeof import('../../src/lib/server/learn');
  const handle = () => 'nt_' + randomBytes(4).toString('hex');
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    reactions = await import('../../src/lib/server/reactions');
    n = await import('../../src/lib/server/notifications');
    learn = await import('../../src/lib/server/learn');
  });

  async function member() {
    const h = handle();
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: ALL, consents: [true, false, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    return { handle: h, accountId: s.accountId };
  }

  it('a reaction leaves ONE Rooms line with the count; a reply tells the author; neither carries the post', async () => {
    const author = await member();
    const a = await member();
    const b = await member();
    const post = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: SECRET_BODY });
    expect(post.ok).toBe(true);
    const postId = (post as { postId: string }).postId;
    expect(await reactions.setReaction(a.accountId, postId, 'respect', true)).toEqual({ ok: true });
    await wait(300);
    expect(await reactions.setReaction(b.accountId, postId, 'solidarity', true)).toEqual({ ok: true });
    await wait(300);
    let list = await n.listNotifications(author.accountId);
    const rooms = list.filter((x) => x.kind === 'Rooms');
    expect(rooms).toHaveLength(1); // one line per post, not one per tap
    expect(rooms[0].text).toBe('2 majita have your back on your Fatherhood post.');
    expect(rooms[0].unread).toBe(true);
    const reply = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'a reply ' + SECRET_BODY, parentId: postId });
    expect(reply.ok).toBe(true);
    await wait(300);
    list = await n.listNotifications(author.accountId);
    const mentions = list.filter((x) => x.kind === 'Mentions');
    expect(mentions).toHaveLength(1);
    expect(mentions[0].text).toBe(`${a.handle} answered your post in Fatherhood.`);
    expect(JSON.stringify(list)).not.toContain(SECRET_BODY); // never the text
    expect(await n.listNotifications(a.accountId)).toEqual([]); // the reactor gets nothing
    // a reply to his own post tells nobody
    await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'self reply', parentId: postId });
    await wait(300);
    expect((await n.listNotifications(author.accountId)).filter((x) => x.kind === 'Mentions')).toHaveLength(1);
    // mark all read is his own
    expect(await n.markAllRead(b.accountId)).toBe(0);
    expect(await n.markAllRead(author.accountId)).toBe(2);
    expect((await n.listNotifications(author.accountId)).every((x) => x.unread === false)).toBe(true);
  });

  it('learn progress is a count per track that never goes backwards', async () => {
    const m = await member();
    expect(await learn.lessonProgress(m.accountId)).toEqual({});
    await learn.saveLessonProgress(m.accountId, 'sleep', 2);
    await learn.saveLessonProgress(m.accountId, 'sleep', 1); // reading step 1 again does not undo step 2
    await learn.saveLessonProgress(m.accountId, 'money', 4);
    expect(await learn.lessonProgress(m.accountId)).toEqual({ sleep: 2, money: 4 });
    await learn.saveLessonProgress(m.accountId, 'sleep', 999);
    expect((await learn.lessonProgress(m.accountId)).sleep).toBe(50); // clamped
  });
});
