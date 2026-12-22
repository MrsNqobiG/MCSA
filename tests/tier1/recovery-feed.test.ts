import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Tier-1 auth (recovery → fresh session, code regeneration) + the feed's rules
 * (NODE A5 ordering, what is never shown, the sensitive-room wall). Real database.
 * Written before the implementation.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 recovery/feed SKIPPED: database not configured. Not closable on a skip.');

const ACKS = [true, true, true];

describe.skipIf(!HAVE_DB)('recovery + feed (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'F_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    await posts.ensureRooms();
    return async () => { await op.end(); };
  });

  it('recovery signs him in with a FRESH session (every old one dead) and reports how many codes are left', async () => {
    const me = await join();
    const old = await auth.signIn(me.handle, 'correct horse battery');
    const res = await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[2], newPassphrase: 'a brand new passphrase' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.remaining).toBe(4);
    expect(await auth.getSession(old!)).toBeNull();
    const s = await auth.getSession(res.sessionId);
    expect(s?.handle).toBe(me.handle);
  });

  it('regenerating codes returns five new ones and kills every old one', async () => {
    const me = await join();
    const fresh = await id.regenerateRecoveryCodes(me.accountId);
    expect(fresh).toHaveLength(5);
    expect(fresh.some((c) => me.recoveryCodes.includes(c))).toBe(false);
    expect(await id.recoverWithCode({ handle: me.handle, code: me.recoveryCodes[0], newPassphrase: 'a brand new passphrase' })).toMatchObject({ ok: false });
    expect(await id.recoverWithCode({ handle: me.handle, code: fresh[0], newPassphrase: 'a brand new passphrase' })).toMatchObject({ ok: true, remaining: 4 });
    const stored = (await op.query('SELECT code_hash FROM operational.recovery_codes WHERE account_id = $1', [me.accountId])).rows;
    for (const r of stored) for (const c of fresh) expect(r.code_hash).not.toContain(c);
  });

  it('NODE A5 ordering: joined rooms first, then newest first — and nothing else decides the order', async () => {
    const a = await join(), b = await join();
    const p1 = await posts.createPost({ accountId: b.accountId, roomId: 'money', body: 'first, not my room ' + b.handle });
    const p2 = await posts.createPost({ accountId: b.accountId, roomId: 'faith', body: 'second, MY room ' + b.handle });
    const p3 = await posts.createPost({ accountId: b.accountId, roomId: 'money', body: 'third, not my room ' + b.handle });
    if (!p1.ok || !p2.ok || !p3.ok) throw new Error('post failed');
    await posts.joinRoom(a.accountId, 'faith');
    const mine = (await feed.feedFor(a.accountId, { limit: 200 })).filter((p) => p.handle === b.handle).map((p) => p.id);
    expect(mine).toEqual([p2.postId, p3.postId, p1.postId]);
  });

  it('F28: page by page he gets every post once, his rooms first, even when two were written in the same instant', async () => {
    const a = await join(), b = await join();
    const made: string[] = [];
    for (let i = 0; i < 7; i++) { const r = await posts.createPost({ accountId: b.accountId, roomId: i % 2 ? 'faith' : 'money', body: `page ${i} ${b.handle}` }); if (!r.ok) throw new Error('post'); made.push(r.postId); }
    await op.query(`UPDATE operational.posts SET created_at = timestamptz '2026-12-01 10:00:00.123456+02' WHERE id = ANY($1)`, [made.slice(0, 4)]); // same microsecond
    await posts.joinRoom(a.accountId, 'faith');
    const whole = (await feed.feedFor(a.accountId, { limit: 200 })).map((p) => p.id);
    const paged: string[] = []; let after: string | undefined;
    for (let i = 0; i < 200; i++) {
      const page = await feed.feedPage(a.accountId, { limit: 3, after });
      paged.push(...page.posts.map((p) => p.id));
      if (!page.next || paged.length >= whole.length) { if (whole.length < 200) expect(page.next).toBeNull(); break; }
      expect(feed.FEED_PLACE.test(page.next)).toBe(true); after = page.next;
    }
    expect(paged.slice(0, whole.length)).toEqual(whole);
    expect(new Set(paged).size).toBe(paged.length);
    // a post taken down between two pages does not lose his place
    const first = await feed.feedPage(a.accountId, { limit: 2 });
    await op.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [first.posts[1].id]);
    expect((await feed.feedPage(a.accountId, { limit: 2, after: first.next! })).posts.map((p) => p.id)).toEqual(whole.slice(2, 4));
    await op.query('UPDATE operational.posts SET deleted_at = NULL WHERE id = $1', [first.posts[1].id]);
  });

  it('posting in a room joins it (there is no join button in the design)', async () => {
    const a = await join();
    await posts.createPost({ accountId: a.accountId, roomId: 'rel', body: 'hello' });
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id = 'rel'`, [a.accountId])).rowCount).toBe(1);
  });

  it('never shown: hidden, author-deleted, demo-seeded, or posts of a man who asked to be deleted', async () => {
    const a = await join(), b = await join();
    const mk = async (body: string) => { const r = await posts.createPost({ accountId: b.accountId, roomId: 'growth', body }); if (!r.ok) throw new Error('post'); return r.postId; };
    const visible = await mk('visible'), hidden = await mk('hidden'), deleted = await mk('deleted');
    const demo = await posts.createPost({ accountId: b.accountId, roomId: 'growth', body: 'demo', isDemo: true });
    await op.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [hidden]);
    await op.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [deleted]);
    let ids = (await feed.feedFor(a.accountId, { limit: 200 })).map((p) => p.id);
    expect(ids).toContain(visible);
    expect(ids).not.toContain(hidden);
    expect(ids).not.toContain(deleted);
    if (demo.ok) expect(ids).not.toContain(demo.postId);

    await rights.requestDeletion(b.accountId);
    ids = (await feed.feedFor(a.accountId, { limit: 200 })).map((p) => p.id);
    expect(ids).not.toContain(visible); // gone from view at once, not in 30 days
  });

  it('the sensitive-room wall: Better Man Journey posts reach the home feed ONLY of men who are in that room', async () => {
    const outsider = await join(), member = await join(), author = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'bmj', body: 'Something I have not told anyone.' });
    if (!p.ok) throw new Error('post failed');
    await posts.joinRoom(member.accountId, 'bmj');
    expect((await feed.feedFor(outsider.accountId, { limit: 200 })).map((x) => x.id)).not.toContain(p.postId);
    expect((await feed.feedFor(member.accountId, { limit: 200 })).map((x) => x.id)).toContain(p.postId);
    expect((await feed.feedFor(author.accountId, { limit: 200 })).map((x) => x.id)).toContain(p.postId);
    // the room itself is readable once he has opened (= joined) it, and not before
    expect(await feed.roomPosts(outsider.accountId, 'bmj')).toEqual([]);
    expect((await feed.roomPosts(member.accountId, 'bmj')).map((x) => x.id)).toContain(p.postId);
  });

  it('the feed never exposes an account id — only the pseudonymous handle', async () => {
    const a = await join();
    await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'hello' });
    const raw = JSON.stringify(await feed.feedFor(a.accountId, { limit: 50 }));
    expect(raw).not.toContain(a.accountId);
    expect(raw).not.toMatch(/account_id|accountId/);
  });
});
