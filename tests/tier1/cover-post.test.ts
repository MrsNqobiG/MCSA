import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L977 (the operator, 27 Dec: "Yes, cover it"): a post the review queue has can be covered, with no blame and with the care going on. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 cover a post SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('cover a post the review queue has', () => {
  type M = { accountId: string; role: string };
  let cover: typeof import('../../src/lib/server/cover'), reports: typeof import('../../src/lib/server/reports'), feed: typeof import('../../src/lib/server/feed'), one: typeof import('../../src/lib/server/one-post'), dbs: typeof import('../../src/lib/server/db');
  let db: pg.Client, him: string, handle: string, mate: string, mod: M, mod2: M, postId: string, word: string;
  const account = async (role: string) => { const h = 'cv_' + randomBytes(5).toString('hex'); return { h, id: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, [h, role])).rows[0].id as string }; };
  const post = async (who = him, extra: { parent?: string; room?: string } = {}) => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, parent_id) VALUES ($1, $2, $3, $4) RETURNING id`, [who, extra.room ?? 'father', word, extra.parent ?? null])).rows[0].id as string;
  const flag = (id: string, status = 'open') => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, legal_open, lexicon_version, status) VALUES ($1, $2, 'distress', '{synthetic}', true, 'cv-synthetic', $3)`, [id, him, status]);
  const report = async (id: string, by = mate) => { await reports.fileReport(by, { kind: 'post', ref: id, roomId: 'father', reason: 'synthetic' }); return (await db.query(`SELECT id FROM operational.reports WHERE target_ref = $1 AND status = 'open' AND reporter_account_id = $2`, [id, by])).rows[0].id as string; };
  const care = async (id: string) => (await db.query(`SELECT status, categories, legal_open FROM clinical.review_items WHERE post_ref = $1 ORDER BY created_at, id`, [id])).rows;
  const isCovered = async (id: string) => (await db.query('SELECT covered_at IS NOT NULL AS c FROM operational.posts WHERE id = $1', [id])).rows[0].c as boolean;
  const agrees = (yes: boolean) => db.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) SELECT $1, 'crisis_features', $2, version FROM (SELECT 'cv-synthetic' AS version) w`, [him, yes]);
  const covered = async (id: string) => { await flag(id); expect(await cover.coverFromReport(mod, await report(id))).toEqual({ ok: true }); };
  beforeAll(async () => {
    [cover, reports, feed, one, dbs] = await Promise.all([import('../../src/lib/server/cover'), import('../../src/lib/server/reports'), import('../../src/lib/server/feed'), import('../../src/lib/server/one-post'), import('../../src/lib/server/db')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    await db.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ('cv-synthetic', 'crisis_features', 'synthetic') ON CONFLICT (version) DO NOTHING`);
    mate = (await account('member')).id; mod = { accountId: (await account('moderator')).id, role: 'moderator' }; mod2 = { accountId: (await account('moderator')).id, role: 'moderator' };
    return async () => { await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'cv-synthetic'`); await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'cv\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'cv\\_%'`); await db.end(); };
  });
  beforeEach(async () => { word = 'synthetic' + randomBytes(6).toString('hex'); const a = await account('member'); him = a.id; handle = a.h; await agrees(true); postId = await post(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('other men see it nowhere; he still does, marked as covered', async () => {
    const [saved, react, stick, rally, posts, progress] = await Promise.all([import('../../src/lib/server/saved'), import('../../src/lib/server/reactions'), import('../../src/lib/server/stickers'), import('../../src/lib/server/rally'), import('../../src/lib/server/posts'), import('../../src/lib/server/progress')]);
    const fire = await import('../../src/lib/server/fireside-community');
    await saved.setSaved(mate, postId, true); await db.query(`INSERT INTO operational.room_pins (room_id, post_id, pinned_by) VALUES ('father', $1, $2)`, [postId, mod.accountId]);
    const seen = async (me: string) => ({
      feed: (await feed.feedFor(me, { limit: 200 })).some((p) => p.id === postId), room: (await feed.roomPosts(me, 'father', 200)).some((p) => p.id === postId), search: (await feed.searchPosts(me, word)).some((p) => p.id === postId),
      saved: (await saved.listSaved(me)).some((p) => p.id === postId), link: (await one.onePost(me, postId)) !== null
    });
    const elsewhere = async () => [(await progress.publicFace(him))!.posts.some((p) => p.id === postId), (await fire.rulesAndPins('father')).pins.some((p) => p.postId === postId)];
    expect(await seen(mate)).toEqual({ feed: true, room: true, search: true, saved: true, link: true }); expect(await elsewhere()).toEqual([true, true]);
    await covered(postId);
    expect(await seen(mate)).toEqual({ feed: false, room: false, search: false, saved: false, link: false }); expect(await elsewhere()).toEqual([false, false]);
    expect((await react.setReaction(mate, postId, 'respect', true)).ok).toBe(false); expect((await rally.requestRally(mate, postId, true) as { ok: boolean }).ok).toBe(false);
    expect((await posts.createPost({ accountId: mate, roomId: 'father', body: 'synthetic reply', parentId: postId })).ok).toBe(false); void stick;
    expect(await seen(him)).toMatchObject({ feed: true, room: true, search: true, link: true });
    expect((await one.onePost(him, postId))!.covered).toBe(true); expect((await feed.feedFor(him, { limit: 200 })).find((p) => p.id === postId)!.covered).toBe(true);
  });
  it('a covered reply, and a covered word on an open rally, are his alone; the replies under a covered post go with it', async () => {
    const rally = await import('../../src/lib/server/rally');
    const top = await post(mate), his = await post(him, { parent: top }); await covered(his);
    expect((await one.onePost(mate, top))!.items.map((x) => x.id)).toEqual([]); expect((await one.onePost(him, top))!.items).toMatchObject([{ id: his, covered: true }]);
    await db.query('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [top]);
    expect((await rally.rallyView(mate, top))!.words).toEqual([]); expect((await rally.rallyView(him, top))!.words.map((w) => w.id)).toEqual([his]);
    expect((await rally.wordsInReview()).some((w: { id: string }) => w.id === his)).toBe(false);
    const under = await post(mate, { parent: postId }); await covered(postId); const third = (await account('member')).id; expect(await one.onePost(third, under)).toBe(null);
  });
  it('no blame: no notice, no line to him or to the man who reported it, not in the decisions list, no words in the log', async () => {
    await flag(postId); const r = await report(postId); expect(await cover.coverFromReport(mod, r)).toEqual({ ok: true }); await new Promise((x) => setTimeout(x, 50));
    expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE account_id = $1', [him])).rowCount).toBe(0); expect((await db.query('SELECT 1 FROM operational.notifications WHERE account_id = ANY($1) AND created_at > now() - interval \'5 seconds\' AND account_id = $2', [[him, mate], him])).rowCount).toBe(0);
    expect((await db.query('SELECT status, decided_by, decision_note FROM operational.reports WHERE id = $1', [r])).rows).toEqual([{ status: 'care', decided_by: mod.accountId, decision_note: 'With the care queue.' }]);
    expect((await reports.decidedReports(mod, { limit: 200 })).items.some((d) => d.id === r)).toBe(false); expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [postId])).rows[0].hidden).toBe(false);
    const log = (await db.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'postId' = $1 AND event_type LIKE 'post.%covered'`, [postId])).rows; expect(log).toEqual([{ event_type: 'post.covered', meta: { postId, reportId: r } }]);
  });
  it('the care goes on: an open item stays as it is; one already read comes back, once; not when he took back his yes', async () => {
    await covered(postId); expect(await care(postId)).toEqual([{ status: 'open', categories: ['synthetic'], legal_open: true }]);
    const p = await post(); await flag(p, 'reviewed'); await cover.coverFromReport(mod, await report(p)); await cover.coverFromReport(mod, await report(p, (await account('member')).id)); expect((await care(p)).map((x) => [x.status, x.legal_open])).toEqual([['reviewed', true], ['open', true]]);
    await agrees(false); const q = await post(); await flag(q, 'reviewed'); expect(await cover.coverFromReport(mod, await report(q))).toEqual({ ok: true }); expect((await care(q)).map((x) => x.status)).toEqual(['reviewed']); expect((await cover.coveredPosts()).some((x) => x.id === q)).toBe(true);
  });
  it('only a post the review queue has or had: not another post, not one the word list has not read, not when that queue cannot be read, not a member', async () => {
    const r = await report(postId); expect(await cover.coverFromReport(mod, r)).toEqual({ ok: false, reason: 'not_with_care' }); await db.query('UPDATE operational.posts SET presort_due = true WHERE id = $1', [postId]);
    expect(await cover.coverFromReport(mod, r)).toEqual({ ok: false, reason: 'not_read_yet' }); await db.query('UPDATE operational.posts SET presort_due = false WHERE id = $1', [postId]); await flag(postId);
    expect(await cover.coverFromReport({ accountId: mate, role: 'member' }, r)).toEqual({ ok: false, reason: 'forbidden' }); expect(await cover.coverFromReport({ accountId: mate, role: 'expert' }, r)).toEqual({ ok: false, reason: 'forbidden' }); expect(await cover.uncover({ accountId: mate, role: 'expert' }, postId)).toEqual({ ok: false, reason: 'forbidden' });
    vi.spyOn(dbs.getPool('clinical'), 'query').mockRejectedValue(new Error('synthetic: away') as never); expect(await cover.coverFromReport(mod, r)).toEqual({ ok: false, reason: 'cannot_check' });
    expect(await isCovered(postId)).toBe(false); expect((await db.query('SELECT status FROM operational.reports WHERE id = $1', [r])).rows[0].status).toBe('open');
  });
  it('two moderators at once: one covers it, the other is told it is done; the same for uncovering', async () => {
    await flag(postId); const r = await report(postId); const both = await Promise.all([cover.coverFromReport(mod, r), cover.coverFromReport(mod2, r)]);
    expect(both.map((x) => x.ok).sort()).toEqual([false, true]); expect(both.find((x) => !x.ok)).toEqual({ ok: false, reason: 'not_found' }); expect(await care(postId)).toHaveLength(1);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'post.covered' AND meta->>'postId' = $1`, [postId])).rowCount).toBe(1);
    expect((await Promise.all([cover.uncover(mod, postId), cover.uncover(mod2, postId)])).map((x) => x.ok).sort()).toEqual([false, true]);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'post.uncovered' AND meta->>'postId' = $1`, [postId])).rowCount).toBe(1); expect(await one.onePost(mate, postId)).not.toBe(null); expect((await care(postId))[0].status).toBe('open');
  });
  it('one covers it while another pauses him for it: he gets no pause', async () => {
    await flag(postId); const r = await report(postId), s = await report(postId, (await account('member')).id);
    const [a, b] = await Promise.all([cover.coverFromReport(mod, r), reports.decideReport(mod2, s, 'removed', 'synthetic', { rule: 'hate', timeoutHours: 24 })]);
    expect(a).toEqual({ ok: true }); expect(b).toEqual({ ok: false, reason: 'review_queue' }); expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE account_id = $1', [him])).rowCount).toBe(0);
  });
  it('he may change it: it stays covered; he may delete it: it is gone from the covered list; nobody uncovers his own', async () => {
    await covered(postId); expect(await one.editPost(him, postId, word + ' changed')).toEqual({ ok: true, changed: true }); expect(await isCovered(postId)).toBe(true); expect(await one.onePost(mate, postId)).toBe(null);
    expect((await cover.coveredPosts()).find((x) => x.id === postId)).toMatchObject({ handle, body: word + ' changed' }); expect(await cover.uncover({ accountId: him, role: 'moderator' }, postId)).toEqual({ ok: false, reason: 'not_found' });
    expect(await one.deletePost(him, postId)).toEqual({ ok: true }); expect((await cover.coveredPosts()).some((x) => x.id === postId)).toBe(false);
  });
  it('the pages: /moderate offers a cover in place of Remove, /review marks it and can uncover it; an expert there cannot', async () => {
    const m = await import('../../src/routes/moderate/+page.server'), v = await import('../../src/routes/review/+page.server') as any; await flag(postId); const r = await report(postId);
    const locals = (id: string, role: string) => ({ session: { accountId: id, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } });
    const go = (page: any, action: string, who: ReturnType<typeof locals>, f: Record<string, string>) => page.actions[action]({ locals: who, url: new URL('https://localhost/x'), request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) });
    const look = async (who: ReturnType<typeof locals>) => (v.load as any)({ locals: who, url: new URL('https://localhost/review?why=synthetic'), setHeaders() {} });
    expect(((await (m.load as any)({ locals: locals(mod.accountId, 'moderator'), url: new URL('https://localhost/moderate?why=synthetic'), setHeaders() {} })).withCare as string[])).toContain(r);
    expect(await go(m, 'cover', locals(mod.accountId, 'moderator'), { id: r })).toEqual({ decided: 'covered' });
    const got = await look(locals(mod.accountId, 'moderator')); expect(got.items.find((i: any) => i.post?.covered && i.post.handle === handle)).toBeTruthy(); expect(got.covered.some((c: any) => c.id === postId)).toBe(true);
    expect((await look(locals(mate, 'expert'))).covered).toEqual([]);
    await expect(go(v, 'uncover', locals(mate, 'expert'), { id: postId })).rejects.toMatchObject({ status: 403 }); expect(await go(v, 'uncover', locals(mod.accountId, 'moderator'), { id: postId })).toEqual({ uncovered: true }); expect(await isCovered(postId)).toBe(false);
  });
  it('AS IT IS TODAY, not decided here: a post removed with a rule before the word list read it stays removed when it reaches the review queue, and he keeps the notice', async () => {
    const posts = await import('../../src/lib/server/posts'), p = await post(); expect(await reports.decideReport(mod, await report(p), 'removed', 'synthetic', { rule: 'hate' })).toEqual({ ok: true });
    await flag(p); void posts; expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [p])).rows[0].hidden).toBe(true); expect((await db.query('SELECT kind FROM operational.staff_notices WHERE target_ref = $1 AND undone_at IS NULL', [p])).rows).toEqual([{ kind: 'removal' }]);
  });
});
