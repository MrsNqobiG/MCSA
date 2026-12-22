import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * U9 (A17 Saved): a man keeps a post to read again. Only a post he may see; his list shows only posts he may STILL see;
 * only his own rows; exported (s23, ids only) and gone with his account or the post (s24). Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 saved SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('saved posts (A17)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let sv: typeof import('../../src/lib/server/saved');
  let feed: typeof import('../../src/lib/server/feed');
  let rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Pool;

  const join = async () => {
    const handle = 'SV_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const post = async (accountId: string, roomId = 'father') => {
    const r = await posts.createPost({ accountId, roomId, body: 'words ' + randomBytes(3).toString('hex') });
    if (!r.ok) throw new Error('post failed: ' + JSON.stringify(r));
    return r.postId;
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    sv = await import('../../src/lib/server/saved');
    feed = await import('../../src/lib/server/feed');
    rights = await import('../../src/lib/server/rights');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('he saves a post: it is in his list (newest first) and flagged on his feed; taking it out removes it', async () => {
    const a = await join(), b = await join();
    const p1 = await post(a.accountId), p2 = await post(a.accountId);
    expect(await sv.setSaved(b.accountId, p1, true)).toEqual({ ok: true });
    expect(await sv.setSaved(b.accountId, p2, true)).toEqual({ ok: true });
    expect(await sv.setSaved(b.accountId, p2, true)).toEqual({ ok: true }); // twice is once
    const list = await sv.listSaved(b.accountId);
    expect(list.map((x) => x.id)).toEqual([p2, p1]);
    expect(list[0]).toMatchObject({ handle: a.handle, roomId: 'father', mine: false });
    expect(JSON.stringify(list)).not.toContain(a.accountId); // only the handle leaves the server
    const mine = (await feed.feedFor(b.accountId)).find((x) => x.id === p1);
    expect(mine?.mySaved).toBe(true);
    expect((await feed.feedFor(a.accountId)).find((x) => x.id === p1)?.mySaved).toBe(false); // never another man's flag
    expect(await sv.setSaved(b.accountId, p1, false)).toEqual({ ok: true });
    expect((await sv.listSaved(b.accountId)).map((x) => x.id)).toEqual([p2]);
  });

  it('only his own list: another man never sees what he saved', async () => {
    const a = await join(), b = await join(), c = await join();
    const p = await post(a.accountId);
    await sv.setSaved(b.accountId, p, true);
    expect(await sv.listSaved(c.accountId)).toEqual([]);
  });

  it('he cannot save a post he may not see (a sensitive room he is not in, a hidden post, a bad id)', async () => {
    const a = await join(), b = await join();
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('bmj', $1) ON CONFLICT DO NOTHING`, [a.accountId]);
    const p = await post(a.accountId, 'bmj');
    expect(await sv.setSaved(b.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
    const h = await post(a.accountId);
    await owner.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [h]);
    expect(await sv.setSaved(b.accountId, h, true)).toEqual({ ok: false, reason: 'not_found' });
    expect(await sv.setSaved(b.accountId, 'not-a-uuid', true)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('his list shows only what he may STILL see: hidden, author-deleted, or a sensitive room he left drop out', async () => {
    const a = await join(), b = await join();
    for (const acc of [a, b]) await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('bmj', $1) ON CONFLICT DO NOTHING`, [acc.accountId]);
    const ps = await post(a.accountId, 'bmj'), ph = await post(a.accountId), pd = await post(a.accountId), keep = await post(a.accountId);
    for (const p of [ps, ph, pd, keep]) expect(await sv.setSaved(b.accountId, p, true)).toEqual({ ok: true });
    await owner.query(`DELETE FROM operational.room_members WHERE room_id = 'bmj' AND account_id = $1`, [b.accountId]);
    await owner.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [ph]);
    await owner.query(`UPDATE operational.posts SET deleted_at = now() WHERE id = $1`, [pd]);
    expect((await sv.listSaved(b.accountId)).map((x) => x.id)).toEqual([keep]);
    // he can still take a post he no longer sees out of his list
    expect(await sv.setSaved(b.accountId, ph, false)).toEqual({ ok: true });
  });

  it('exported to him as post ids (s23); gone with his account, and with the post (s24)', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId), q = await post(a.accountId);
    await sv.setSaved(b.accountId, p, true);
    await sv.setSaved(b.accountId, q, true);
    const out = await rights.exportData(b.accountId) as unknown as { saved: Array<Record<string, unknown>> };
    expect(out.saved.map((x) => x.postId).sort()).toEqual([p, q].sort());
    expect(Object.keys(out.saved[0]).sort()).toEqual(['at', 'postId']); // never the post's words
    await owner.query(`DELETE FROM operational.posts WHERE id = $1`, [q]);
    expect((await owner.query(`SELECT 1 FROM operational.saved_posts WHERE post_id = $1`, [q])).rowCount).toBe(0);
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [b.accountId]);
    expect((await owner.query(`SELECT 1 FROM operational.saved_posts WHERE account_id = $1`, [b.accountId])).rowCount).toBe(0);
  });
});
