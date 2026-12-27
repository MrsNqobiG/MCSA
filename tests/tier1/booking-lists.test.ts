import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L809: what is still to come is never pushed off a booking list by what is over, and three open requests means three,
 * also when he taps twice or uses two phones. Real database, synthetic accounts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 booking-lists SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('booking lists and the limit on open requests (Tier 1)', () => {
  let bk: typeof import('../../src/lib/server/bookings');
  let owner: pg.Pool;
  beforeAll(async () => {
    bk = await import('../../src/lib/server/bookings');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await owner.end(); };
  });
  const account = async (role: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, $2, $3, 'x') RETURNING id, handle`,
    ['bl_' + randomBytes(5).toString('hex'), role, role === 'expert' ? 'verified' : 'none'])).rows[0] as { id: string; handle: string };
  /** n bookings, an hour apart, the first `from` hours from now; made `ago` days back */
  const book = async (m: string, x: string, status: string, n: number, from: number, ago = 0, day = 'Mon') => (await owner.query(
    `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status, starts_at, created_at)
     SELECT $1, $2, 'Call', $3, '10:00', $4, now() + make_interval(hours => $5 + g), now() - make_interval(days => $6, mins => $7 - g) FROM generate_series(0, $7::int - 1) g RETURNING id, starts_at`,
    [m, x, day, status, from, ago, n])).rows.sort((a, b) => a.starts_at - b.starts_at).map((r) => r.id as string);

  it('a professional with more than fifty sessions behind them still sees every one ahead, and what needs an answer first', async () => {
    const m = await account('member'), x = await account('expert');
    await book(m.id, x.id, 'confirmed', 55, -2000, 90);
    await book(m.id, x.id, 'requested', 10, -1000, 40); // never answered, and their time has passed
    const [later, latest] = [await book(m.id, x.id, 'confirmed', 2, 30), await book(m.id, x.id, 'requested', 2, 50)];
    const list = (await bk.expertBookings(x.id)).map((b) => b.id);
    expect(list).toHaveLength(50);
    expect(list.slice(0, 4)).toEqual([...latest, ...later]);
  });

  it('nothing still to come is ever cut: sixty requests to answer do not hide the confirmed session, on the desk or on his own list', async () => {
    const m = await account('member'), x = await account('expert');
    await book(m.id, x.id, 'confirmed', 5, -500, 30);
    const [sure] = await book(m.id, x.id, 'confirmed', 1, 200, 9);
    const asked = await book(m.id, x.id, 'requested', 60, 2);
    expect((await bk.expertBookings(x.id)).map((b) => b.id)).toEqual([...asked, sure]);
    const mine = (await bk.myBookings(m.id)).map((b) => b.id);
    expect(mine).toHaveLength(61);
    expect(mine).toContain(sure);
  });

  it('a session that has just begun still counts as ahead for an hour; after that the newest one that is over comes first', async () => {
    const m = await account('member'), x = await account('expert');
    const [old, over] = await book(m.id, x.id, 'confirmed', 2, -4);
    const [soon] = await book(m.id, x.id, 'confirmed', 1, 5);
    const now = (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status, starts_at) VALUES ($1, $2, 'Call', 'Mon', '10:00', 'confirmed', now() - interval '50 minutes') RETURNING id`, [m.id, x.id])).rows[0].id;
    expect((await bk.expertBookings(x.id)).map((b) => b.id)).toEqual([now, soon, over, old]);
  });

  it('a man who booked and cancelled many times still sees the session he has coming, newest request first as before', async () => {
    const m = await account('member'), x = await account('expert');
    const [mine] = await book(m.id, x.id, 'confirmed', 1, 100, 6);
    await book(m.id, x.id, 'cancelled', 25, 10, 1);
    const list = await bk.myBookings(m.id), at = list.map((b) => b.createdAt.getTime());
    expect(list).toHaveLength(20);
    expect(list.map((b) => b.id)).toContain(mine);
    expect(at).toEqual([...at].sort((a, b) => b - a));
  });

  it('six requests at the same moment: three are kept, the others are told why', async () => {
    const m = await account('member'), x = await account('expert');
    const r = await Promise.all(['08:00', '09:00', '10:00', '11:00', '12:00', '13:00'].map((time) => bk.requestBooking(m.id, x.handle, { mode: 'Call', day: 'Wed', time })));
    expect(r.filter((a) => a.ok)).toHaveLength(3);
    expect(r.filter((a) => !a.ok)).toEqual(Array(3).fill({ ok: false, reason: 'too_many_open' }));
    expect((await owner.query(`SELECT count(*)::int AS n FROM operational.bookings WHERE member_account_id = $1`, [m.id])).rows[0].n).toBe(3);
  });

  it('a time that is taken leaves nothing behind, and he can ask for another at once', async () => {
    const [a, b, x] = [await account('member'), await account('member'), await account('expert')];
    const ask = (m: { id: string }, time: string) => bk.requestBooking(m.id, x.handle, { mode: 'Call', day: 'Wed', time });
    expect((await ask(a, '10:00')).ok).toBe(true);
    for (let i = 0; i < 12; i++) expect(await ask(b, '10:00')).toEqual({ ok: false, reason: 'slot_taken' }); // more than the pool holds: no connection is lost
    expect((await ask(b, '11:00')).ok).toBe(true);
  });
});
