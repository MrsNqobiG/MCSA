import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L97 — Step-up item 6, booking times (operator 29 Oct, canonical Finding C8; pre-mortem B11: "booking times were wrong
 * (time zones, double booking)" → "server time is the authority; a double-booking guard; tests"). Written BEFORE the
 * change. Today a booking is free text ("Thu 18", "10:00"): no real moment, no clash check.
 *   - the SERVER turns the design's weekday + time into a real moment (South African time, UTC+2, no daylight saving),
 *     the next one at least the lead time ahead — the phone's clock is never asked;
 *   - one expert, one moment: a second active request for the same expert and moment is refused ("slot_taken"), even
 *     when two arrive at once; the same for one member with two experts;
 *   - a declined or cancelled booking frees its moment.
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 booking-times SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('booking times (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let bk: typeof import('../../src/lib/server/bookings');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    bk = await import('../../src/lib/server/bookings');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });
  async function account(role: 'member' | 'expert') {
    const h = (role === 'expert' ? 'btx_' : 'btm_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (role === 'expert') await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, accountId: s.accountId };
  }
  const startsAt = async (bookingId: string) => (await owner.query(`SELECT starts_at FROM operational.bookings WHERE id = $1`, [bookingId])).rows[0].starts_at as Date;

  it('the server picks the real moment: the next such weekday and time in South African time', () => {
    // Wednesday 4 Nov 2026, 09:00 SAST (07:00 UTC)
    const now = new Date('2026-11-04T07:00:00Z');
    expect(bk.nextSlot('Thu 18', '10:00', now)?.toISOString()).toBe('2026-11-05T08:00:00.000Z'); // tomorrow 10:00 SAST
    expect(bk.nextSlot('Wed 17', '10:00', now)?.toISOString()).toBe('2026-11-04T08:00:00.000Z'); // today, an hour ahead
    expect(bk.nextSlot('Wed 17', '08:00', now)?.toISOString()).toBe('2026-11-11T06:00:00.000Z'); // already past today → next week
    expect(bk.nextSlot('Mon 15', '18:00', now)?.toISOString()).toBe('2026-11-09T16:00:00.000Z');
    expect(bk.nextSlot('Someday', '10:00', now)).toBeNull();
    expect(bk.nextSlot('Thu 18', '25:00', now)).toBeNull();
    expect(bk.nextSlot('Thu 18', '10:30x', now)).toBeNull();
  });

  it('a slot inside the lead time rolls to the next week (never a session that starts before he can get there)', () => {
    const now = new Date('2026-11-04T07:45:00Z'); // 09:45 SAST, 15 minutes before a 10:00 slot
    expect(bk.nextSlot('Wed 17', '10:00', now)?.toISOString()).toBe('2026-11-11T08:00:00.000Z');
  });

  it('a booking stores the real moment the server chose', async () => {
    const m = await account('member'), ex = await account('expert');
    const now = new Date();
    const r = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: 'Thu', time: '10:00' });
    expect(r.ok).toBe(true);
    const at = await startsAt((r as { id: string }).id);
    expect(at.getTime()).toBe(bk.nextSlot('Thu 18', '10:00', now)!.getTime());
  });

  it('one expert, one moment: a second member is told the slot is taken — even when both ask at once', async () => {
    const a = await account('member'), b = await account('member'), c = await account('member'), ex = await account('expert');
    const slot = { mode: 'Call' as const, day: 'Fri', time: '14:00' };
    expect((await bk.requestBooking(a.accountId, ex.handle, slot)).ok).toBe(true);
    expect(await bk.requestBooking(b.accountId, ex.handle, slot)).toEqual({ ok: false, reason: 'slot_taken' });
    const ex2 = await account('expert');
    const both = await Promise.all([bk.requestBooking(b.accountId, ex2.handle, slot), bk.requestBooking(c.accountId, ex2.handle, slot)]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(both.filter((r) => !r.ok && (r as { reason: string }).reason === 'slot_taken')).toHaveLength(1);
  });

  it('L1604: the booking he already has, asked again, is a yes with the same id, also as his third; another way of meeting is not the same booking, and a cancelled one can be asked anew', async () => {
    const m = await account('member'), ex = await account('expert'), at = (time: string, mode: 'Call' | 'Text' = 'Call') => bk.requestBooking(m.accountId, ex.handle, { mode, day: 'Tue', time });
    const [first] = [await at('08:00'), await at('09:00'), await at('10:00')];
    expect(first.ok).toBe(true);
    expect(await at('08:00')).toEqual(first);
    expect(await at('11:00')).toEqual({ ok: false, reason: 'too_many_open' });
    await bk.cancelBooking(m.accountId, (first as { id: string }).id);
    expect(await at('09:00', 'Text')).toEqual({ ok: false, reason: 'slot_taken' });
    const anew = await at('08:00');
    expect([anew.ok, (anew as { id: string }).id === (first as { id: string }).id]).toEqual([true, false]);
  });
  it('one member cannot hold two sessions at the same moment', async () => {
    const m = await account('member'), ex1 = await account('expert'), ex2 = await account('expert');
    const slot = { mode: 'Video' as const, day: 'Tue', time: '08:00' };
    expect((await bk.requestBooking(m.accountId, ex1.handle, slot)).ok).toBe(true);
    expect(await bk.requestBooking(m.accountId, ex2.handle, slot)).toEqual({ ok: false, reason: 'slot_taken' });
  });

  it('a declined or cancelled booking frees its moment', async () => {
    const a = await account('member'), b = await account('member'), ex = await account('expert');
    const slot = { mode: 'Call' as const, day: 'Mon', time: '18:00' };
    const r = await bk.requestBooking(a.accountId, ex.handle, slot);
    expect(await bk.decideBooking(ex.accountId, (r as { id: string }).id, 'declined')).toEqual({ ok: true });
    const r2 = await bk.requestBooking(b.accountId, ex.handle, slot);
    expect(r2.ok).toBe(true);
    expect(await bk.cancelBooking(b.accountId, (r2 as { id: string }).id)).toEqual({ ok: true });
    expect((await bk.requestBooking(a.accountId, ex.handle, slot)).ok).toBe(true);
  });

  it('L967: a booking is only ever for the date he saw; another date is refused and nothing is saved', async () => {
    const m = await account('member'), ex = await account('expert');
    const cal = await bk.availability(ex.handle);
    if (!cal.ok) throw new Error('no calendar');
    const day = cal.days[2], t = day.times[1], week = 7 * 86_400_000;
    const no = { ok: false, reason: 'other_date' };
    const ask = (x: { day: string; at?: string }) => bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', time: t.time, ...x });
    // the design's made-up days, sent by a page left open from before: the right weekday, another date
    expect(await ask({ day: `${day.dow} ${(Number(day.d) % 28) + 1}` })).toEqual(no);
    // the right words, but the moment on his screen was a week earlier or later
    for (const d of [-week, week]) expect(await ask({ day: `${day.dow} ${day.d}`, at: new Date(Date.parse(t.at) + d).toISOString() })).toEqual(no);
    expect((await owner.query(`SELECT count(*)::int n FROM operational.bookings WHERE member_account_id = $1`, [m.accountId])).rows[0].n).toBe(0);
    const yes = await ask({ day: `${day.dow} ${day.d}`, at: t.at });
    expect(yes.ok, JSON.stringify(yes)).toBe(true);
    expect((await startsAt((yes as { id: string }).id)).toISOString()).toBe(t.at);
  });
  it('L967: an old page that sends the right words and no moment still books', async () => {
    const m = await account('member'), ex = await account('expert');
    const cal = await bk.availability(ex.handle);
    if (!cal.ok) throw new Error('no calendar');
    const day = cal.days[3], r = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: `${day.dow} ${day.d}`, time: '10:00' });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect((await startsAt((r as { id: string }).id)).toISOString()).toBe(day.times[1].at);
  });

  it('a day or time the server cannot read is refused, never guessed', async () => {
    const m = await account('member'), ex = await account('expert');
    expect(await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: 'Someday', time: '10:00' })).toEqual({ ok: false, reason: 'bad_slot' });
  });
});
