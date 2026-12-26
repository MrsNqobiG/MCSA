import { describe, it, expect, beforeAll } from 'vitest';
import { workDone } from '../../src/lib/server/shutdown';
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
    expect(await rally.requestRally(peer.accountId, postId, true)).toEqual({ ok: true, asked: 1, mine: true });
    expect(await rally.requestRally(peer.accountId, postId, true)).toEqual({ ok: true, asked: 1, mine: true });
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

  it('L811: in a rally past two hundred comments the newest ones show, oldest of them first; his own new one is there', async () => {
    const author = await account(), peer = await account();
    const p = (await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'a busy rally' }) as { postId: string }).postId;
    await owner.query(`UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1`, [p]);
    await owner.query(`INSERT INTO operational.posts (account_id, room_id, parent_id, body, created_at, reviewed_at) SELECT $1, 'father', $2, 'w' || g, now() - make_interval(mins => 300 - g), now() FROM generate_series(1, 205) g`, [peer.accountId, p]);
    await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'thank you all', parentId: p });
    const view = (await rally.rallyView(author.accountId, p))!, words = view.words.map((w) => w.body);
    expect(view.more).toBe(true); // L879: the page says so
    expect(words).toEqual([...Array.from({ length: 199 }, (_, i) => `w${i + 7}`), 'thank you all']);
    await owner.query(`UPDATE operational.posts SET hidden = true WHERE parent_id = $1 AND body = ANY($2)`, [p, ['w1', 'w2', 'w3', 'w4', 'w5']]);
    expect(await rally.rallyView(author.accountId, p)).toMatchObject({ more: true }); // 201 left
    await owner.query(`UPDATE operational.posts SET hidden = true WHERE parent_id = $1 AND body = 'w6'`, [p]);
    const all = (await rally.rallyView(author.accountId, p))!;
    expect([all.more, all.words.length, all.words[0].body]).toEqual([false, 200, 'w7']); // exactly two hundred: nothing is left out, and nothing says so
  });

  it('F6: a brother asks: the man is asked once, privately; nothing opens without his yes, and his no is never shown', async () => {
    const [feed, one, notifs, rights] = await Promise.all([import('../../src/lib/server/feed'), import('../../src/lib/server/one-post'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]);
    const man = await account(), b = await account(), c = await account(), blocked = await account();
    const mod = { accountId: (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id, role: 'moderator' };
    const make = async () => (await posts.createPost({ accountId: man.accountId, roomId: 'father', body: 'F6 ' + handle('') }) as { postId: string }).postId;
    const queued = async (p: string) => (await rally.openRallyRequests()).find((q) => q.id === p);
    const p = await make();
    expect(await rally.answerRally(man.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' }); // nobody asked yet
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [man.accountId, blocked.accountId]);
    expect(await rally.requestRally(blocked.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
    for (const m of [b, c, b]) expect(await rally.requestRally(m.accountId, p, true)).toEqual({ ok: true, asked: 1, mine: true });
    await workDone();
    const lines = (await notifs.listNotifications(man.accountId)).filter((n) => n.why === 'rally_ask');
    expect(lines).toHaveLength(1);
    expect(lines[0].href).toBe('/rally/confirm?post=' + p);
    expect(JSON.stringify(lines)).not.toContain(b.handle);
    expect((await one.onePost(man.accountId, p))!.own!.rally).toEqual({ asked: true, answer: null });
    // the moderator sees it at once, but can't open it; other men don't see that anyone asked
    expect(await queued(p)).toMatchObject({ asked: 2, byAuthor: false, saidYes: false });
    expect(await rally.decideRally(mod, p, 'opened')).toEqual({ ok: false, reason: 'decided' });
    const inFeed = async (who: string) => (await feed.feedFor(who, { limit: 200 })).find((x) => x.id === p)!;
    expect(await inFeed(man.accountId)).toMatchObject({ rallyAsked: 0, myRallyRequest: false });
    expect(await inFeed(b.accountId)).toMatchObject({ rallyAsked: 1, myRallyRequest: true });
    // only he can answer; his no takes it off the moderators' list, and the men who asked see what they saw before
    expect(await rally.answerRally(b.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
    const before = await one.onePost(b.accountId, p);
    expect(await rally.answerRally(man.accountId, p, false)).toEqual({ ok: true });
    expect(await one.onePost(b.accountId, p)).toEqual(before);
    expect(await queued(p)).toBeUndefined();
    expect(await rally.decideRally(mod, p, 'opened')).toEqual({ ok: false, reason: 'decided' });
    expect((await rights.exportData(man.accountId)).posts.find((x: { id: string }) => x.id === p)).toMatchObject({ rally_answer: 'no' });
    // asks after his no look like any other ask, and he is not asked again
    const late = await account();
    for (const m of [b, late]) expect(await rally.requestRally(m.accountId, p, true)).toEqual({ ok: true, asked: 1, mine: true });
    await workDone();
    expect((await notifs.listNotifications(man.accountId)).filter((n) => n.why === 'rally_ask')).toHaveLength(1);
    expect(await queued(p)).toBeUndefined();
    expect(await inFeed((await account()).accountId)).toMatchObject({ rallyAsked: 0, myRallyRequest: false }); // a man who had no part in it
    await rally.requestRally(late.accountId, p, false);
    // he changes his mind; the brothers have since taken their asks back, and his yes still stands
    for (const m of [b, c]) await rally.requestRally(m.accountId, p, false);
    expect(await rally.answerRally(man.accountId, p, true)).toEqual({ ok: true });
    expect(await queued(p)).toMatchObject({ asked: 0, saidYes: true });
    expect(await rally.decideRally(mod, p, 'opened')).toEqual({ ok: true });
    expect(await rally.answerRally(man.accountId, p, false)).toEqual({ ok: false, reason: 'decided' });
    // his own ask is his yes, and taking it back takes the yes back
    const q = await make();
    await rally.requestRally(man.accountId, q, true);
    expect(await queued(q)).toMatchObject({ byAuthor: true, saidYes: true });
    await rally.requestRally(man.accountId, q, false);
    expect(await rally.decideRally(mod, q, 'opened')).toEqual({ ok: false, reason: 'decided' });
    // he asks, a brother asks, he takes his back: now he is asked; and his no takes his own ask with it
    const t = await make();
    await rally.requestRally(man.accountId, t, true);
    await rally.requestRally(b.accountId, t, true);
    await rally.requestRally(man.accountId, t, false);
    expect((await one.onePost(man.accountId, t))!.own!.rally).toEqual({ asked: true, answer: null });
    await rally.requestRally(man.accountId, t, true);
    expect(await rally.answerRally(man.accountId, t, false)).toEqual({ ok: true });
    expect((await one.onePost(man.accountId, t))!.rallyAsk).toBe('can');
    // never opened on a post he deleted, or on words still being changed when the moderator tapped
    const gone = await make();
    await rally.requestRally(man.accountId, gone, true);
    await one.deletePost(man.accountId, gone);
    expect(await rally.decideRally(mod, gone, 'opened')).toEqual({ ok: false, reason: 'decided' });
    const racing = await make();
    await rally.requestRally(man.accountId, racing, true);
    await owner.query('BEGIN');
    await owner.query('SELECT 1 FROM operational.posts WHERE id = $1 FOR UPDATE', [racing]);
    const opening = rally.decideRally(mod, racing, 'opened', 0);
    await new Promise((r) => setTimeout(r, 200));
    await owner.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, 'before')`, [racing, man.accountId]);
    await owner.query(`UPDATE operational.posts SET body = 'after', edited_at = now() WHERE id = $1`, [racing]);
    await owner.query('COMMIT');
    expect(await opening).toEqual({ ok: false, reason: 'decided' });
  });

  it('the rally module never names the clinical store', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/lib/server/rally.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/clinical|review_items|getPool\('clinical'\)/);
  });
});
