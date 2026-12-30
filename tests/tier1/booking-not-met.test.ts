import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F350 (PR-23) — a session that did not happen: only the professional's own, only once it has begun, undone as easily, told to the man without blame. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 not met SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('they did not meet (Tier 1)', () => {
  let bk: typeof import('../../src/lib/server/bookings'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['nm_' + randomBytes(5).toString('hex'), role, status])).rows[0].id as string; ids.push(id); return id; };
  const book = async (m: string, e: string, when: string, status = 'confirmed') => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + $3::interval, $4) RETURNING id`, [m, e, when, status])).rows[0].id as string;
  const told = async (m: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [m])).rows.map((r) => r.text as string);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); bk = await import('../../src/lib/server/bookings'); });
  afterAll(async () => { await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [ids]); await owner.end(); });
  it('said, told once, not counted as held, and taken back', async () => {
    const [m, e] = [await one('member'), await one('expert', 'verified')], b = await book(m, e, '-1 hour'), { whatIDid } = await import('../../src/lib/server/staff-step-back'); await book(m, e, '-3 days'); expect((await whatIDid(e))[0].n).toBe(2);
    expect(await bk.sayNotMet(e, b, true)).toEqual({ ok: true }); expect(await bk.sayNotMet(e, b, true), 'pressed twice').toEqual({ ok: false, reason: 'not_now' }); await expect.poll(() => told(m)).toHaveLength(1); expect((await told(m))[0]).toContain('nothing is held against you');
    expect((await whatIDid(e))[0].n).toBe(1); expect((await bk.myBookings(m)).find((x) => x.id === b)).toMatchObject({ status: 'confirmed', notMet: true }); expect((await bk.expertCalendar(e, null)).past.find((x) => x.id === b)).toMatchObject({ notMet: true, canSay: true });
    expect(await bk.sayNotMet(e, b, false)).toEqual({ ok: true }); expect((await whatIDid(e))[0].n).toBe(2); expect((await bk.myBookings(m)).find((x) => x.id === b)!.notMet).toBe(false); expect(await told(m)).toHaveLength(1);
  });
  it('not before a quarter of an hour, not after 30 days, not a session that was never confirmed, and nobody else', async () => {
    const [m, e, other] = [await one('member'), await one('expert', 'verified'), await one('expert', 'verified')], no = { ok: false, reason: 'not_now' };
    for (const [when, status] of [['1 day', 'confirmed'], ['-5 minutes', 'confirmed'], ['-31 days', 'confirmed'], ['-1 hour', 'declined']] as const) expect(await bk.sayNotMet(e, await book(m, e, when, status), true), `${when} ${status}`).toEqual(no);
    const b = await book(m, e, '-2 hours'); expect(await bk.sayNotMet(other, b, true)).toEqual(no); expect(await bk.sayNotMet(m, b, true)).toEqual(no); expect(await told(m)).toEqual([]);
  });
});
