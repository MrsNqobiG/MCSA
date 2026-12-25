import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F169 (MD-08, MD-15) — one report with its thread, and nothing more than its thread. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 report-detail SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('one report', () => {
  let d: typeof import('../../src/lib/server/report-detail'), rep: typeof import('../../src/lib/server/reports'), owner: pg.Client, mod: { accountId: string; role: string };
  const account = async (role = 'member') => { const handle = 'rd_' + randomBytes(4).toString('hex');
    return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const post = async (who: { id: string }, body: string, o: { parent?: string; min?: number; hidden?: boolean; deleted?: boolean; visibility?: string } = {}) => (await owner.query(
    `INSERT INTO operational.posts (account_id, room_id, parent_id, body, hidden, deleted_at, visibility, created_at) VALUES ($1, 'father', $2, $3, $4, CASE WHEN $5 THEN now() END, COALESCE($6, 'public'), now() - interval '1 day' + $7 * interval '1 minute') RETURNING id`,
    [who.id, o.parent ?? null, body, !!o.hidden, !!o.deleted, o.visibility ?? null, o.min ?? 0])).rows[0].id as string;
  const report = async (by: { id: string }, ref: string, kind: 'post' | 'member' | 'dm' = 'post', reason = 'synthetic reason') => { expect((await rep.fileReport(by.id, { kind, ref, reason })).ok).toBe(true);
    return (await owner.query(`SELECT id FROM operational.reports WHERE reporter_account_id = $1 AND target_ref = $2`, [by.id, ref])).rows[0].id as string; };
  beforeAll(async () => {
    [d, rep] = await Promise.all([import('../../src/lib/server/report-detail'), import('../../src/lib/server/reports')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    mod = { accountId: (await account('moderator')).id, role: 'moderator' };
    return async () => { await owner.end(); };
  });

  it('shows the post it answers, the replies around it, earlier versions and earlier decisions; never his other posts, a removed reply, or who reported', async () => {
    const [a, b, c, reporter] = await Promise.all([account(), account(), account(), account()]);
    const top = await post(a, 'the first post'), one = await post(b, 'a kind reply', { parent: top, min: 1 }), bad = await post(c, 'the reported reply', { parent: top, min: 2 });
    await post(b, 'a removed reply', { parent: top, min: 3, hidden: true }); await post(b, 'a deleted reply', { parent: top, min: 3, deleted: true }); await post(c, 'something else he wrote'); expect(one).toBeTruthy();
    await owner.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, 'what it said first')`, [bad, c.id]);
    const first = await report(reporter, bad); expect(await rep.decideReport(mod, first, 'kept', 'fine the first time')).toEqual({ ok: true });
    const id = await report(await account(), bad), again = await account(), got = (await d.reportDetail(mod, id))!;
    expect(got.report).toMatchObject({ kind: 'post', reason: 'synthetic reason', others: 0, gone: false, post: { handle: c.handle, body: 'the reported reply', before: [{ body: 'what it said first' }] },
      answers: { handle: a.handle, body: 'the first post' }, replies: [{ handle: b.handle, body: 'a kind reply', reported: false }, { handle: c.handle, reported: true }], more: false, earlier: [{ decision: 'kept', note: 'fine the first time' }] });
    const text = JSON.stringify(got.report); for (const no of ['removed reply', 'deleted reply', 'something else he wrote', reporter.handle, reporter.id, a.id, c.id]) expect(text, no).not.toContain(no);
    expect(got.subjects.sort()).toEqual([a.id, b.id, c.id].sort()); // every man whose words are on the page sees the read
    await report(again, bad); expect((await d.reportDetail(mod, id))!.report.others).toBe(1);
  });

  it('a post shared only with men he trusts is not shown because someone answered it', async () => {
    const [a, b, r] = await Promise.all([account(), account(), account()]), top = await post(a, 'for trusted men only', { visibility: 'trusted' }), bad = await post(b, 'reported', { parent: top });
    const got = (await d.reportDetail(mod, await report(r, bad)))!; expect(got.report.answers).toBe('trusted'); expect(JSON.stringify(got.report)).not.toContain('for trusted men only'); expect(got.subjects).toEqual([b.id]);
  });

  it('a long thread keeps the reported one and what stands nearest to it', async () => {
    const [a, b, r] = await Promise.all([account(), account(), account()]), top = await post(a, 'long'); let bad = '';
    for (let i = 0; i < 45; i++) { const id = await post(b, `reply ${i}`, { parent: top, min: i }); if (i === 40) bad = id; }
    const { report: x } = (await d.reportDetail(mod, await report(r, bad)))!; expect(x.replies).toHaveLength(d.THREAD_MOST); expect(x.more).toBe(true); expect(x.replies.filter((t) => t.reported)).toHaveLength(1);
    expect(x.replies.at(-1)!.body).toBe('reply 44'); expect(x.replies.map((t) => t.at)).toEqual(x.replies.map((t) => t.at).sort());
  });

  it('a deleted post says so; a private message shows no words; a decided or unknown one is nothing; a member gets nothing', async () => {
    const [a, r] = await Promise.all([account(), account()]), p = await post(a, 'gone soon'), id = await report(r, p); await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [p]);
    const x = (await d.reportDetail(mod, id))!; expect(x.report).toMatchObject({ gone: true, post: null }); expect(JSON.stringify(x.report)).not.toContain('gone soon');
    expect((await d.reportDetail(mod, await report(r, a.handle, 'dm')))!.report).toMatchObject({ kind: 'dm', post: null, gone: false, replies: [] });
    await expect(d.reportDetail({ accountId: r.id, role: 'member' }, id)).rejects.toThrow('forbidden');
    await rep.decideReport(mod, id, 'kept', 'closed'); for (const no of [id, 'nonsense', a.id]) expect(await d.reportDetail(mod, no)).toBeNull();
  });
});
