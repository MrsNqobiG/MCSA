import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** L973 (N61): a new moderator without the outside course leaves the review queue to a colleague who is on, and to nobody else. A post never waits because nobody may look. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 review gate SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('who opens the review queue', () => {
  let gate: typeof import('../../src/lib/server/review-gate'), t: typeof import('../../src/lib/server/staff-training'), inv: typeof import('../../src/lib/server/staff-invites'), log: typeof import('../../src/lib/server/practice-log'), page: any, db: pg.Client, ref: string, item: string;
  const account = async (role: string, mfa: string | null = 'x') => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', $3) RETURNING id`, ['rg_' + randomBytes(5).toString('hex'), role, mfa])).rows[0].id as string;
  const invited = async (signed = true) => { const id = await account('moderator'), by = await account('admin'), two = await account('admin');
    await db.query(`INSERT INTO operational.approvals (kind, subject_id, role, reason, asked_by, derived_from, outcome, decided_by, decided_at) VALUES ('give_role', $1, 'moderator', 'synthetic', $2, 'staff_invite', 'approved', $3, now())`, [id, by, two]);
    if (signed) await db.query(`INSERT INTO operational.staff_training (account_id, version, signed_at) VALUES ($1, 'v', now())`, [id]); return id; };
  const onShift = async (id: string, ago = '1 minute') => { await db.query(`INSERT INTO operational.staff_shifts (account_id, started_at) VALUES ($1, now() - $2::interval)`, [id, ago]); return id; };
  const who = (id: string, role = 'moderator') => ({ session: { accountId: id, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } });
  const open = (id: string, role?: string) => page.load({ locals: who(id, role), url: new URL('https://localhost/review?why=synthetic'), setHeaders: () => {} });
  const mark = (id: string) => page.actions.reviewed({ locals: who(id), request: new Request('https://localhost/review', { method: 'POST', body: new URLSearchParams({ id: item }) }) });
  const read = async () => (await db.query('SELECT status FROM clinical.review_items WHERE id = $1', [item])).rows[0].status;
  beforeAll(async () => {
    [gate, t, inv, log, page] = await Promise.all([import('../../src/lib/server/review-gate'), import('../../src/lib/server/staff-training'), import('../../src/lib/server/staff-invites'), import('../../src/lib/server/practice-log'), import('../../src/routes/review/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    await db.query('UPDATE operational.staff_shifts SET ended_at = now() WHERE ended_at IS NULL');
    const man = await account('member'); ref = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [man])).rows[0].id;
    item = (await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, created_at, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', '2000-01-01', 'synthetic') RETURNING id`, [ref, man])).rows[0].id;
    return async () => { await db.query('DELETE FROM clinical.review_items WHERE id = $1', [item]); await db.query(`DELETE FROM operational.approvals WHERE subject_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'rg\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rg\\_%'`); await db.end(); };
  });
  afterEach(async () => { await db.query(`DELETE FROM operational.staff_shifts WHERE account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'rg\\_%')`); await db.query(`UPDATE clinical.review_items SET status = 'open', reviewed_by = NULL, reviewed_at = NULL WHERE id = $1`, [item]); });

  it('with a colleague on shift who may read it: no post, no name, no press, and nothing said as read', async () => {
    const him = await invited(); await onShift(await account('moderator'));
    const got = await open(him); expect(got).toMatchObject({ closed: 'course', items: [] }); expect(JSON.stringify(got)).not.toContain('rg_');
    expect(await mark(him)).toMatchObject({ status: 409 }); expect(await read()).toBe('open');
    expect((await db.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type IN ('review.queue_viewed', 'review.marked_reviewed', 'record.read')`, [him])).rowCount).toBe(0);
  });
  it('with nobody else on who may read it, it is open to him: alone, or beside people who could not open it either', async () => {
    const him = await invited(), items = async () => (await open(him)).items.some((i: { id: string }) => i.id === item);
    expect(await items()).toBe(true);
    await onShift(him); await onShift(await invited()); await onShift(await invited(false)); await onShift(await account('moderator', null)); await onShift(await account('expert')); await onShift(await account('moderator'), '13 hours');
    const going = await onShift(await account('admin')); await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [going]);
    expect(await items()).toBe(true); expect(await mark(him)).toEqual({ done: item }); expect(await read()).toBe('reviewed');
  });
  it('nobody else is stopped, and the course written down by an admin opens it; only an admin, only for a moderator who came by a link, once in the log', async () => {
    await onShift(await account('moderator')); const him = await invited(), old = await account('moderator'), boss = await account('admin');
    for (const [id, role] of [[old, 'moderator'], [boss, 'admin'], [await account('expert'), 'expert']]) expect((await open(id, role)).closed, role).toBeUndefined();
    expect(await inv.courseDone({ accountId: him, role: 'moderator' }, him)).toBe(false); expect(await inv.courseDone({ accountId: boss, role: 'admin' }, old)).toBe(false); expect((await open(him)).closed).toBe('course');
    await Promise.all([inv.courseDone({ accountId: boss, role: 'admin' }, him), inv.courseDone({ accountId: boss, role: 'admin' }, him)]); expect((await open(him)).closed).toBeUndefined();
    expect((await db.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'staff.course_recorded'`, [boss])).rows).toEqual([{ meta: { accountId: him } }]);
  });
  it('the setting switches it off', async () => { const him = await invited(); await onShift(await account('moderator')); expect(await gate.reviewClosed(him, false)).toBeNull(); expect(await gate.reviewClosed(him, true)).toBe('course'); });
  it('his own copies: his practice runs and his training, and nobody else\'s', async () => {
    const a = await account('moderator'), b = await account('moderator'); await log.keepRun(a, 2, 3); await t.finishPart(a, t.PARTS[0], (await import('../../config/moderator-training.v0.json')).default.parts[0].right);
    expect(await log.practiceExport(a)).toEqual([{ at: expect.any(String), sameAsSuggested: 2, of: 3 }]); expect(await t.trainingExport(a)).toEqual({ partsDone: [t.PARTS[0]], signedAt: null, version: null, outsideCourseAt: null });
    expect(await log.practiceExport(b)).toEqual([]); expect(await t.trainingExport(b)).toBeNull();
  });
});
