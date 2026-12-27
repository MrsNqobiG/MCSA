import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F340 (Tier 1; N45): the hours a professional opens are the only ones a man can ask for or move to. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 expert-hours SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];
const DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

describe.skipIf(!HAVE_DB)("the professional's weekly hours (Tier 1, F340)", () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), bk: typeof import('../../src/lib/server/bookings'), hr: typeof import('../../src/lib/server/expert-hours');
  let owner: pg.Client;
  beforeAll(async () => {
    [id, auth, bk, hr] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/bookings'), import('../../src/lib/server/expert-hours')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  async function account(role: 'member' | 'expert', status = 'verified') {
    const h = (role === 'expert' ? 'hrx_' : 'hrm_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (role === 'expert') {
      await owner.query(`UPDATE operational.accounts SET expert_status = $2 WHERE id = $1`, [s.accountId, status]);
      await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3–5', '{English}')`, [s.accountId]);
    }
    return { handle: h, id: s.accountId };
  }
  const every = () => hr.WEEK.flatMap((d) => bk.BOOK_TIMES.map((t) => `${d} ${t}`));
  /** two days on, in South African time: always past the lead time */
  const soon = () => { const t = new Date(Date.now() + 2 * 86_400_000 + 2 * 3_600_000); return DOW[t.getUTCDay()]; };
  const day = (d: string) => d[0].toUpperCase() + d.slice(1);
  const offered = async (h: string, d: string) => { const r = await bk.availability(h); if (!r.ok) throw new Error('not ok'); return r.days.find((x) => x.dow.toLowerCase() === d)!.times; };

  it('until he says otherwise every hour is open; what he closes is not offered, not booked and not moved to; opened again, it is', async () => {
    const e = await account('expert'), m = await account('member'), d = soon();
    expect((await offered(e.handle, d)).every((t) => !t.off)).toBe(true);
    expect(await hr.saveHours(e.id, every().filter((c) => c !== `${d} 10:00`), bk.BOOK_TIMES)).toEqual({ ok: true, open: 41 });
    expect((await offered(e.handle, d)).filter((t) => t.off).map((t) => t.time)).toEqual(['10:00']);
    expect(await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: day(d), time: '10:00' })).toEqual({ ok: false, reason: 'not_open' });
    const b = await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: day(d), time: '12:00' }); expect(b.ok).toBe(true); const bid = (b as { id: string }).id;
    const to = { day: day(d), time: '10:00', at: bk.nextSlot(d, '10:00')!.toISOString() };
    expect(await bk.moveBooking(m.id, bid, to)).toEqual({ ok: false, reason: 'not_open' });
    expect((await owner.query(`SELECT time, status FROM operational.bookings WHERE id = $1`, [bid])).rows[0]).toEqual({ time: '12:00', status: 'requested' });
    await hr.saveHours(e.id, every(), bk.BOOK_TIMES); expect(await bk.moveBooking(m.id, bid, to)).toEqual({ ok: true });
  });

  it('what is agreed or asked for stays when he closes that hour; another man can\'t have it; only his own week changes', async () => {
    const e = await account('expert'), other = await account('expert'), m = await account('member'), d = soon();
    const b = await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: day(d), time: '14:00' }); expect(b.ok).toBe(true);
    expect(await hr.saveHours(e.id, [], bk.BOOK_TIMES)).toEqual({ ok: true, open: 0 });
    expect(await bk.decideBooking(e.id, (b as { id: string }).id, 'confirmed')).toEqual({ ok: true });
    const r = await bk.availability(e.handle); expect(r.ok && r.days.every((x) => x.times.every((t) => t.off))).toBe(true);
    expect((await offered(other.handle, d)).every((t) => !t.off)).toBe(true);
  });

  it('a paused professional is "gone", not "closed"; an unchecked one can\'t set hours; made-up hours are left out; the log and his copy hold it', async () => {
    const e = await account('expert'), m = await account('member'), d = soon(), waiting = await account('expert', 'pending');
    expect(await hr.saveHours(waiting.id, [], bk.BOOK_TIMES)).toEqual({ ok: false, reason: 'not_verified' }); expect(await hr.closedTimes(waiting.id)).toEqual([]);
    expect(await hr.closedTimes(m.id)).toBeNull();
    const b = await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: day(d), time: '12:00' });
    await hr.saveHours(e.id, [...every().filter((c) => c !== `${d} 10:00`), 'mon 03:00', "x'); DROP"], bk.BOOK_TIMES); expect(await hr.closedTimes(e.id)).toEqual([`${d} 10:00`]);
    await (await import('../../src/lib/server/expert-pause')).pause(e.id);
    expect(await bk.moveBooking(m.id, (b as { id: string }).id, { day: day(d), time: '10:00', at: bk.nextSlot(d, '10:00')!.toISOString() })).toEqual({ ok: false, reason: 'no_such_expert' });
    expect((await owner.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'expert.hours_saved'`, [e.id])).rows[0].n).toBe(1);
    expect(JSON.stringify(await (await import('../../src/lib/server/rights')).exportData(e.id))).toContain(`"hoursYouClosed":["${d} 10:00"]`);
    await expect(owner.query(`UPDATE operational.expert_profiles SET closed_times = '{someday}' WHERE account_id = $1`, [e.id])).rejects.toThrow();
  });
});
