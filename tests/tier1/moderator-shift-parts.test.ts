import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/moderator-guide.v0.json';

/** L971 (MD-18, MD-20, MD-22): what waits on an author at handover, a practice log of his own, and the notices he read. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 moderator shift parts SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('handover, practice log, notices read', () => {
  let s: typeof import('../../src/lib/server/shifts'), log: typeof import('../../src/lib/server/practice-log'), rec: typeof import('../../src/lib/server/staff-record'), page: any, db: pg.Client;
  const account = async (role: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['ms_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  beforeAll(async () => {
    [s, log, rec, page] = await Promise.all([import('../../src/lib/server/shifts'), import('../../src/lib/server/practice-log'), import('../../src/lib/server/staff-record'), import('../../src/routes/staff/practice/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    return async () => { await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ms\\_%'`); await db.end(); };
  });
  const press = (who: string, name: string, f: Record<string, string>, role = 'moderator') => page.actions[name]({ locals: { session: { accountId: who, role, mfaEnrolled: true } }, request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) }).catch((e: any) => e);
  const PICKS = cfg.practice.map((p) => p.best[0]).join('');

  it('MD-18: counts the rallies that wait for their author, and only those', async () => {
    const mod = await account('moderator'), man = await account('member'), n = async () => (await s.shiftNow(mod)).onAuthors, before = await n();
    const post = async (set: string) => { await db.query(`WITH p AS (INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id) SELECT id FROM p`, [man]).then((r) => db.query(`UPDATE operational.posts SET ${set} WHERE id = $1`, [r.rows[0].id])); };
    await post('rally_asked_at = now()'); expect(await n()).toBe(before + 1);
    for (const set of ['rally_asked_at = NULL', `rally_asked_at = now(), rally_answer = 'no', rally_answered_at = now()`, 'rally_asked_at = now(), hidden = true', 'rally_asked_at = now(), deleted_at = now()']) await post(set);
    expect(await n()).toBe(before + 1);
  });

  it('MD-20: a run is kept only when he presses, only a whole one, and only he reads it; he can clear it', async () => {
    const a = await account('moderator'), b = await account('moderator');
    expect(await log.runs(a)).toEqual([]);
    expect(await press(a, 'keep', { a: PICKS.slice(1) })).toMatchObject({ status: 400 }); expect(await press(a, 'keep', { a: PICKS + 'k' })).toMatchObject({ status: 400 });
    expect(await press(a, 'keep', { a: PICKS })).toMatchObject({ status: 303 });
    expect(await log.runs(a)).toMatchObject([{ same: cfg.practice.length, of: cfg.practice.length }]); expect(await log.runs(b)).toEqual([]);
    await press(b, 'clear', {}); expect(await log.runs(a)).toHaveLength(1); await press(a, 'clear', {}); expect(await log.runs(a)).toEqual([]);
    for (const role of ['member', 'expert']) expect(await press(a, 'keep', { a: PICKS }, role)).toMatchObject({ status: 403 });
  });
  it('MD-20: practice and real work never meet: nothing goes to a queue or the log of real work, and his runs go with his account', async () => {
    const a = await account('moderator'), queues = async () => (await db.query(`SELECT (SELECT count(*) FROM operational.reports)::int AS r, (SELECT count(*) FROM operational.post_holds)::int AS h, (SELECT count(*) FROM audit.log WHERE actor = $1)::int AS l`, [a])).rows[0], before = await queues();
    await press(a, 'keep', { a: PICKS }); expect(await queues()).toEqual(before);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [a]); expect((await db.query('SELECT 1 FROM operational.practice_runs WHERE account_id = $1', [a])).rowCount).toBe(0);
  });

  it('MD-22: every time he read the notice, newest first, his own only', async () => {
    const { auditEvent } = await import('../../src/lib/server/audit'), [me, other] = [randomUUID(), randomUUID()];
    await auditEvent(me, 'staff.notice_read', { version: 1, wording: 'x' }); await auditEvent(other, 'staff.notice_read', { version: 9, wording: 'x' }); await auditEvent(me, 'staff.notice_read', { version: 2, wording: 'y' });
    expect(await rec.noticesRead(me)).toEqual([{ version: 2, at: expect.any(String), which: 'staff' }, { version: 1, at: expect.any(String), which: 'staff' }]);
  });
});
