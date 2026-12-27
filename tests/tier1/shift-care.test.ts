import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/shift-care.v0.json';

/** N58, MD-03 (L974): what he read this shift, a break that never leaves a post alone, how he is (only his), and thanks. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 shift care SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('looking after the man on shift', () => {
  let c: typeof import('../../src/lib/server/shift-care'), s: typeof import('../../src/lib/server/shifts'), gate: typeof import('../../src/lib/server/review-gate'), audit: typeof import('../../src/lib/server/audit'), page: any, review: any, db: pg.Client;
  const account = async (role = 'moderator') => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['sc_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const on = async () => { const id = await account(); await s.startShift(id); return id; };
  const locals = (id: string, role = 'moderator') => ({ session: { accountId: id, role, expertStatus: 'none', mfaEnrolled: true } });
  const press = (id: string, name: string, f: Record<string, string> = {}, role?: string) => (async () => page.actions[name]({ locals: locals(id, role), request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) }))().catch((e: any) => e);
  const readSome = async (id: string, n: number) => { for (let i = 0; i < n; i++) await audit.auditEvent(id, 'review.marked_reviewed', { itemId: 'synthetic' }); };
  beforeAll(async () => {
    [c, s, gate, audit, page, review] = await Promise.all([import('../../src/lib/server/shift-care'), import('../../src/lib/server/shifts'), import('../../src/lib/server/review-gate'), import('../../src/lib/server/audit'), import('../../src/routes/staff/shift/care/+page.server'), import('../../src/routes/review/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await db.query('UPDATE operational.staff_shifts SET ended_at = now() WHERE ended_at IS NULL');
    return async () => { await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sc\\_%'`); await db.end(); };
  });
  afterEach(async () => { await db.query(`DELETE FROM operational.staff_shifts WHERE account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'sc\\_%')`); });

  it('counts what he read in this shift, only his; the break is offered at the set number, and again only after that many more', async () => {
    const a = await account(), n = cfg.offerAfter!; await readSome(a, n); await s.startShift(a); await db.query(`UPDATE operational.staff_shifts SET started_at = now() WHERE account_id = $1`, [a]);
    expect(await c.care(a)).toMatchObject({ on: true, read: 0, offered: false }); await readSome(await on(), n); await readSome(a, n - 1);
    expect(await c.care(a)).toMatchObject({ read: n - 1, offered: false }); await readSome(a, 1); expect(await c.care(a)).toMatchObject({ read: n, offered: true });
    expect(await c.rest(a)).toBe(true); expect((await c.care(a)).offered).toBe(false); await c.back(a); expect(await c.care(a)).toMatchObject({ read: n, offered: false, restUntil: null });
    expect(await c.care(a, null)).toMatchObject({ offered: false, limitSet: false });
  });
  it('on a break his colleague has the queue; alone, or when both rest, it stays open to him; it ends by itself and when he says so', async () => {
    const a = await on(); expect(await c.rest(a)).toBe(true); expect(await gate.reviewClosed(a)).toBeNull(); // alone
    const b = await on(); expect(await gate.reviewClosed(a)).toBe('rest'); expect(await gate.reviewClosed(b)).toBeNull();
    const got = await review.load({ locals: locals(a), url: new URL('https://localhost/review?why=x'), setHeaders: () => {} }); expect(got).toMatchObject({ closed: 'rest', items: [] });
    await c.rest(b); expect(await gate.reviewClosed(a)).toBeNull(); expect(await gate.reviewClosed(b)).toBeNull(); await c.back(b);
    await db.query(`UPDATE operational.staff_shifts SET rest_until = now() - interval '1 second' WHERE account_id = $1`, [a]); expect(await gate.reviewClosed(a)).toBeNull();
    await c.rest(a); expect(await gate.reviewClosed(a)).toBe('rest'); expect(await press(a, 'back')).toMatchObject({ status: 303 }); expect(await gate.reviewClosed(a)).toBeNull();
    expect(await c.rest(await account())).toBe(false); // not on shift
  });
  it('how he is: kept scrambled, read by him alone, never in the log; "rather not" keeps nothing; he can clear it', async () => {
    const a = await on(), b = await on(); expect(await press(await account(), 'say', { how: 'heavy' })).toMatchObject({ status: 409 }); expect(await press(a, 'say', { how: 'other' })).toMatchObject({ status: 400 });
    expect(await press(a, 'say', { how: 'rather_not' })).toMatchObject({ status: 303 }); expect((await c.care(a)).answers).toEqual([]);
    expect(await press(a, 'say', { how: 'heavy' })).toMatchObject({ status: 303 }); expect((await c.care(a)).answers).toMatchObject([{ how: 'heavy' }]); expect((await c.care(b)).answers).toEqual([]);
    expect((await db.query('SELECT after_enc FROM operational.staff_shifts WHERE account_id = $1', [a])).rows[0].after_enc.toString('latin1')).not.toContain('heavy');
    expect(JSON.stringify((await db.query('SELECT event_type, meta FROM audit.log WHERE actor = $1', [a])).rows)).not.toMatch(/heavy|rest/);
    expect((await s.shiftsExport(a))[0]).toMatchObject({ howYouWere: 'heavy' }); expect(await s.shiftsExport(b)).toMatchObject([{ howYouWere: null }]);
    await press(a, 'clear'); expect((await c.care(a)).answers).toEqual([]);
    await s.endShift(a, ''); expect(await press(a, 'say', { how: 'fine' })).toMatchObject({ status: 303 }); // after his shift too
    for (const role of ['member', 'expert']) expect(await press(a, 'say', { how: 'fine' }, role)).toMatchObject({ status: 403 });
  });
  it('support is put in front of him after a hard shift, a heavy answer or a changed decision, and not else; thanks are for last week only', async () => {
    const a = await on(), b = await on(); expect((await c.care(a)).support).toBe(false); await readSome(a, 1); expect((await c.care(a)).support).toBe(true);
    await c.say(b, 'fine'); expect((await c.care(b)).support).toBe(false); await c.say(b, 'heavy'); expect((await c.care(b)).support).toBe(true);
    const d = await on(), man = await account('member'), n = (await db.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, reason, decided_by) VALUES ($1, 'removal', 'post', gen_random_uuid(), 'synthetic', $2) RETURNING id`, [man, d])).rows[0].id;
    await db.query(`INSERT INTO operational.second_looks (notice_id, account_id, answers, outcome, outcome_reason, decided_by, decided_at) VALUES ($1, $3, '{}', 'changed', 'synthetic', $2, now())`, [n, b, man]); expect((await c.care(d)).support).toBe(true);
    expect(await c.lastWeek(a)).toBe(0); await db.query(`INSERT INTO operational.staff_shifts (account_id, started_at, ended_at) SELECT $1, t, t + interval '1 hour' FROM (SELECT date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg' - interval '1 hour' * h AS t FROM unnest(ARRAY[3, 100, 169]) h) x`, [a]); expect(await c.lastWeek(a)).toBe(2);
  });
});
