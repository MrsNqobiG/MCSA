import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M3.6/M3.7 (Tier 1) — bookings and the on-call switch. Real database. Only a VERIFIED expert
 * can be booked; only the expert named on a booking decides it; a member cannot; the on-call
 * switch is the expert's own, verified only, and audited with ids only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 bookings SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('bookings and on-call (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let bk: typeof import('../../src/lib/server/bookings');
  let owner: pg.Client, au: pg.Pool;
  const handle = (p: string) => p + randomBytes(4).toString('hex');

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    bk = await import('../../src/lib/server/bookings');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await owner.end(); await au.end(); };
  });

  async function account(role: 'member' | 'expert', verified = false) {
    const h = handle(role === 'expert' ? 'bkx_' : 'bkm_');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (verified) await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, accountId: s.accountId };
  }

  it('only a verified expert can be booked; the right expert decides; a member cannot', async () => {
    const m = await account('member');
    const pending = await account('expert', false);
    const ex = await account('expert', true);
    const other = await account('expert', true);
    expect(await bk.requestBooking(m.accountId, pending.handle, { mode: 'Call', day: 'Thu 18', time: '10:00' })).toEqual({ ok: false, reason: 'no_such_expert' });
    expect(await bk.requestBooking(m.accountId, 'nobody_' + m.handle, { mode: 'Call', day: 'Thu 18', time: '10:00' })).toEqual({ ok: false, reason: 'no_such_expert' });
    expect(await bk.requestBooking(m.accountId, ex.handle, { mode: 'Rocket' as never, day: 'Thu 18', time: '10:00' })).toEqual({ ok: false, reason: 'bad_mode' });
    const r = await bk.requestBooking(m.accountId, ex.handle.toUpperCase(), { mode: 'Call', day: 'Thu 18', time: '10:00' });
    expect(r.ok).toBe(true);
    const bid = (r as { id: string }).id;
    expect((await bk.myBookings(m.accountId))[0]).toMatchObject({ id: bid, expertHandle: ex.handle, status: 'requested', mode: 'Call' });
    expect((await bk.expertBookings(ex.accountId))[0]).toMatchObject({ id: bid, memberHandle: m.handle, status: 'requested' });
    expect(await bk.expertBookings(other.accountId)).toEqual([]);
    expect(await bk.decideBooking(other.accountId, bid, 'confirmed')).toEqual({ ok: false, reason: 'not_yours_or_decided' });
    expect(await bk.decideBooking(m.accountId, bid, 'confirmed')).toEqual({ ok: false, reason: 'not_yours_or_decided' });
    expect(await bk.decideBooking(ex.accountId, bid, 'confirmed')).toEqual({ ok: true });
    expect(await bk.decideBooking(ex.accountId, bid, 'declined')).toEqual({ ok: false, reason: 'not_yours_or_decided' }); // decided once
    expect((await bk.myBookings(m.accountId))[0].status).toBe('confirmed');
    expect(await bk.cancelBooking(m.accountId, bid)).toEqual({ ok: true });
    const ev = (await au.query(`SELECT event_type, meta FROM audit.log WHERE meta->>'bookingId' = $1 ORDER BY id`, [bid])).rows;
    expect(ev.map((e) => e.event_type)).toEqual(['booking.requested', 'booking.confirmed', 'booking.cancelled']);
    expect(JSON.stringify(ev)).not.toMatch(/Thu 18|10:00|Call/); // ids only
  });

  it('G70: the professional is told when a man cancels, once, and only by handle, day and time', async () => {
    const m = await account('member'), ex = await account('expert', true);
    const r = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Call', day: 'Thu 18', time: '12:00' });
    const bid = (r as { id: string }).id;
    await bk.cancelBooking(m.accountId, bid);
    await bk.cancelBooking(m.accountId, bid); // a second tap changes nothing and says nothing
    const told = async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND ref = $2 AND text LIKE '%cancelled%'`, [ex.accountId, bid])).rows.map((x) => x.text);
    await expect.poll(told).toEqual([`${m.handle} cancelled: Thu 18, 12:00.`]);
  });

  it('at most three open requests per member', async () => {
    const m = await account('member');
    const ex = await account('expert', true);
    // L97: three DIFFERENT moments (one moment twice is now a clash — tests/tier1/booking-times.test.ts)
    for (const time of ['08:00', '10:00', '14:00']) expect((await bk.requestBooking(m.accountId, ex.handle, { mode: 'Text', day: 'Mon 15', time })).ok).toBe(true);
    expect(await bk.requestBooking(m.accountId, ex.handle, { mode: 'Text', day: 'Mon 15', time: '18:00' })).toEqual({ ok: false, reason: 'too_many_open' });
  });

  it('the on-call switch: verified experts only, their own row, audited', async () => {
    const pending = await account('expert', false);
    const ex = await account('expert', true);
    expect(await bk.setOnCall(pending.accountId, true)).toEqual({ ok: false, reason: 'not_verified' });
    expect(await bk.onCallState(ex.accountId)).toBeNull();
    expect(await bk.setOnCall(ex.accountId, true)).toEqual({ ok: true, active: true, isBackup: false });
    expect(await bk.onCallState(ex.accountId)).toEqual({ active: true, isBackup: false });
    expect(await bk.setOnCall(ex.accountId, false)).toEqual({ ok: true, active: false, isBackup: false });
    const ev = (await au.query(`SELECT event_type FROM audit.log WHERE actor = $1 AND event_type LIKE 'oncall.%' ORDER BY id`, [ex.accountId])).rows.map((r) => r.event_type);
    expect(ev).toEqual(['oncall.on', 'oncall.off']);
  });
});
