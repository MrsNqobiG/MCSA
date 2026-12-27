import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L978: every road that lands on the man who wrote a post asks first if the review queue has it: a warning, a held post, a burst, a ban. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 roads leave distress SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('L978: no road lands on a man for a post the review queue has', () => {
  const lib = (f: string) => import(/* @vite-ignore */ `../../src/lib/server/${f}.ts`);
  let reports: any, holds: any, burst: any, bans: any, cover: any, detail: any, again: any, access: any, dbs: any, db: pg.Client, man: string, mate: string, mod: string, mod2: string, admin: string;
  const M = () => ({ accountId: mod, role: 'moderator' }), A = () => ({ accountId: admin, role: 'admin' });
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['rl_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const post = async (who = man, body = 'synthetic', room = 'father') => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, $3) RETURNING id`, [who, room, body])).rows[0].id as string;
  const flag = (id: string, status = 'open', who = man) => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, status) VALUES ($1, $2, 'distress', '{synthetic}', 'rl-synthetic', $3)`, [id, who, status]);
  const report = async (id: string) => { await reports.fileReport(mate, { kind: 'post', ref: id, roomId: 'father', reason: 'synthetic' }); return (await db.query(`SELECT id FROM operational.reports WHERE target_ref = $1 AND status = 'open'`, [id])).rows[0].id as string; };
  const hold = async (id: string) => { await db.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [id]); return (await db.query(`INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, 'link') RETURNING id`, [id])).rows[0].id as string; };
  const state = async (h: string) => (await db.query('SELECT state FROM operational.post_holds WHERE id = $1', [h])).rows[0].state as string;
  const told = async (id: string) => (await db.query('SELECT 1 FROM operational.staff_notices WHERE target_ref = $1', [id])).rowCount;
  const away = () => { const real = dbs.getPool('clinical'); vi.spyOn(real, 'query').mockRejectedValue(new Error('synthetic: away') as never); };
  const HATE = { rule: 'hate' };
  beforeAll(async () => {
    [reports, holds, burst, bans, cover, detail, again, access, dbs] = await Promise.all(['reports', 'post-holds', 'spam-burst', 'bans', 'cover', 'report-detail', 'look-again', 'one-post', 'db'].map(lib));
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    [man, mate, mod, mod2, admin] = [await account('member'), await account('member'), await account('moderator'), await account('moderator'), await account('admin')];
    return async () => {
      const MINE = `(SELECT id FROM operational.accounts WHERE handle LIKE 'rl\\_%')`;
      await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'rl-synthetic'`); await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN ${MINE}`);
      await db.query(`DELETE FROM operational.bans WHERE account_id IN ${MINE}`); await db.query(`DELETE FROM operational.posts WHERE account_id IN ${MINE}`); await db.query(`DELETE FROM operational.spam_bursts WHERE held_by IN ${MINE}`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rl\\_%'`); await db.end();
    };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('a warning: refused, and the one report page offers a cover in place of a warning or a ban', async () => {
    const p = await post(), r = await report(p); expect((await detail.reportDetail(M(), r)).report).toMatchObject({ care: false, canBan: 'yes', canWarn: { what: 'post' } });
    await flag(p); expect(await reports.decideReport(M(), r, 'kept', 'synthetic', { ...HATE, warn: true })).toEqual({ ok: false, reason: 'review_queue' }); expect(await told(p)).toBe(0);
    expect((await detail.reportDetail(M(), r)).report).toMatchObject({ care: true, canBan: null, canWarn: null });
    away(); expect((await detail.reportDetail(M(), r)).report).toMatchObject({ care: null, canBan: null, canWarn: null });
  });
  it('a held post: not removed with a rule, open or read before; not when that queue cannot be read; he may still be let through', async () => {
    for (const status of ['open', 'reviewed']) {
      const p = await post(), h = await hold(p); await flag(p, status);
      expect((await holds.heldPosts(M())).items.find((i: any) => i.id === h)).toMatchObject({ care: true });
      expect(await holds.decideHeld(M(), h, 'removed', '', HATE), status).toEqual({ ok: false, reason: 'review_queue' }); expect(await state(h)).toBe('waiting'); expect(await told(p)).toBe(0);
      expect(await holds.decideHeld(M(), h, 'approved', '')).toEqual({ ok: true });
    }
    const p = await post(), h = await hold(p); away(); expect(await holds.decideHeld(M(), h, 'removed', '', HATE)).toEqual({ ok: false, reason: 'cannot_check' }); expect(await state(h)).toBe('waiting');
    vi.restoreAllMocks(); expect((await holds.heldPosts(M())).items.find((i: any) => i.id === h)).toMatchObject({ care: false }); expect(await holds.decideHeld(M(), h, 'removed', '', HATE)).toEqual({ ok: true }); expect(await told(p)).toBe(1);
  });
  it('a held post is covered instead: out of the queue, his to see, nobody else, no notice, and the care item is back', async () => {
    const p = await post(), h = await hold(p); expect(await cover.coverFromHeld(M(), h)).toEqual({ ok: false, reason: 'not_with_care' }); expect(await state(h)).toBe('waiting');
    const lines = async () => (await db.query('SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1', [man])).rows[0].n, before = await lines();
    await flag(p, 'open'); expect(await cover.coverFromHeld({ accountId: man, role: 'member' }, h)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await cover.coverFromHeld(M(), h)).toEqual({ ok: true }); expect(await state(h)).toBe('approved'); expect(await told(p)).toBe(0);
    expect(await access.onePost(mate, p)).toBeNull(); expect(await access.onePost(man, p)).toMatchObject({ covered: true, body: 'synthetic' });
    await new Promise((r) => setTimeout(r, 50)); expect(await lines()).toBe(before);
    expect((await db.query(`SELECT count(*)::int AS n FROM clinical.review_items WHERE post_ref = $1 AND status = 'open'`, [p])).rows[0].n).toBe(1);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'post.covered' AND meta->>'postId' = $1`, [p])).rowCount).toBe(1); expect(await cover.coverFromHeld(M(), h)).toEqual({ ok: false, reason: 'not_found' });
  });
  it('his own held post, or one a colleague is reading, is not his to cover; nor is such a report', async () => {
    const own = await post(mod), h = await hold(own); await flag(own, 'open', mod); expect(await cover.coverFromHeld(M(), h)).toEqual({ ok: false, reason: 'own' });
    const p = await post(), k = await hold(p); await flag(p); const { take } = await lib('moderation-holds'); await take({ accountId: mod2, role: 'moderator' }, 'post', k); expect(await cover.coverFromHeld(M(), k)).toEqual({ ok: false, reason: 'taken' });
    const mine = await report(own); expect(await cover.coverFromReport(M(), mine)).toEqual({ ok: false, reason: 'own' }); const r = await report(p); await take({ accountId: mod2, role: 'moderator' }, 'report', r); expect(await cover.coverFromReport(M(), r)).toEqual({ ok: false, reason: 'taken' });
    expect((await db.query('SELECT status FROM operational.reports WHERE id = ANY($1)', [[mine, r]])).rows).toEqual([{ status: 'open' }, { status: 'open' }]);
  });
  it('a burst: "Hold all" leaves his post up and says how many; nothing is held when that queue cannot be read', async () => {
    const w = [...randomBytes(9)].map((x) => String.fromCharCode(97 + (x % 26))).join(''), body = (n: number) => `Join the ${w} club ${w} today and double your ${w} money in ${n} days, ask me how to start`, ids: string[] = [];
    for (let i = 0; i < 6; i++) ids.push(await post(i % 2 ? man : mate, body(i), 'father')); await flag(ids[1]);
    const up = async () => (await db.query('SELECT id FROM operational.posts WHERE id = ANY($1) AND NOT hidden', [ids])).rows.map((r) => r.id as string);
    expect((await burst.findBursts(M())).find((g: any) => g.posts.some((x: any) => x.id === ids[0]))).toMatchObject({ care: 1 });
    away(); expect(await burst.holdBurst(M(), ids[0])).toEqual({ ok: false, reason: 'cannot_check' }); expect((await up()).length).toBe(6); vi.restoreAllMocks();
    expect(await burst.holdBurst(M(), ids[0])).toMatchObject({ ok: true, held: 5, care: 1 }); expect(await up()).toEqual([ids[1]]);
    // one of the held ones is flagged after: removing them all leaves it waiting, with no notice
    await flag(ids[3]); const b = (await burst.heldBursts(M())).find((x: any) => x.posts.some((q: any) => q.id === ids[0])); expect(b.posts.filter((q: any) => q.care).map((q: any) => q.id)).toEqual([ids[3]]);
    expect(await burst.removeBurst(M(), b.posts.map((q: any) => ({ holdId: q.holdId, seen: q.seen })), HATE)).toMatchObject({ ok: true, removed: 4, care: 1 }); expect(await told(ids[3])).toBe(0); expect(await told(ids[1])).toBe(0);
  });
  it('a burst that is only such posts holds nothing', async () => {
    const w = [...randomBytes(9)].map((x) => String.fromCharCode(97 + (x % 26))).join(''), ids: string[] = []; for (let i = 0; i < 5; i++) { ids.push(await post(man, `Every ${w} night the ${w} voice says the same ${w} thing to me again and again`)); await flag(ids[i]); }
    expect(await burst.holdBurst(M(), ids[0])).toEqual({ ok: false, reason: 'review_queue' }); expect((await db.query('SELECT 1 FROM operational.posts WHERE id = ANY($1) AND hidden', [ids])).rowCount).toBe(0);
  });
  it('a ban: not asked for from such a report, and not agreed when it was flagged after the ask; the admin can still say no', async () => {
    const p = await post(), r = await report(p); await flag(p); const ask = (rep: string) => bans.askBan(M(), man, { rule: 'hate', note: 'synthetic' }, rep);
    expect(await ask(r)).toEqual({ ok: false, reason: 'review_queue' }); expect((await db.query('SELECT 1 FROM operational.bans WHERE account_id = $1', [man])).rowCount).toBe(0);
    const q = await post(), s = await report(q); away(); expect(await ask(s)).toEqual({ ok: false, reason: 'cannot_check' }); vi.restoreAllMocks(); expect(await ask(s)).toEqual({ ok: true });
    const ban = (await db.query('SELECT id FROM operational.bans WHERE account_id = $1', [man])).rows[0].id; await flag(q, 'reviewed');
    expect(await bans.decideBan(A(), ban, true, '')).toEqual({ ok: false, reason: 'review_queue' }); expect(await bans.bannedNow(man)).toBe(false); expect(await bans.decideBan(A(), ban, false, 'synthetic')).toEqual({ ok: true });
  });
  it('a covered post is no decision about him: not "decided before", not for a colleague to judge again, and its room is not listed', async () => {
    const p = await post(), r = await report(p); await flag(p); expect(await cover.coverFromReport(M(), r)).toEqual({ ok: true });
    const next = await report(p); expect((await detail.reportDetail(M(), next)).report.earlier).toEqual([]);
    expect((await again.nextAgain({ accountId: mod2, role: 'moderator' })).one?.id).not.toBe(r);
  });
});
