import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M5.3 (Tier 1) — the majita rally. Real database. Proves: asking is a toggle any man can do on a
 * post he can see; only a moderator opens or declines, recorded on the post; the rally view exists
 * only once opened; under tiered timing a peer's word is "In review" until a moderator reveals it
 * and a verified expert's word shows at once with a badge; a moderator can only reveal, never hide;
 * nothing in the module names the clinical store.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 rally SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('majita rally (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let rally: typeof import('../../src/lib/server/rally');
  let owner: pg.Client;
  const handle = (p: string) => p + randomBytes(4).toString('hex');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    rally = await import('../../src/lib/server/rally');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });

  async function account(role: 'member' | 'expert' = 'member', verified = false) {
    const h = handle(role === 'expert' ? 'rx_' : 'rm_');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, false, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (verified) await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, accountId: s.accountId };
  }

  it('ask → a moderator opens → words: peer in review until revealed, expert at once; a member cannot decide', async () => {
    const author = await account();
    const peer = await account();
    const expert = await account('expert', true);
    const mod = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(mod, 'a seeded moderator').toBeTruthy();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'rally test post ' + author.handle, rally: true });
    expect(p.ok).toBe(true);
    const postId = (p as { postId: string }).postId;
    // the author's own request was recorded by createPost; a peer asks too; asking twice is once
    expect(await rally.requestRally(peer.accountId, postId, true)).toEqual({ ok: true, asked: 2, mine: true });
    expect(await rally.requestRally(peer.accountId, postId, true)).toEqual({ ok: true, asked: 2, mine: true });
    expect(await rally.requestRally(peer.accountId, 'not-a-uuid', true)).toEqual({ ok: false, reason: 'not_found' });
    expect(await rally.rallyView(peer.accountId, postId)).toBeNull(); // not open yet
    const queue = await rally.openRallyRequests();
    expect(queue.find((q) => q.id === postId)).toMatchObject({ asked: 2, byAuthor: true, room: 'Fatherhood' });
    expect(await rally.decideRally({ accountId: peer.accountId, role: 'member' }, postId, 'opened')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await rally.decideRally({ accountId: mod.id, role: 'moderator' }, postId, 'opened')).toEqual({ ok: true });
    expect(await rally.decideRally({ accountId: mod.id, role: 'moderator' }, postId, 'declined')).toEqual({ ok: false, reason: 'decided' });
    expect(await rally.requestRally(peer.accountId, postId, false)).toEqual({ ok: false, reason: 'already_open' });

    // words
    const w1 = await posts.createPost({ accountId: peer.accountId, roomId: 'father', body: 'peer word', parentId: postId });
    const w2 = await posts.createPost({ accountId: expert.accountId, roomId: 'father', body: 'expert word', parentId: postId });
    expect(w1.ok && w2.ok).toBe(true);
    let view = (await rally.rallyView(author.accountId, postId))!;
    expect(view.timing).toBe('tiered');
    expect(view.post).toMatchObject({ id: postId, handle: author.handle, asked: 2, byAuthor: true });
    const peerWord = view.words.find((w) => w.handle === peer.handle)!;
    const expertWord = view.words.find((w) => w.handle === expert.handle)!;
    expect(peerWord).toMatchObject({ pending: true, badge: '' });
    expect(expertWord).toMatchObject({ pending: false, badge: 'EXPERT' });
    const inReview = await rally.wordsInReview();
    expect(inReview.some((w) => w.id === peerWord.id)).toBe(true);
    expect(inReview.some((w) => w.id === expertWord.id)).toBe(false);
    expect(await rally.reviewWord({ accountId: peer.accountId, role: 'member' }, peerWord.id)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await rally.reviewWord({ accountId: mod.id, role: 'moderator' }, peerWord.id)).toEqual({ ok: true });
    view = (await rally.rallyView(author.accountId, postId))!;
    expect(view.words.find((w) => w.id === peerWord.id)!.pending).toBe(false);
    expect(await rally.reviewWord({ accountId: mod.id, role: 'moderator' }, peerWord.id)).toEqual({ ok: false, reason: 'not_found' }); // once
    // a declined post never becomes a rally
    const p2 = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'second', rally: true });
    const id2 = (p2 as { postId: string }).postId;
    expect(await rally.decideRally({ accountId: mod.id, role: 'moderator' }, id2, 'declined')).toEqual({ ok: true });
    expect(await rally.rallyView(author.accountId, id2)).toBeNull();
    expect((await rally.openRallyRequests()).some((q) => q.id === id2)).toBe(false);
  });

  it('the rally module never names the clinical store', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/lib/server/rally.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/clinical|review_items|getPool\('clinical'\)/);
  });
});
