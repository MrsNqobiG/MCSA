import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F1 (N8, MJ-10..MJ-13): one post with its replies, and what its author may do with it. Written first. Real database.
 * Operator, interaction rules: "replies open except in the sensitive room and on heavy-words posts"; "block works
 * everywhere"; "delete any time; short edit window; edit history staff-only".
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 own-post SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('a post, its replies, and its author (N8, MJ-10..13)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let one: typeof import('../../src/lib/server/one-post');
  let feed: typeof import('../../src/lib/server/feed');
  let saved: typeof import('../../src/lib/server/saved');
  let reactions: typeof import('../../src/lib/server/reactions');
  let rally: typeof import('../../src/lib/server/rally');
  let reports: typeof import('../../src/lib/server/reports');
  let rights: typeof import('../../src/lib/server/rights');
  let dm: typeof import('../../src/lib/server/dm');
  let owner: pg.Pool;

  type Man = { accountId: string; handle: string };
  const join = async (crisisFeatures = false): Promise<Man> => {
    const handle = 'OP_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisisFeatures, crisisFeatures, crisisFeatures] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const write = async (m: Man, over: { body?: string; roomId?: string; parentId?: string; visibility?: 'room' | 'public' | 'trusted' } = {}) => {
    const r = await posts.createPost({ accountId: m.accountId, roomId: 'father', body: 'words ' + randomBytes(3).toString('hex'), ...over });
    if (!r.ok) throw new Error('post failed: ' + r.reason);
    return r.postId;
  };
  const see = async (m: Man, postId: string) => {
    const r = await one.onePost(m.accountId, postId);
    if (!r) throw new Error('not visible');
    return r;
  };
  const row = async (postId: string) => (await owner.query('SELECT * FROM operational.posts WHERE id = $1', [postId])).rows[0];
  const items = async (postId: string) => (await owner.query('SELECT * FROM clinical.review_items WHERE post_ref = $1 ORDER BY created_at', [postId])).rows;
  const history = async (postId: string) => (await owner.query('SELECT * FROM operational.post_edits WHERE post_id = $1 ORDER BY edited_at', [postId])).rows;
  const events = async (type: string, postId: string) => (await owner.query(`SELECT * FROM audit.log WHERE event_type = $1 AND meta->>'postId' = $2`, [type, postId])).rows;
  const older = (postId: string, minutes: number) => owner.query(`UPDATE operational.posts SET created_at = now() - make_interval(mins => $2) WHERE id = $1`, [postId, minutes]);
  const block = (a: Man, b: Man, on = true) => dm.setBlock(a.accountId, b.handle, on);
  const HEAVY = 'there is no point any more';

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    one = await import('../../src/lib/server/one-post');
    feed = await import('../../src/lib/server/feed');
    saved = await import('../../src/lib/server/saved');
    reactions = await import('../../src/lib/server/reactions');
    rally = await import('../../src/lib/server/rally');
    reports = await import('../../src/lib/server/reports');
    rights = await import('../../src/lib/server/rights');
    dm = await import('../../src/lib/server/dm');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await posts.ensureRooms();
    expect(posts.presort(HEAVY).categories.length).toBeGreaterThan(0); // the words these tests rely on
    return async () => { await owner.end(); };
  });

  describe('reading', () => {
    it('shows the post and its replies oldest first, and never an account id', async () => {
      const a = await join(), b = await join(), c = await join();
      const p = await write(a, { body: 'the post itself' });
      const r1 = await write(b, { parentId: p, body: 'first back' }), r2 = await write(c, { parentId: p, body: 'second back' });
      const got = await see(b, p);
      expect(got).toMatchObject({ id: p, parentId: null, handle: a.handle, roomId: 'father', body: 'the post itself', mine: false, edited: false, replies: 'open', rallyOpen: false });
      expect(got.items.map((x) => [x.id, x.handle, x.body, x.mine])).toEqual([[r1, b.handle, 'first back', true], [r2, c.handle, 'second back', false]]);
      for (const m of [a, b, c]) expect(JSON.stringify(got)).not.toContain(m.accountId);
    });

    it('only the author is given the counts, the edit time and the reply switch', async () => {
      const a = await join(), b = await join();
      const p = await write(a);
      await reactions.setReaction(b.accountId, p, 'respect', true);
      const his = await see(b, p);
      expect(his.myRespect).toBe(true);
      expect([his.own, his.counts]).toEqual([null, null]); // counts are hidden from everyone but him (operator, 25 Oct)
      expect(JSON.stringify(his)).not.toMatch(/"(respectN|solidarityN)"/);
      const { own, counts } = await see(a, p);
      expect(counts).toEqual({ respectN: 1, solidarityN: 0 });
      expect(own).toMatchObject({ showCounts: false, canEdit: true, canReopen: true });
      expect(Date.parse(own!.editUntil)).toBeGreaterThan(Date.now());
    });

    it('F4: the author shows the counts to everyone and hides them again; nobody else can, and not on a deleted post', async () => {
      const a = await join(), b = await join();
      const p = await write(a);
      await reactions.setReaction(b.accountId, p, 'solidarity', true);
      expect(await one.setShowCounts(b.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.setShowCounts(a.accountId, 'nope', true)).toEqual({ ok: false, reason: 'not_found' });
      expect((await see(b, p)).counts).toBeNull();
      expect(await one.setShowCounts(a.accountId, p, true)).toEqual({ ok: true, counts: 'shown' });
      expect((await see(b, p)).counts).toEqual({ respectN: 0, solidarityN: 1 });
      expect((await see(a, p)).own!.showCounts).toBe(true);
      expect(await one.setShowCounts(a.accountId, p, false)).toEqual({ ok: true, counts: 'hidden' });
      expect((await see(b, p)).counts).toBeNull();
      await one.deletePost(a.accountId, p);
      expect(await one.setShowCounts(a.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
    });

    it('is not found for: a made-up id, a demo row, a removed post, a deleted one, a trusted post, a sensitive room he is not in', async () => {
      const a = await join(), b = await join();
      expect(await one.onePost(b.accountId, 'demo-1')).toBeNull();
      expect(await one.onePost(b.accountId, '00000000-0000-4000-8000-000000000000')).toBeNull();
      const hidden = await write(a), demo = await write(a), trusted = await write(a, { visibility: 'trusted' }), gbv = await write(a, { roomId: 'gbv' }).catch(() => null);
      await owner.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [hidden]);
      await owner.query('UPDATE operational.posts SET is_demo = true WHERE id = $1', [demo]);
      for (const x of [hidden, demo, trusted]) expect(await one.onePost(b.accountId, x)).toBeNull();
      const sensitive = (await owner.query(`SELECT id FROM operational.rooms WHERE tier = 'sensitive' LIMIT 1`)).rows[0].id;
      const inside = gbv ?? await write(a, { roomId: sensitive });
      expect(await one.onePost(b.accountId, inside)).toBeNull();
      expect(await one.onePost(a.accountId, inside)).not.toBeNull();
    });

    it('a reply is only visible while its post is; a removed or deleted reply drops out', async () => {
      const a = await join(), b = await join(), c = await join();
      const p = await write(a), r = await write(b, { parentId: p }), gone = await write(b, { parentId: p }), taken = await write(b, { parentId: p });
      await one.deletePost(b.accountId, gone);
      await owner.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [taken]);
      expect((await see(c, p)).items.map((x) => x.id)).toEqual([r]);
      expect((await see(c, r))).toMatchObject({ id: r, parentId: p, items: [] });
      await one.deletePost(a.accountId, p);
      expect(await one.onePost(c.accountId, r)).toBeNull();
    });

    it('long threads come a page at a time, and no reply is lost or repeated', async () => {
      const a = await join(), b = await join();
      const p = await write(a);
      await owner.query(`INSERT INTO operational.posts (account_id, room_id, parent_id, body, created_at) SELECT $1, 'father', $2, 'r' || g, now() FROM generate_series(1, 55) g`, [b.accountId, p]); // all in one instant
      const first = await see(a, p);
      expect(first.items).toHaveLength(50);
      expect(first.more).toBeTruthy();
      const rest = await one.onePost(a.accountId, p, first.more!);
      expect(rest!.items).toHaveLength(5);
      expect(rest!.more).toBeNull();
      expect(new Set([...first.items, ...rest!.items].map((x) => x.id)).size).toBe(55);
      expect((await one.onePost(a.accountId, p, 'rubbish'))!.items).toHaveLength(50); // a bad cursor is the first page
    });

    it('words on an open rally stay behind the rally and its review, never listed here', async () => {
      const a = await join(), b = await join();
      const p = await write(a);
      await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [p]);
      await write(b, { parentId: p, body: 'not yet seen by a moderator' });
      expect(await see(a, p)).toMatchObject({ rallyOpen: true, items: [] });
    });
  });

  describe('block works everywhere, both ways', () => {
    it('neither man meets the other: feed, room, post, replies, saved, reactions, answering, rally', async () => {
      const a = await join(), b = await join(), c = await join();
      const pa = await write(a), pb = await write(b), pc = await write(c);
      await write(a, { parentId: pc }); await write(b, { parentId: pc });
      await saved.setSaved(b.accountId, pa, true);
      await block(a, b);
      for (const [me, other, post] of [[a, b, pb], [b, a, pa]] as const) {
        expect((await feed.feedFor(me.accountId, { limit: 200 })).some((x) => x.handle === other.handle)).toBe(false);
        expect((await feed.roomPosts(me.accountId, 'father', 200)).some((x) => x.handle === other.handle)).toBe(false);
        expect(await one.onePost(me.accountId, post)).toBeNull();
        expect((await see(me, pc)).items.map((x) => x.handle)).toEqual([me.handle]);
        expect(await reactions.setReaction(me.accountId, post, 'respect', true)).toEqual({ ok: false, reason: 'not_found' });
        expect(await saved.setSaved(me.accountId, post, true)).toEqual({ ok: false, reason: 'not_found' });
        expect(await posts.createPost({ accountId: me.accountId, roomId: 'father', body: 'x', parentId: post })).toEqual({ ok: false, reason: 'bad_room' });
        expect(await rally.requestRally(me.accountId, post, true)).toEqual({ ok: false, reason: 'not_found' });
      }
      expect(await saved.listSaved(b.accountId)).toEqual([]);
      await block(a, b, false);
      expect(await one.onePost(b.accountId, pa)).not.toBeNull(); // unblocked: it is all there again
      expect(await saved.listSaved(b.accountId)).toHaveLength(1);
    });
  });

  describe('editing', () => {
    it('changes his words, marks the post Edited, and keeps the old words where only staff can reach them', async () => {
      const a = await join(), b = await join();
      const p = await write(a, { body: 'the first words' });
      expect(await one.editPost(a.accountId, p, '  the better words  ')).toEqual({ ok: true, changed: true });
      const got = await see(b, p);
      expect(got).toMatchObject({ body: 'the better words', edited: true });
      expect(JSON.stringify([got, await see(a, p), await feed.feedFor(b.accountId)])).not.toContain('the first words');
      expect((await history(p)).map((h) => [h.old_body, h.account_id])).toEqual([['the first words', a.accountId]]);
      const ev = await events('post.edited', p);
      expect(ev).toHaveLength(1);
      expect(JSON.stringify(ev[0].meta)).not.toMatch(/words/);
    });

    it('the same words again is not an edit', async () => {
      const a = await join();
      const p = await write(a, { body: 'as it was' });
      expect(await one.editPost(a.accountId, p, ' as it was ')).toEqual({ ok: true, changed: false });
      expect((await see(a, p)).edited).toBe(false);
      expect(await history(p)).toEqual([]);
    });

    it('refuses: another man, empty or too long, after the window, a deleted or removed post, an open rally', async () => {
      const a = await join(), b = await join();
      const p = await write(a, { body: 'mine' });
      expect(await one.editPost(b.accountId, p, 'his')).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.editPost(a.accountId, 'demo-1', 'x')).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.editPost(a.accountId, p, '   ')).toEqual({ ok: false, reason: 'empty' });
      expect(await one.editPost(a.accountId, p, 'x'.repeat(5001))).toEqual({ ok: false, reason: 'too_long' });
      await older(p, one.editWindowMinutes - 1);
      expect(await one.editPost(a.accountId, p, 'just in time')).toEqual({ ok: true, changed: true });
      await older(p, one.editWindowMinutes + 1);
      expect(await one.editPost(a.accountId, p, 'too late')).toEqual({ ok: false, reason: 'window_closed' });
      expect((await see(a, p)).own!.canEdit).toBe(false);
      expect((await row(p)).body).toBe('just in time');
      const hidden = await write(a), gone = await write(a), rallied = await write(a);
      await owner.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [hidden]);
      await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [rallied]);
      await one.deletePost(a.accountId, gone);
      expect(await one.editPost(a.accountId, hidden, 'x')).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.editPost(a.accountId, gone, 'x')).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.editPost(a.accountId, rallied, 'x')).toEqual({ ok: false, reason: 'rally_open' });
    });

    it('new words get the same human review as a new post, and only with his consent', async () => {
      const yes = await join(true), no = await join(false);
      const p = await write(yes, { body: 'a plain day' }), q = await write(no, { body: 'a plain day' });
      expect(await items(p)).toHaveLength(0);
      expect(await one.editPost(yes.accountId, p, HEAVY)).toEqual({ ok: true, changed: true }); // never blocked
      expect((await items(p)).map((i) => i.queue)).toEqual(['distress']);
      expect((await row(p)).body).toBe(HEAVY);
      await one.editPost(yes.accountId, p, HEAVY + ' today'); // the same worry, already waiting for a person: not twice
      expect(await items(p)).toHaveLength(1);
      await one.editPost(no.accountId, q, HEAVY);
      expect(await items(q)).toHaveLength(0);
    });

    it('softening the words never takes the item away from the reviewer', async () => {
      const a = await join(true);
      const p = await write(a, { body: HEAVY });
      await one.editPost(a.accountId, p, 'never mind');
      expect((await items(p)).map((i) => i.status)).toEqual(['open']);
      expect((await history(p))[0].old_body).toBe(HEAVY);
    });

    it('a rally word a moderator already showed goes back to review when it changes', async () => {
      const a = await join(), b = await join();
      const p = await write(a), w = await write(b, { parentId: p, body: 'kind' });
      await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [p]);
      await owner.query('UPDATE operational.posts SET reviewed_at = now(), reviewed_by = $2 WHERE id = $1', [w, a.accountId]);
      await one.editPost(b.accountId, w, 'not kind');
      expect(await row(w)).toMatchObject({ reviewed_at: null, reviewed_by: null });
    });

    it('two edits at the same moment both land in the history', async () => {
      const a = await join();
      const p = await write(a, { body: 'zero' });
      await Promise.all([one.editPost(a.accountId, p, 'one'), one.editPost(a.accountId, p, 'two')]);
      const h = (await history(p)).map((x) => x.old_body);
      expect(h).toHaveLength(2);
      expect(new Set([...h, (await row(p)).body])).toEqual(new Set(['zero', 'one', 'two']));
    });

    it('a moderator deciding a report sees what the post said before; the reporter and members never do', async () => {
      const a = await join(), b = await join();
      const p = await write(a, { body: 'the rude version' });
      await reports.fileReport(b.accountId, { kind: 'post', ref: p, roomId: 'father', reason: 'rude' });
      await one.editPost(a.accountId, p, 'the polite version');
      const item = (await reports.openReports(200)).find((r) => r.ref === p)!;
      expect(item.target).toMatchObject({ body: 'the polite version', before: ['the rude version'] });
    });
  });

  describe('the pre-sort never gets lost (review of F1)', () => {
    const clinicalDown = async <T>(run: () => Promise<T>): Promise<T> => {
      const db = await import('../../src/lib/server/db');
      const spy = vi.spyOn(db.getPool('clinical'), 'query').mockRejectedValue(new Error('down') as never);
      try { return await run(); } finally { spy.mockRestore(); }
    };
    const later = (postId: string) => owner.query(`UPDATE operational.posts SET created_at = created_at - interval '1 minute', edited_at = edited_at - interval '1 minute' WHERE id = $1`, [postId]);

    it('with the clinical store down a post and an edit still go through, and are reviewed once it is back', async () => {
      const a = await join(true);
      const p = await clinicalDown(() => write(a, { body: HEAVY }));
      const q = await write(a, { body: 'a plain day' });
      expect(await clinicalDown(() => one.editPost(a.accountId, q, HEAVY))).toEqual({ ok: true, changed: true });
      for (const x of [p, q]) { expect((await row(x)).presort_due).toBe(true); expect(await items(x)).toHaveLength(0); await later(x); }
      await one.retryPresort();
      for (const x of [p, q]) { expect(await items(x)).toHaveLength(1); expect(await row(x)).toMatchObject({ presort_due: false, replies_closed: true }); }
      await one.retryPresort();
      expect(await items(p)).toHaveLength(1);
    });

    it('F513: one post that can\'t be sorted never keeps the ones after it from the pre-sort; the job still says that it failed', async () => {
      const a = await join(true), [p, q] = await clinicalDown(async () => [await write(a, { body: HEAVY }), await write(a, { body: HEAVY })]);
      await later(p); await later(p); await later(q); // p has waited longer, so it is always first in line
      const cl = (await import('../../src/lib/server/db')).getPool('clinical'), real = cl.query.bind(cl) as (s: string, v: unknown[]) => Promise<pg.QueryResult>;
      const bad = vi.spyOn(cl, 'query').mockImplementation(((s: string, v: unknown[]) => (s.includes('INSERT INTO clinical.review_items') && v[0] === p ? Promise.reject(new Error('synthetic')) : real(s, v))) as never);
      try { await expect(one.retryPresort()).rejects.toThrow('synthetic'); } finally { bad.mockRestore(); }
      expect(await items(q)).toHaveLength(1); expect(await items(p)).toHaveLength(0); expect((await row(p)).presort_due).toBe(true);
      await one.retryPresort(); expect(await items(p)).toHaveLength(1);
    });

    it('softened or deleted while it waits: the first words still reach a person, and are wiped only after', async () => {
      const a = await join(true);
      const [p, q] = await clinicalDown(async () => {
        const x = await write(a, { body: HEAVY }), y = await write(a, { body: HEAVY });
        await one.editPost(a.accountId, x, 'never mind');
        expect(await one.deletePost(a.accountId, y)).toEqual({ ok: true });
        return [x, y];
      });
      expect((await row(q)).body).toBe(HEAVY);
      await later(p); await later(q);
      await one.retryPresort();
      expect(await items(p)).toHaveLength(1);
      expect(await items(q)).toHaveLength(1);
      await owner.query(`UPDATE clinical.review_items SET status = 'reviewed' WHERE post_ref = $1`, [q]);
      await one.wipeDeletedPosts();
      expect((await row(q)).body).toBe(one.WIPED);
    });
  });

  it('the same post sent twice after a lost answer lands once', async () => {
    const a = await join(), b = await join();
    const ref = randomUUID();
    const send = (m: Man) => posts.createPost({ accountId: m.accountId, roomId: 'father', body: 'once', clientRef: ref });
    const [x, y] = await Promise.all([send(a), send(a)]);
    expect(x).toMatchObject({ ok: true }); expect(y).toMatchObject({ ok: true, postId: (x as { postId: string }).postId });
    expect((await send(b) as { postId: string }).postId).not.toBe((x as { postId: string }).postId); // his own reference only
  });

  it('a post may start with replies off, like any he turns off later', async () => {
    const a = await join(), b = await join();
    const r = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'quiet one', repliesClosed: true });
    if (!r.ok) throw new Error('post failed');
    expect((await see(b, r.postId)).replies).toBe('closed');
    expect((await see(a, r.postId)).own!.canReopen).toBe(true);
  });

  it('a saved reply leaves his list with the post it answers', async () => {
    const a = await join(), b = await join(), c = await join();
    const p = await write(a), r = await write(b, { parentId: p });
    await saved.setSaved(c.accountId, r, true);
    expect(await saved.listSaved(c.accountId)).toHaveLength(1);
    await block(a, c);
    expect(await saved.listSaved(c.accountId)).toEqual([]);
    expect(await saved.setSaved(c.accountId, r, true)).toEqual({ ok: false, reason: 'not_found' });
    await block(a, c, false);
    await one.deletePost(a.accountId, p);
    expect(await saved.listSaved(c.accountId)).toEqual([]);
  });

  it('F140: the link under words he shared says he got help: it is in his data copy, and it goes when he deletes the post', async () => {
    const { exportData } = await import('../../src/lib/server/rights');
    const a = await join();
    const r = await posts.createPost({ accountId: a.accountId, roomId: 'father', body: 'it helped (synthetic)', card: 'help' });
    if (!r.ok) throw new Error(r.reason);
    const mine = async () => (await exportData(a.accountId)).posts.find((p: { id: string }) => p.id === r.postId);
    expect(await mine()).toMatchObject({ card: 'help' });
    await one.deletePost(a.accountId, r.postId);
    expect(await row(r.postId)).toMatchObject({ body: '[deleted]', card: null });
  });

  it('a moderator decides only on the words he read', async () => {
    const a = await join(), b = await join(), mod = { accountId: (await join()).accountId, role: 'moderator' };
    const p = await write(a, { body: 'please rally' });
    await rally.requestRally(b.accountId, p, true);
    await rally.answerRally(a.accountId, p, true); // F6: nothing opens without his yes
    const seen = (await rally.openRallyRequests()).find((x) => x.id === p)!.edits;
    await one.editPost(a.accountId, p, 'something else');
    expect(await rally.decideRally(mod, p, 'opened', seen)).toEqual({ ok: false, reason: 'decided' });
    expect(await rally.decideRally(mod, p, 'opened', seen + 1)).toEqual({ ok: true });
    const w = await write(b, { parentId: p, body: 'kind' });
    await one.editPost(b.accountId, w, 'not kind');
    expect(await rally.reviewWord(mod, w, 0)).toEqual({ ok: false, reason: 'not_found' });
    expect((await rally.wordsInReview()).find((x) => x.id === w)).toMatchObject({ body: 'not kind', edits: 1 });
    expect(await rally.reviewWord(mod, w, 1)).toEqual({ ok: true });
  });

  it('a block holds inside a rally and in the faces beside a reaction', async () => {
    const a = await join(), b = await join(), c = await join();
    const p = await write(c);
    await reactions.setReaction(a.accountId, p, 'solidarity', true);
    await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [p]);
    await write(a, { parentId: p, body: 'from a' });
    expect((await rally.rallyView(b.accountId, p))!.words).toHaveLength(1);
    await block(a, b);
    const v = (await rally.rallyView(b.accountId, p))!;
    expect(v.words).toEqual([]);
    expect(v.post.solidarityBy).toEqual([]);
    expect((await feed.feedFor(b.accountId, { limit: 200 })).find((x) => x.id === p)!.solidarityBy).toEqual([]);
    expect((await rally.rallyView(c.accountId, p))!.words).toHaveLength(1);
  });

  it('after a moderator said no to a rally, he is not told a moderator will decide', async () => {
    const a = await join(), b = await join();
    const p = await write(a);
    expect((await see(b, p)).rallyAsk).toBe('can');
    await rally.requestRally(b.accountId, p, true);
    expect((await see(b, p)).rallyAsk).toBe('asked');
    await rally.decideRally({ accountId: a.accountId, role: 'moderator' }, p, 'declined');
    expect((await see(b, p)).rallyAsk).toBe('closed');
    expect(await rally.requestRally(a.accountId, p, true)).toEqual({ ok: false, reason: 'declined' });
  });

  it('the distress queue says how many are waiting in all, not only the 50 it shows (L794)', async () => {
    const page = await import('../../src/routes/review/+page.server');
    const staff = await join();
    const ev = { locals: { session: { accountId: staff.accountId, role: 'moderator', handle: staff.handle, expertStatus: null, mfaEnrolled: true } }, url: new URL('https://x/review?why=shift') };
    const load = () => (page.load as (e: unknown) => Promise<{ items: unknown[]; open: number }>)(ev);
    const before = (await load()).open;
    try {
      await owner.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, derived_from) SELECT gen_random_uuid(), gen_random_uuid(), 'distress', '{}', 'test', 'L794' FROM generate_series(1, 60)`);
      const r = await load();
      expect([r.items.length, r.open]).toEqual([50, before + 60]);
    } finally { await owner.query(`DELETE FROM clinical.review_items WHERE derived_from = 'L794'`); }
  });

  it('the person reviewing a flagged post reads what it said before; an expert is told to ask a moderator', async () => {
    const page = await import('../../src/routes/review/+page.server');
    const open = async (role: string) => {
      const staff = await join();
      const ev = { locals: { session: { accountId: staff.accountId, role, handle: staff.handle, expertStatus: role === 'expert' ? 'verified' : null, mfaEnrolled: true } }, url: new URL('https://x/review?why=shift') };
      return (await (page.load as (e: unknown) => Promise<{ items: { post: { body: string; before: string[]; changed: boolean; deleted: boolean } | null }[] }>)(ev)).items.map((i) => i.post);
    };
    await owner.query(`UPDATE clinical.review_items SET status = 'reviewed' WHERE status = 'open'`);
    const a = await join(true);
    const p = await write(a, { body: HEAVY });
    await one.editPost(a.accountId, p, 'never mind');
    await one.deletePost(a.accountId, p);
    expect(await open('moderator')).toEqual([expect.objectContaining({ body: 'never mind', before: [HEAVY], changed: true, deleted: true })]);
    expect(await open('expert')).toEqual([expect.objectContaining({ before: [], changed: true })]);
  });

  describe('deleting', () => {
    it('held posts never keep the others waiting, however many there are', async () => {
      const a = await join();
      await owner.query(`WITH p AS (INSERT INTO operational.posts (account_id, room_id, body, deleted_at) SELECT $1, 'father', 'held', now() - interval '1 year' FROM generate_series(1, 501) RETURNING id)
        INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) SELECT id, $1, 'distress', '{x}', 't' FROM p`, [a.accountId]);
      const free = (await owner.query(`INSERT INTO operational.posts (account_id, room_id, body, deleted_at) VALUES ($1, 'father', 'free', now()) RETURNING id`, [a.accountId])).rows[0].id;
      await one.wipeDeletedPosts();
      expect((await row(free)).body).toBe(one.WIPED);
      expect((await owner.query(`SELECT count(*)::int n FROM operational.posts WHERE account_id = $1 AND body = 'held'`, [a.accountId])).rows[0].n).toBe(501);
      await owner.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [a.accountId]);
    });

    it('any time, his own only: gone for everyone at once, with its replies, and the words are wiped', async () => {
      const a = await join(), b = await join();
      const p = await write(a, { body: 'delete me' });
      await one.editPost(a.accountId, p, 'delete me too');
      await saved.setSaved(b.accountId, p, true);
      await older(p, 60 * 24 * 400);
      expect(await one.deletePost(b.accountId, p)).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.deletePost(a.accountId, p)).toEqual({ ok: true });
      expect(await one.deletePost(a.accountId, p)).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.onePost(a.accountId, p)).toBeNull();
      expect((await feed.feedFor(b.accountId, { limit: 200 })).some((x) => x.id === p)).toBe(false);
      expect(await saved.listSaved(b.accountId)).toEqual([]);
      const r = await row(p);
      expect(r.deleted_at).not.toBeNull();
      expect(r.body).toBe(one.WIPED);
      expect(await history(p)).toEqual([]);
      expect(await events('post.deleted', p)).toHaveLength(1);
    });

    it('while a report or a safety item is open the words are held for that review only, then wiped', async () => {
      const a = await join(true), b = await join(), mod = await join();
      const reported = await write(a, { body: 'a reported one' }), heavy = await write(a, { body: HEAVY });
      await reports.fileReport(b.accountId, { kind: 'post', ref: reported, roomId: 'father', reason: 'rude' });
      expect(await one.deletePost(a.accountId, reported)).toEqual({ ok: true });
      expect(await one.deletePost(a.accountId, heavy)).toEqual({ ok: true });
      for (const p of [reported, heavy]) expect(await one.onePost(b.accountId, p)).toBeNull(); // members never wait
      await one.wipeDeletedPosts();
      expect((await row(reported)).body).toBe('a reported one');
      expect((await row(heavy)).body).toBe(HEAVY);
      const rep = (await owner.query('SELECT id FROM operational.reports WHERE target_ref = $1', [reported])).rows[0].id;
      expect(await reports.decideReport({ accountId: mod.accountId, role: 'moderator' }, rep, 'removed', 'rude', { rule: 'shaming' })).toEqual({ ok: true });
      await owner.query(`UPDATE clinical.review_items SET status = 'reviewed' WHERE post_ref = $1`, [heavy]);
      await one.wipeDeletedPosts();
      for (const p of [reported, heavy]) expect((await row(p)).body).toBe(one.WIPED);
    });
  });

  describe('replies open, except', () => {
    it('when the author turns them off, and he can turn them on again; nobody else can', async () => {
      const a = await join(), b = await join();
      const p = await write(a);
      expect(await one.setRepliesClosed(b.accountId, p, true)).toEqual({ ok: false, reason: 'not_found' });
      expect(await one.setRepliesClosed(a.accountId, p, true)).toEqual({ ok: true, replies: 'closed' });
      expect(await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'x', parentId: p })).toEqual({ ok: false, reason: 'replies_closed' });
      expect((await see(b, p)).replies).toBe('closed');
      expect(await one.setRepliesClosed(a.accountId, p, false)).toEqual({ ok: true, replies: 'open' });
      await write(b, { parentId: p });
    });

    it('on a post with heavy words: closed, he cannot open them, and nobody else is told why', async () => {
      const a = await join(true), b = await join(), quiet = await join();
      const p = await write(a, { body: HEAVY }), offByChoice = await write(quiet);
      await one.setRepliesClosed(quiet.accountId, offByChoice, true);
      expect(await posts.createPost({ accountId: b.accountId, roomId: 'father', body: 'x', parentId: p })).toEqual({ ok: false, reason: 'replies_closed' });
      expect(await one.setRepliesClosed(a.accountId, p, false)).toEqual({ ok: false, reason: 'stays_closed' });
      expect((await see(a, p)).own!.canReopen).toBe(false);
      const [x, y] = [await see(b, p), await see(b, offByChoice)];
      expect(Object.keys(x)).toEqual(Object.keys(y));
      expect([x.replies, x.own]).toEqual([y.replies, y.own]); // a reader cannot tell the two apart
      expect(await reactions.setReaction(b.accountId, p, 'solidarity', true)).toEqual({ ok: true }); // backing him still works
      const e = await write(a, { body: 'plain' });
      await one.editPost(a.accountId, e, HEAVY);
      expect((await see(b, e)).replies).toBe('closed');
    });

    it('in the sensitive room; an open rally still takes words', async () => {
      const a = await join(), b = await join();
      const sensitive = (await owner.query(`SELECT id FROM operational.rooms WHERE tier = 'sensitive' LIMIT 1`)).rows[0].id;
      const p = await write(a, { roomId: sensitive });
      await write(b, { roomId: sensitive }); // now he is in the room
      expect((await see(b, p)).replies).toBe('closed');
      expect(await posts.createPost({ accountId: b.accountId, roomId: sensitive, body: 'x', parentId: p })).toEqual({ ok: false, reason: 'replies_closed' });
      const q = await write(a);
      await one.setRepliesClosed(a.accountId, q, true);
      await owner.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [q]);
      await write(b, { parentId: q });
    });
  });

  it('his data copy holds his edits; deleting his account removes them (s23, s24)', async () => {
    const a = await join();
    const p = await write(a, { body: 'before' });
    await one.editPost(a.accountId, p, 'after');
    const data = await rights.exportData(a.accountId);
    expect(data.postEdits).toEqual([expect.objectContaining({ postId: p, before: 'before' })]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.accountId]);
    expect(await history(p)).toEqual([]);
  });
});
