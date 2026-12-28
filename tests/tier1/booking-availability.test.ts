import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L610 (A24, "real availability"): the five days are the real next five days in South African time (the design's fixed
 * "Mon 15 … Fri 19" were sample dates), and a time is off when the expert already holds a session then, or when it is too
 * soon to reach (inside the lead time; nextSlot would otherwise roll it a week). Expert-set hours are not modelled (P23).
 * Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 booking-availability SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('booking availability (A24)', () => {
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
    const h = (role === 'expert' ? 'bax_' : 'bam_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (role === 'expert') await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, accountId: s.accountId };
  }

  it('the next five real days, in South African time, with the design\'s six times', async () => {
    const ex = await account('expert');
    const now = new Date('2026-11-04T05:00:00Z'); // Wednesday 07:00 SAST
    const r = await bk.availability(ex.handle, now);
    if (!r.ok) throw new Error('not ok');
    expect(r.days.map((d) => d.dow + ' ' + d.d)).toEqual(['Wed 4', 'Thu 5', 'Fri 6', 'Sat 7', 'Sun 8']);
    expect(r.days[1].times.map((t) => t.time)).toEqual(['08:00', '10:00', '12:00', '14:00', '16:00', '18:00']);
    expect(r.days[1].times.every((t) => !t.off)).toBe(true);
  });

  it('today: a time inside the lead time is off (it would otherwise roll to next week)', async () => {
    const ex = await account('expert');
    const now = new Date('2026-11-04T07:30:00Z'); // Wednesday 09:30 SAST, lead 60 min
    const r = await bk.availability(ex.handle, now);
    if (!r.ok) throw new Error('not ok');
    expect(r.days[0].times.filter((t) => t.off).map((t) => t.time)).toEqual(['08:00', '10:00']);
  });

  it('a time he is already booked for is off; a declined one frees it', async () => {
    const m = await account('member'), ex = await account('expert');
    const b = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: 'Fri 6', time: '14:00' });
    if (!b.ok) throw new Error('booking failed');
    const at = (await owner.query(`SELECT starts_at FROM operational.bookings WHERE id = $1`, [b.id])).rows[0].starts_at as Date;
    const now = new Date(at.getTime() - 2 * 86400000); // two days before, so the day is in the window
    let r = await bk.availability(ex.handle, now);
    if (!r.ok) throw new Error('not ok');
    const day = r.days.find((d) => d.date === at.toISOString().slice(0, 10) || d.times.some((t) => t.at === at.toISOString()))!;
    expect(day.times.find((t) => t.at === at.toISOString())?.off).toBe(true);
    await owner.query(`UPDATE operational.bookings SET status = 'declined' WHERE id = $1`, [b.id]);
    r = await bk.availability(ex.handle, now);
    if (!r.ok) throw new Error('not ok');
    expect(r.days.flatMap((d) => d.times).find((t) => t.at === at.toISOString())?.off).toBe(false);
  });

  it('N45 (L1140): the hours a professional sets are the only ones men can ask for or move to; what is booked stays', async () => {
    const m = await account('member'), ex = await account('expert'), now = new Date('2026-11-04T05:00:00Z');
    const open = async () => { const r = await bk.availability(ex.handle, now); if (!r.ok) throw new Error('not ok'); return r.days.flatMap((d) => d.times.filter((t) => !t.off).map((t) => `${d.dow} ${t.time}`)); };
    expect(await bk.openHours(ex.accountId)).toBeNull(); expect(await open()).toHaveLength(30);
    const first = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: 'Tue 1', time: '14:00' }); if (!first.ok) throw new Error('booking failed');
    await bk.setOpenHours(ex.accountId, ['thu 18:00', 'fri 08:00', 'fri 08:00', 'someday 09:00', 'fri 03:00']);
    expect(await bk.openHours(ex.accountId)).toEqual(['thu 18:00', 'fri 08:00']); expect(await open()).toEqual(['Thu 18:00', 'Fri 08:00']); // the hour is South African time
    expect((await owner.query(`SELECT status FROM operational.bookings WHERE id = $1`, [first.id])).rows[0].status).toBe('requested');
    const ask = (day: string, time: string) => bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day, time });
    expect(await ask('Thu 1', '10:00')).toEqual({ ok: false, reason: 'bad_slot' }); expect((await ask('Thu 1', '18:00')).ok).toBe(true);
    const at = (d: string, t: string) => bk.nextSlot(d, t)!.toISOString();
    expect(await bk.moveBooking(m.accountId, first.id, { day: 'Wed 1', time: '08:00', at: at('Wed', '08:00') })).toEqual({ ok: false, reason: 'bad_slot' });
    expect(await bk.moveBooking(m.accountId, first.id, { day: 'Fri 1', time: '08:00', at: at('Fri', '08:00') })).toEqual({ ok: true });
    await bk.setOpenHours(ex.accountId, []); expect(await open()).toEqual([]); expect(await ask('Fri 1', '08:00')).toEqual({ ok: false, reason: 'bad_slot' });
  });

  it('an expert who is not verified, or no such handle: not found (never a demo calendar)', async () => {
    const ex = await account('expert');
    await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [ex.handle]);
    expect(await bk.availability(ex.handle)).toEqual({ ok: false, reason: 'no_such_expert' });
    expect(await bk.availability('nobody_' + randomBytes(3).toString('hex'))).toEqual({ ok: false, reason: 'no_such_expert' });
  });

  it('what the screen sends back ("Fri 6", "14:00") books exactly the moment it showed', async () => {
    const m = await account('member'), ex = await account('expert');
    const r = await bk.availability(ex.handle);
    if (!r.ok) throw new Error('not ok');
    const day = r.days[2], slot = day.times.find((t) => !t.off)!;
    const b = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: day.dow + ' ' + day.d, time: slot.time });
    if (!b.ok) throw new Error('booking failed: ' + b.reason);
    const at = (await owner.query(`SELECT starts_at FROM operational.bookings WHERE id = $1`, [b.id])).rows[0].starts_at as Date;
    expect(at.toISOString()).toBe(slot.at);
  });
});
