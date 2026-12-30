import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F351 (N51) — what will be paid for is counted from what is on record, by month, for himself alone. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 my pay SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('my pay (Tier 1)', () => {
  let p: typeof import('../../src/lib/server/pro-pay'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['py_' + randomBytes(5).toString('hex'), role, status])).rows[0].id as string; ids.push(id); return id; };
  const shift = (who: string, ago: string, hours: number, answer: string | null, duty = 'first', off = false) => owner.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, answer, answered_at, taken_off_at) VALUES ($1, $2, now() - $3::interval, now() - $3::interval + make_interval(hours => $4), $5, CASE WHEN $5::text IS NOT NULL THEN now() END, CASE WHEN $6 THEN now() END)`, [who, duty, ago, hours, answer, off]);
  const book = (m: string, e: string, ago: string, status = 'confirmed', notMet = false) => owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status, not_met_at) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() - $3::interval, $4, CASE WHEN $5 THEN now() END)`, [m, e, ago, status, notMet]);
  const total = (l: { hours: number; answers: number; sessions: number }[]) => l.reduce((a, m) => ({ hours: a.hours + m.hours, answers: a.answers + m.answers, sessions: a.sessions + m.sessions }), { hours: 0, answers: 0, sessions: 0 });
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); p = await import('../../src/lib/server/pro-pay'); });
  afterAll(async () => { await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [ids]); await owner.end(); });
  it('counts shifts he agreed to that are over, sessions held and questions answered; nothing else, and nobody else’s', async () => {
    const [me, other, man] = [await one('expert', 'verified'), await one('expert', 'verified'), await one('member')], { auditEvent } = await import('../../src/lib/server/audit'); expect(await p.myTallies(me)).toEqual([]);
    await shift(me, '40 days', 6, 'yes'); await shift(me, '39 days', 4, 'yes', 'backup'); await shift(me, '38 days', 8, 'no'); await shift(me, '37 days', 8, null); await shift(me, '36 days', 8, 'yes', 'first', true); await shift(me, '1 hour', 5, 'yes'); await shift(me, '500 days', 9, 'yes'); await shift(other, '40 days', 7, 'yes');
    await book(man, me, '41 days'); await book(man, me, '42 days', 'confirmed', true); await book(man, me, '43 days', 'declined'); await book(man, other, '41 days'); await book(man, me, '-1 days');
    for (const q of ['q1', 'q1', 'q2']) await auditEvent(me, 'question.answered', { questionId: q }); await auditEvent(other, 'question.answered', { questionId: 'q3' });
    const mine = await p.myTallies(me); expect(total(mine)).toEqual({ hours: 10, answers: 2, sessions: 1 }); expect(mine.map((m) => m.month)).toEqual([...mine.map((m) => m.month)].sort().reverse()); expect(JSON.stringify(mine)).not.toMatch(/py_|[0-9a-f]{8}-/);
  });
});
