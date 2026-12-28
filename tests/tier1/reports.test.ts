import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M6 — the report control and the ENFORCEMENT queue, written first. Two queues, one rule:
 * enforcement never touches a distress disclosure. Proven here against the real database by
 * construction (reports live in operational; filing one writes nothing clinical) and by role.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 reports SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('report control + enforcement queue (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let feed: typeof import('../../src/lib/server/feed');
  let reports: typeof import('../../src/lib/server/reports');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool, owner: pg.Client;

  const join = async (role: 'member' | 'expert' = 'member') => {
    const handle = 'R_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    feed = await import('../../src/lib/server/feed');
    reports = await import('../../src/lib/server/reports');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    await posts.ensureRooms();
    return async () => { await Promise.all([op.end(), cl.end(), au.end(), owner.end()]); };
  });

  it('filing a report writes ONE operational row and NOTHING clinical; the audit entry carries ids only', async () => {
    const author = await join(), reporter = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'a plain synthetic post to be reported' });
    if (!p.ok) throw new Error('post failed');
    const clinicalBefore = (await cl.query('SELECT count(*)::int n FROM clinical.review_items')).rows[0].n;
    const res = await reports.fileReport(reporter.accountId, { kind: 'post', ref: p.postId, roomId: 'father', reason: 'this reads like a scam' });
    expect(res).toEqual({ ok: true });
    const { rows } = await op.query('SELECT * FROM operational.reports WHERE target_ref = $1', [p.postId]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'open', target_kind: 'post', is_demo_target: false, reporter_account_id: reporter.accountId });
    expect((await cl.query('SELECT count(*)::int n FROM clinical.review_items')).rows[0].n).toBe(clinicalBefore);
    const audit = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'report.filed' AND meta->>'reportId' = $1`, [rows[0].id])).rows;
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit[0].meta)).not.toContain('scam'); // never the reason
  });

  it('F30: the same man reporting the same thing again adds no second row, keeps his new words, and is thanked; after it is decided he can report again', async () => {
    const author = await join(), reporter = await join(), other = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'a synthetic post reported twice' });
    if (!p.ok) throw new Error('post failed');
    const file = (by: string, reason: string | null) => reports.fileReport(by, { kind: 'post', ref: p.postId, roomId: 'father', reason });
    // two at the same moment (a lost answer, then the kept one goes): one row
    const both = await Promise.all([file(reporter.accountId, 'first words'), file(reporter.accountId, 'first words')]);
    expect(both).toContainEqual({ ok: true });
    expect(both).toContainEqual({ ok: true, already: true });
    expect(await file(reporter.accountId, 'something new')).toEqual({ ok: true, already: true });
    expect(await file(reporter.accountId, null)).toEqual({ ok: true, already: true });
    const mine = async () => (await op.query('SELECT id, reason FROM operational.reports WHERE target_ref = $1 AND reporter_account_id = $2 ORDER BY created_at', [p.postId, reporter.accountId])).rows;
    expect((await mine()).map((r) => r.reason)).toEqual(['first words / something new']);
    // never past the 300 characters the moderators' page is made for: longer words are a report of their own, once
    expect(await file(reporter.accountId, 'x'.repeat(290))).toEqual({ ok: true });
    expect(await file(reporter.accountId, 'x'.repeat(290))).toEqual({ ok: true, already: true });
    expect((await mine()).map((r) => r.reason)).toEqual(['first words / something new', 'x'.repeat(290)]);
    expect((await au.query(`SELECT 1 FROM audit.log WHERE event_type = 'report.filed' AND meta->>'reportId' = $1`, [(await mine())[0].id])).rowCount).toBe(1);
    // another man's report is his own
    expect(await file(other.accountId, 'me too')).toEqual({ ok: true });
    await owner.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'synthetic' WHERE target_ref = $1`, [p.postId, other.accountId]);
    expect(await file(reporter.accountId, 'again')).toEqual({ ok: true });
    expect(await mine()).toHaveLength(3);
  });

  it('a member cannot decide; a moderator can; "removed" hides the post from the feed and the room', async () => {
    const author = await join(), reporter = await join(), viewer = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'synthetic post that will be removed' });
    if (!p.ok) throw new Error('post failed');
    await reports.fileReport(reporter.accountId, { kind: 'post', ref: p.postId, roomId: 'father' });
    const open = await reports.openReports();
    const item = open.find((r) => r.ref === p.postId)!;
    expect(item).toBeTruthy();
    expect(item.target?.body).toBe('synthetic post that will be removed');
    expect(JSON.stringify(item)).not.toContain(reporter.accountId); // reporter ids are never returned

    expect(await reports.decideReport({ accountId: reporter.accountId, role: 'member' }, item.id, 'removed', 'no')).toEqual({ ok: false, reason: 'forbidden' });
    // the seeded demo moderator is the only moderator account; use it as the decider
    const mod = (await op.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(mod).toBeTruthy();
    expect(await reports.decideReport({ accountId: mod.id, role: 'moderator' }, item.id, 'removed', '', { rule: 'selling' })).toEqual({ ok: false, reason: 'bad_request' }); // a decision needs a note
    expect(await reports.decideReport({ accountId: mod.id, role: 'moderator' }, item.id, 'removed', 'spam, removed', { rule: 'selling' })).toEqual({ ok: true });

    expect((await feed.feedFor(viewer.accountId, { limit: 200 })).find((x) => x.id === p.postId)).toBeUndefined();
    expect((await feed.roomPosts(viewer.accountId, 'father')).find((x) => x.id === p.postId)).toBeUndefined();
    expect((await op.query('SELECT hidden FROM operational.posts WHERE id = $1', [p.postId])).rows[0].hidden).toBe(true);
    expect((await reports.openReports()).find((r) => r.id === item.id)).toBeUndefined();
  });

  it('L1144 (MD-08): a reported reply comes with what it answered and what was decided before; never from a crew or private room, nor a post that is gone', async () => {
    const author = await join(), him = await join(), a = await join(), b = await join();
    const top = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'synthetic words he answered' }); if (!top.ok) throw new Error('post failed');
    const re = await posts.createPost({ accountId: him.accountId, roomId: 'father', body: 'synthetic answer', parentId: top.postId }); if (!re.ok) throw new Error('reply failed');
    const mod = { accountId: (await op.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id as string, role: 'moderator' };
    const get = async () => { const r = await reports.openReportsWithSubjects(200); return { item: r.items.find((x) => x.ref === re.postId)!, subjects: r.subjects }; };
    await owner.query('UPDATE operational.posts SET presort_due = false WHERE id = $1', [top.postId]);
    await reports.fileReport(a.accountId, { kind: 'post', ref: re.postId, roomId: 'father' });
    await owner.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, 'synthetic words before his edit')`, [re.postId, him.accountId]);
    let g = await get(); expect(g.item.target?.before).toEqual(['synthetic words before his edit']); // MD-15
    expect(g.item).toMatchObject({ replyTo: { body: 'synthetic words he answered', handle: author.handle }, earlier: [] });
    expect(g.subjects).toEqual(expect.arrayContaining([author.accountId, him.accountId])); // both men see on their list that a moderator read it
    expect(JSON.stringify(g.item)).not.toContain(author.accountId);
    expect(await reports.decideReport(mod, g.item.id, 'kept', 'banter between friends')).toEqual({ ok: true });
    await reports.fileReport(b.accountId, { kind: 'post', ref: re.postId, roomId: 'father' });
    g = await get(); expect(g.item.earlier).toHaveLength(1); expect(g.item.earlier[0]).toMatchObject({ decision: 'kept', note: 'banter between friends' });
    for (const [off, on] of [['presort_due = true', 'presort_due = false'], ['hidden = true', 'hidden = false'], ['deleted_at = now()', 'deleted_at = NULL']]) {
      await owner.query(`UPDATE operational.posts SET ${off} WHERE id = $1`, [top.postId]); g = await get();
      expect(g.item.replyTo, off).toBeNull(); expect(g.subjects, off).not.toContain(author.accountId); await owner.query(`UPDATE operational.posts SET ${on} WHERE id = $1`, [top.postId]);
    }
    const crew = 'k-' + randomBytes(5).toString('hex'); await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'synthetic crew', '', 'crew', true)`, [crew]);
    await owner.query('UPDATE operational.posts SET room_id = $2 WHERE id = $1', [top.postId, crew]); expect((await get()).item.replyTo).toBeNull();
    await reports.decideReport(mod, g.item.id, 'kept', 'tidy up (synthetic)');
  });
  it('"kept" leaves the post visible; reporting a demo target is recorded as such; reporting nothing fails', async () => {
    const author = await join(), reporter = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'synthetic post that stays' });
    if (!p.ok) throw new Error('post failed');
    await reports.fileReport(reporter.accountId, { kind: 'post', ref: p.postId });
    const item = (await reports.openReports()).find((r) => r.ref === p.postId)!;
    const mod = (await op.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(await reports.decideReport({ accountId: mod.id, role: 'moderator' }, item.id, 'kept', 'fine')).toEqual({ ok: true });
    expect((await feed.roomPosts(author.accountId, 'father')).find((x) => x.id === p.postId)).toBeTruthy();

    expect(await reports.fileReport(reporter.accountId, { kind: 'dm', ref: 'thabo' })).toEqual({ ok: true });
    const dm = (await op.query(`SELECT is_demo_target FROM operational.reports WHERE reporter_account_id = $1 AND target_kind = 'dm'`, [reporter.accountId])).rows[0];
    expect(dm.is_demo_target).toBe(true);
    // F17: a real man's conversation is a real report, never labelled demo; the row names him and holds none of the messages
    const real = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [reporter.accountId])).rows[0].handle as string;
    expect(await reports.fileReport(reporter.accountId, { kind: 'dm', ref: real })).toEqual({ ok: true });
    expect((await op.query(`SELECT is_demo_target FROM operational.reports WHERE target_kind = 'dm' AND target_ref = $1`, [real])).rows).toEqual([{ is_demo_target: false }]);
    // F17: nothing here removes a private message, so it can't be recorded as removed; closing it works
    const dmReport = (await op.query(`SELECT id FROM operational.reports WHERE target_kind = 'dm' AND target_ref = $1`, [real])).rows[0].id;
    const m = { accountId: mod.id, role: 'moderator' };
    expect(await reports.decideReport(m, dmReport, 'removed', 'n', { rule: 'hate' })).toEqual({ ok: false, reason: 'bad_request' });
    expect(await reports.decideReport(m, dmReport, 'kept', 'spoke to no one, nothing to act on')).toEqual({ ok: true });
    expect(await reports.fileReport(reporter.accountId, { kind: 'post', ref: '00000000-0000-4000-8000-000000000000' })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('F71: a report about a real man\'s messages is not marked demo, however he typed the name; one about a made-up name still is', async () => {
    const him = await join();
    const handle = (await op.query('SELECT handle FROM operational.accounts WHERE id = $1', [him.accountId])).rows[0].handle as string;
    const nobody = `nobody_${Date.now()}`;
    // one man each: a second report by the same man about the same man, however he typed the name, joins his open one (F30)
    const reporters: string[] = [];
    for (const ref of [handle, handle.toUpperCase(), nobody]) {
      reporters.push((await join()).accountId);
      expect(await reports.fileReport(reporters.at(-1)!, { kind: 'dm', ref, reason: 'synthetic' })).toEqual({ ok: true });
    }
    expect(await reports.fileReport(reporters[0], { kind: 'dm', ref: handle.toUpperCase(), reason: 'synthetic' })).toEqual({ ok: true, already: true });
    const mine = (await op.query(`SELECT target_ref, is_demo_target FROM operational.reports WHERE reporter_account_id = ANY($1) AND target_kind = 'dm'`, [reporters])).rows;
    expect(Object.fromEntries(mine.map((r) => [r.target_ref, r.is_demo_target]))).toEqual({ [handle]: false, [handle.toUpperCase()]: false, [nobody]: true });
  });

  it('the enforcement module and the moderator page name nothing clinical (the two-queues audit, in-process)', async () => {
    const fs = await import('node:fs');
    const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1'); // comments may explain the rule
    for (const f of ['src/lib/server/reports.ts', 'src/routes/moderate/+page.server.ts']) expect(code(fs.readFileSync(f, 'utf8'))).not.toMatch(/clinical|review_items/i);
  });
});
