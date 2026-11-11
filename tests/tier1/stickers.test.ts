import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L608 (W7, A6): a sent sticker is saved on the post (placeholder art, real mechanics). Members and moderators only, never
 * experts (MDR: experts never send stickers). The Better Man Journey room keeps its allowed categories (a banter sticker
 * must not land on a disclosure). Only on a post he may see. One sticker per man per post ("a sticker is a full stop").
 * Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 stickers SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('stickers on posts (A6)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let st: typeof import('../../src/lib/server/stickers');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool, owner: pg.Pool;

  const join = async (role: 'member' | 'expert' = 'member') => {
    const handle = 'ST_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [role === 'member', role === 'member', false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle, role: role as string };
  };
  const post = async (accountId: string, roomId: string) => {
    const r = await posts.createPost({ accountId, roomId, body: 'words ' + randomBytes(3).toString('hex') });
    if (!r.ok) throw new Error('post failed');
    return r.postId;
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    st = await import('../../src/lib/server/stickers');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    return async () => { await op.end(); await owner.end(); };
  });

  it('a member sends a sticker: it is saved on the post, counted, and listed as his recent', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId, 'father');
    expect(await st.sendSticker(b, p, 'Respect', 4)).toEqual({ ok: true });
    expect(await st.stickersOn([p])).toEqual({ [p]: [{ label: 'Respect', n: 1 }] });
    expect(await st.recentStickers(b.accountId)).toEqual(['Respect · 4']);
  });

  it('one per man per post: a second sticker replaces his first, never piles up', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId, 'father');
    await st.sendSticker(b, p, 'Respect', 4);
    await st.sendSticker(b, p, 'Light', 2);
    expect(await st.stickersOn([p])).toEqual({ [p]: [{ label: 'Light', n: 1 }] });
  });

  it('an expert never sends a sticker; a moderator may', async () => {
    const a = await join(), ex = await join('expert'), mod = await join();
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [mod.accountId]);
    const p = await post(a.accountId, 'father');
    expect(await st.sendSticker(ex, p, 'Respect', 1)).toEqual({ ok: false, reason: 'experts_never' });
    expect(await st.sendSticker({ ...mod, role: 'moderator' }, p, 'Respect', 1)).toEqual({ ok: true });
    expect(await st.sendSticker({ ...mod, role: 'admin' }, p, 'Respect', 1)).toEqual({ ok: false, reason: 'experts_never' });
  });

  it('the Better Man Journey room keeps its allowed categories', async () => {
    const a = await join(), b = await join();
    await posts.joinRoom(a.accountId, 'bmj'); await posts.joinRoom(b.accountId, 'bmj');
    const p = await post(a.accountId, 'bmj');
    expect(await st.sendSticker(b, p, 'Celebrate', 1)).toEqual({ ok: false, reason: 'not_allowed_here' });
    expect(await st.sendSticker(b, p, 'I hear you', 1)).toEqual({ ok: true });
  });

  it('only on a post he may see; an unknown category or number is refused', async () => {
    const a = await join(), b = await join(), outsider = await join();
    await posts.joinRoom(a.accountId, 'bmj');
    const hidden = await post(a.accountId, 'bmj');
    expect(await st.sendSticker(outsider, hidden, 'I hear you', 1)).toEqual({ ok: false, reason: 'not_found' });
    const p = await post(a.accountId, 'father');
    expect(await st.sendSticker(b, p, 'Lol', 1)).toEqual({ ok: false, reason: 'bad_sticker' });
    expect(await st.sendSticker(b, p, 'Respect', 9)).toEqual({ ok: false, reason: 'bad_sticker' });
    expect(await st.sendSticker(b, 'not-a-uuid', 'Respect', 1)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('exported to him (s23); gone with his account', async () => {
    const a = await join(), b = await join();
    const p = await post(a.accountId, 'father');
    await st.sendSticker(b, p, 'Respect', 4);
    const out = await rights.exportData(b.accountId) as unknown as { stickers: unknown[] };
    expect(out.stickers).toEqual([expect.objectContaining({ postId: p, category: 'Respect', number: 4 })]);
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [b.accountId]);
    expect((await owner.query(`SELECT 1 FROM operational.post_stickers WHERE account_id = $1`, [b.accountId])).rowCount).toBe(0);
  });
});
