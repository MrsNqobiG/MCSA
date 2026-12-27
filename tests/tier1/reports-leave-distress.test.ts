import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L976: a man whose post the review queue has, or had, is never punished for it from a report. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 reports leave distress SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a report on a post the review queue has', () => {
  let reports: typeof import('../../src/lib/server/reports'), dbs: typeof import('../../src/lib/server/db'), page: any, db: pg.Client, man: string, mate: string, mod: string;
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['ld_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const post = async () => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [man])).rows[0].id as string;
  const flag = (id: string, status = 'open') => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, status) VALUES ($1, $2, 'distress', '{synthetic}', 'ld-synthetic', $3)`, [id, man, status]);
  const report = async (id: string) => { await reports.fileReport(mate, { kind: 'post', ref: id, roomId: 'father', reason: 'synthetic' }); return (await db.query(`SELECT id FROM operational.reports WHERE target_ref = $1 AND status = 'open'`, [id])).rows[0].id as string; };
  const decide = (id: string, hours = 0) => reports.decideReport({ accountId: mod, role: 'moderator' }, id, 'removed', 'synthetic', { rule: 'hate', timeoutHours: hours });
  /** nothing changed for anybody: the report is open, the post is up, no notice, no line to either man, no decision in the log */
  const untouched = async (postId: string, reportId: string) => {
    expect((await db.query('SELECT status, decided_by, decision_note FROM operational.reports WHERE id = $1', [reportId])).rows).toEqual([{ status: 'open', decided_by: null, decision_note: null }]);
    expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [postId])).rows[0].hidden).toBe(false);
    expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE target_ref = $1', [postId])).rowCount).toBe(0);
    await new Promise((r) => setTimeout(r, 50)); expect((await db.query('SELECT 1 FROM operational.notifications WHERE account_id = ANY($1)', [[man, mate]])).rowCount).toBe(0);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'report.decided' AND meta->>'reportId' = $1`, [reportId])).rowCount).toBe(0);
  };
  beforeAll(async () => {
    [reports, dbs, page] = await Promise.all([import('../../src/lib/server/reports'), import('../../src/lib/server/db'), import('../../src/routes/moderate/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    [man, mate, mod] = [await account('member'), await account('member'), await account('moderator')];
    return async () => { await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'ld-synthetic'`); await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'ld\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ld\\_%'`); await db.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('no pause, whether a person there still has to read it or has read it; the report stays open and nobody is told', async () => {
    for (const status of ['open', 'reviewed']) { const p = await post(), r = await report(p); await flag(p, status); expect(await decide(r, 24), status).toEqual({ ok: false, reason: 'review_queue' }); await untouched(p, r); }
  });
  it('no pause while the word list still has to go through it, also when he changes his words at the same moment', async () => {
    const p = await post(), r = await report(p); await db.query('UPDATE operational.posts SET presort_due = true WHERE id = $1', [p]); expect(await decide(r, 24)).toEqual({ ok: false, reason: 'review_queue' }); await untouched(p, r);
    await db.query('UPDATE operational.posts SET presort_due = false WHERE id = $1', [p]);
    await db.query('BEGIN'); await db.query(`UPDATE operational.posts SET body = 'changed', presort_due = true WHERE id = $1`, [p]); const waits = decide(r, 24); await new Promise((x) => setTimeout(x, 150)); await db.query('COMMIT');
    expect(await waits).toEqual({ ok: false, reason: 'review_queue' }); await untouched(p, r);
  });
  it('no pause when that queue cannot be read: it is not guessed', async () => {
    const p = await post(), r = await report(p); vi.spyOn(dbs.getPool('clinical'), 'query').mockRejectedValue(new Error('synthetic: away') as never);
    expect(await decide(r, 24)).toEqual({ ok: false, reason: 'cannot_check' }); await untouched(p, r);
  });
  it('the moderator reads why, on the page, and the report is still there', async () => {
    const p = await post(), r = await report(p); await flag(p);
    const got = await page.actions.decide({ locals: { session: { accountId: mod, role: 'moderator', expertStatus: 'none', mfaEnrolled: true } }, request: new Request('https://localhost/moderate', { method: 'POST', body: new URLSearchParams({ id: r, decision: 'removed', note: 'synthetic', rule: 'hate', timeout: '24' }) }) });
    expect(got).toMatchObject({ status: 409, data: { message: expect.stringContaining('review queue') } }); await untouched(p, r);
  });
  it('any other post: a pause goes through as before. NOT DECIDED by the operator yet, so as it was: such a post can still be removed without a pause', async () => {
    const p = await post(), r = await report(p); expect(await decide(r, 24)).toEqual({ ok: true }); expect((await db.query(`SELECT kind FROM operational.staff_notices WHERE target_ref = $1 ORDER BY kind`, [p])).rows).toEqual([{ kind: 'removal' }, { kind: 'timeout' }]);
    const q = await post(), s = await report(q); await flag(q); expect(await decide(s)).toEqual({ ok: true }); expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [q])).rows[0].hidden).toBe(true);
  });
});
