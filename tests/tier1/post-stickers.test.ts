import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import gbv from '../../config/gbv.v0.json';
import { STICKER_WORDS } from '../../src/lib/sticker-words';

/** F443 (A6 on N8) — which stickers a man may put on a post, whose counts, and taking his own back. Real database, synthetic people. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 post-stickers SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('stickers on the post page', () => {
  let st: typeof import('../../src/lib/server/stickers'), one: typeof import('../../src/lib/server/one-post'), posts: typeof import('../../src/lib/server/posts'), owner: pg.Client;
  const person = async (role = 'member') => { const r = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id, handle`, ['ps_' + randomBytes(5).toString('hex'), role, role === 'expert' ? 'verified' : 'none'])).rows[0]; return { accountId: r.id as string, role }; };
  const post = async (me: { accountId: string }, roomId = 'father') => ((await posts.createPost({ accountId: me.accountId, roomId, body: 'synthetic words' })) as { postId: string }).postId;
  const at = async (me: { accountId: string }, id: string) => (await one.onePost(me.accountId, id))!;
  beforeAll(async () => {
    [st, one, posts] = await Promise.all([import('../../src/lib/server/stickers'), import('../../src/lib/server/one-post'), import('../../src/lib/server/posts')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ps\\_%'`); await owner.end(); };
  });

  it('a brother may use all seven; the author, a professional and an admin none', async () => {
    const a = await person(), id = await post(a);
    expect((await at(await person(), id)).stickers).toEqual({ can: [...STICKER_WORDS], mine: null, got: [] }); expect((await at(a, id)).stickers.can).toEqual([]);
    for (const role of ['expert', 'admin']) { const him = await person(role); expect((await at(him, id)).stickers.can, role).toEqual([]); expect(await st.sendSticker(him, id, 'Respect', 1), role).toMatchObject({ ok: false }); }
  });
  it('one each; only the author reads how many, until he shows his counts', async () => {
    const [a, b, c] = [await person(), await person(), await person()], id = await post(a);
    await st.sendSticker(b, id, 'Light', 1); await st.sendSticker(b, id, 'Respect', 1); await st.sendSticker(c, id, 'Respect', 1);
    expect((await at(b, id)).stickers).toMatchObject({ mine: 'Respect', got: [] }); expect((await at(a, id)).stickers.got).toEqual([{ label: 'Respect', n: 2 }]);
    await one.setShowCounts(a.accountId, id, true); expect((await at(c, id)).stickers.got).toEqual([{ label: 'Respect', n: 2 }]);
  });
  it('he takes back his own and nobody else\'s, and twice is once', async () => {
    const [a, b, c] = [await person(), await person(), await person()], id = await post(a);
    await st.sendSticker(b, id, 'Respect', 1); await st.sendSticker(c, id, 'Light', 1);
    await st.takeSticker(b.accountId, id); await st.takeSticker(b.accountId, id); await st.takeSticker(b.accountId, 'not-an-id');
    expect((await at(b, id)).stickers.mine).toBeNull(); expect((await at(a, id)).stickers.got).toEqual([{ label: 'Light', n: 1 }]);
  });
  it('a room with its own set offers only that set', async () => {
    const [a, b] = [await person(), await person()]; for (const m of [a, b]) await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [gbv.room.id, m.accountId]);
    const id = await post(a, gbv.room.id), s = (await at(b, id)).stickers; expect(s.can.length).toBeGreaterThan(0); expect(s.can.every((x) => gbv.room.allowedStickerCategories.includes(x))).toBe(true); expect(s.can.length).toBeLessThan(STICKER_WORDS.length);
  });
});
