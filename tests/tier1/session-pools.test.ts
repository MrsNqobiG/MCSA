// F384 (HP-24, HP-25, SP-04): who pays for a session, what is left, and the list. Real database.
import { describe, it, expect, afterAll, beforeEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import course from '../../config/session-course.v0.json';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 session-pools SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F384: who pays for a session', async () => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await db.connect();
  const wipe = async () => { await db.query('DELETE FROM operational.session_waits'); await db.query('DELETE FROM operational.booking_funding'); await db.query('DELETE FROM operational.general_pool'); await db.query('DELETE FROM operational.sponsors'); };
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await db.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const { availability, requestBooking, cancelBooking, decideBooking, myBookings, expertBookingsWithMembers } = await import('../../src/lib/server/bookings');
  const { bookingsExport } = await import('../../src/lib/server/booking-followups');
  const p = await import('../../src/lib/server/session-pools');
  const s = await import('../../src/lib/server/sponsor-codes');
  const person = async (role: 'member' | 'expert' = 'member') => {
    const handle = 'sp_' + randomBytes(5).toString('hex'), r = await signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    if (role === 'expert') await db.query("UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1", [r.accountId]);
    return { id: r.accountId, handle };
  };
  /** the next free time of a professional, booked through the app's own code */
  const book = async (me: string, pro: string) => {
    const a = await availability(pro, new Date(), me); if (!a.ok) throw new Error('no times');
    const d = a.days.find((x) => x.times.some((t) => !t.off))!, t = d.times.find((x) => !x.off)!;
    return requestBooking(me, pro, { mode: 'Call', day: `${d.dow} ${d.d}`, time: t.time });
  };
  const day = (n: number) => new Date(Date.now() + 2 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  const join = async (admin: string, men: string[], sessions: number, per: number, to = day(365)) => {
    const r = await s.addSponsor(admin, 'Synthetic Works', per, sessions, day(-1), to); if (!r.ok) throw new Error('not added');
    const c = await s.issueCode(admin, r.id, 30); if (!c.ok) throw new Error('no code');
    for (const m of men) expect((await s.enterCode(m, c.code)).ok).toBe(true);
    return r.id;
  };
  const leftIn = async (id: string | null) => (await p.poolNow(db as never, id))?.left ?? null;
  const payers = async (me: string) => (await myBookings(me)).map((b: { paidBy: string | null }) => b.paidBy);

  it('with no pool set up nobody is refused, and nothing is said to be paid for', async () => {
    const [m, pro] = [await person(), await person('expert')];
    for (let i = 0; i < 3; i++) expect((await book(m.id, pro.handle)).ok).toBe(true);
    expect(await payers(m.id)).toEqual([null, null, null]);
    expect(await p.mySessions(m.id)).toEqual({ sponsor: null, general: null, waiting: null, canBook: true, canWait: false });
    expect(await p.joinWait(m.id)).toBe(false);
  });

  it('his sponsor pays first, then the general pool; a cancelled or declined session goes back', async () => {
    const [admin, m, pro] = [await person(), await person(), await person('expert')], id = await join(admin.id, [m.id], 5, 1);
    await p.setGeneral(admin.id, 1, 2);
    const one = await book(m.id, pro.handle), two = await book(m.id, pro.handle); if (!one.ok || !two.ok) throw new Error('refused');
    expect((await payers(m.id)).sort()).toEqual(['', 'Synthetic Works']);
    expect([await leftIn(id), await leftIn(null)]).toEqual([4, 0]);
    expect(await book(m.id, pro.handle)).toMatchObject({ ok: false, reason: 'no_sessions' });
    expect((await cancelBooking(m.id, two.id)).ok).toBe(true);
    expect(await leftIn(null)).toBe(1);
    expect((await decideBooking(pro.id, one.id, 'declined')).ok).toBe(true);
    expect(await leftIn(id)).toBe(5);
    expect((await p.mySessions(m.id)).sponsor).toEqual({ name: 'Synthetic Works', per: 1, used: 0, kept: 0, out: false });
  });

  it('the professional and the desk never see who pays, and the desk counts in tens', async () => {
    const [admin, m, pro] = [await person(), await person(), await person('expert')]; await join(admin.id, [m.id], 30, 4);
    expect((await book(m.id, pro.handle)).ok).toBe(true);
    expect(JSON.stringify(await expertBookingsWithMembers(pro.id))).not.toMatch(/Synthetic Works|paidBy/);
    const desk = (await s.sponsorDesk()).sponsors[0]; expect(desk).toMatchObject({ sessionsSet: 30, left: 'At least 20 left.' });
    expect(Object.keys(desk)).not.toContain('sessionsLeft');
    expect([0, 1, 9, 10, 19, 40].map(p.about)).toEqual(['None left.', 'Fewer than 10 left.', 'Fewer than 10 left.', 'At least 10 left.', 'At least 10 left.', 'At least 40 left.']);
    expect((await bookingsExport(m.id))[0]).toMatchObject({ paidBy: 'Synthetic Works' });
  });

  it('a session after the contract\'s last day is not the sponsor\'s', async () => {
    const [admin, m] = [await person(), await person()], id = await join(admin.id, [m.id], 5, 4, day(2));
    expect(await p.payerFor(db as never, m.id, new Date(Date.now() + 86_400_000))).toEqual({ from: 'sponsor', sponsorId: id });
    expect(await p.payerFor(db as never, m.id, new Date(Date.now() + 5 * 86_400_000))).toEqual({ from: 'nobody' });
  });

  it('the last session goes once when several men book at the same moment', async () => {
    const admin = await person(), men = await Promise.all([1, 2, 3, 4].map(() => person())), pros = await Promise.all(men.map(() => person('expert')));
    await p.setGeneral(admin.id, 1, 5);
    const r = await Promise.all(men.map((m, i) => book(m.id, pros[i].handle)));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(r.filter((x) => !x.ok && x.reason === 'no_sessions')).toHaveLength(3);
    expect((await db.query('SELECT count(*)::int AS n FROM operational.booking_funding')).rows[0].n).toBe(1);
  });

  it('his number for the year is his own, and it is not a reason to wait on the list', async () => {
    const [admin, m, pro] = [await person(), await person(), await person('expert')]; await p.setGeneral(admin.id, 50, 1);
    const a = await availability(pro.handle, new Date(), m.id); if (!a.ok) throw new Error('no times');
    expect((await book(m.id, pro.handle)).ok).toBe(true);
    const at = (await db.query('SELECT starts_at FROM operational.bookings WHERE member_account_id = $1', [m.id])).rows[0].starts_at as Date;
    expect(await p.payerFor(db as never, m.id, at)).toEqual({ from: 'refused', why: 'year_used' });
    expect(await p.payerFor(db as never, m.id, new Date(at.getTime() + 366 * 86_400_000))).toEqual({ from: 'general' });
    expect(await p.mySessions(m.id, at)).toMatchObject({ canBook: false, canWait: false }); expect(await p.joinWait(m.id, at)).toBe(false);
    expect([p.yearOf(new Date('2026-12-31T21:59:00Z')), p.yearOf(new Date('2026-12-31T22:01:00Z'))]).toEqual([2026, 2027]);
  });

  it('F385: a man who has started keeps the rest of his course: new men can\'t take it, and it is let go a while after his last session', async () => {
    const [admin, him, other, pro, two] = [await person(), await person(), await person(), await person('expert'), await person('expert')]; await p.setGeneral(admin.id, 4, 4);
    const one = await book(him.id, pro.handle); if (!one.ok) throw new Error('refused');
    expect(await p.poolNow(db as never, null, him.id)).toEqual({ left: 3, kept: 0, mine: 0 }); // asked for, not started
    expect((await decideBooking(pro.id, one.id, 'confirmed')).ok).toBe(true);
    expect(await p.poolNow(db as never, null, him.id)).toEqual({ left: 3, kept: 3, mine: 3 }); // four a man at most, though the course is longer
    expect(await p.poolNow(db as never, null, other.id)).toEqual({ left: 3, kept: 3, mine: 0 });
    expect(await book(other.id, two.handle)).toMatchObject({ ok: false, reason: 'no_sessions' }); expect(await p.joinWait(other.id)).toBe(true); expect(await p.sweepWaits()).toBe(0);
    expect((await p.mySessions(him.id)).general).toMatchObject({ kept: 3, out: false }); expect((await p.generalDesk())!.kept).toBe('Fewer than 10 of them are kept for men who have started.');
    expect((await book(him.id, pro.handle)).ok).toBe(true);
    await db.query(`UPDATE operational.bookings SET starts_at = now() - make_interval(days => $2) WHERE id = $1`, [one.id, course.holdDays + 1]); await db.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE member_account_id = $1 AND id <> $2`, [him.id, one.id]);
    expect(await p.poolNow(db as never, null, him.id)).toEqual({ left: 3, kept: 0, mine: 0 }); expect(await p.sweepWaits()).toBe(1); expect((await book(other.id, two.handle)).ok).toBe(true);
  });

  it('the list: the longest wait is told first, as many as there are sessions; he leaves it when he books or after 7 days', async () => {
    const [admin, a, b, c, pro] = [await person(), await person(), await person(), await person(), await person('expert')]; await p.setGeneral(admin.id, 0, 3);
    for (const [i, m] of [a, b, c].entries()) { expect(await p.joinWait(m.id)).toBe(true); expect(await p.joinWait(m.id)).toBe(true); await db.query(`UPDATE operational.session_waits SET captured_at = now() - make_interval(hours => $2) WHERE account_id = $1`, [m.id, 9 - i]); }
    expect(await p.sweepWaits()).toBe(0);
    expect((await p.generalDesk())!.waiting).toBe('Fewer than 10 men are');
    await p.setGeneral(admin.id, 2, 3); expect(await p.sweepWaits()).toBe(2); expect(await p.sweepWaits()).toBe(0);
    const told = async (id: string) => (await db.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1 AND why = 'free_session'`, [id])).rows[0].n;
    await expect.poll(async () => [await told(a.id), await told(b.id), await told(c.id)]).toEqual([1, 1, 0]);
    expect((await book(a.id, pro.handle)).ok).toBe(true); expect((await p.mySessions(a.id)).waiting).toBeNull();
    await db.query(`UPDATE operational.session_waits SET told_at = now() - interval '8 days' WHERE account_id = $1`, [b.id]);
    expect(await p.sweepWaits()).toBe(1); await expect.poll(() => told(c.id)).toBe(1); expect(await p.waitExport(b.id)).toBeNull();
  });

  it('a man who deletes his account: a session he had stays counted with no man on it, one he cancelled does not', async () => {
    const [admin, m, pro] = [await person(), await person(), await person('expert')]; await p.setGeneral(admin.id, 5, 5);
    const one = await book(m.id, pro.handle), two = await book(m.id, pro.handle); if (!one.ok || !two.ok) throw new Error('refused');
    await cancelBooking(m.id, two.id); await db.query('DELETE FROM operational.accounts WHERE id = $1', [m.id]);
    expect((await db.query('SELECT booking_id, sponsor_id FROM operational.booking_funding')).rows).toEqual([{ booking_id: null, sponsor_id: null }]);
    expect(await leftIn(null)).toBe(4);
  });

  it('the log says a man joined the list, never who', async () => {
    const [admin, m] = [await person(), await person()], au = new pg.Client({ connectionString: process.env.PG_URL_AUDIT }); await au.connect();
    try {
      const last = (await au.query('SELECT coalesce(max(id), 0) AS n FROM audit.log')).rows[0].n;
      await p.setGeneral(admin.id, 0, 3); await p.joinWait(m.id); await p.leaveWait(m.id);
      expect((await au.query(`SELECT actor, event_type, meta::text AS d FROM audit.log WHERE id > $1 AND event_type LIKE 'session.wait%' ORDER BY id`, [last])).rows).toEqual([{ actor: 'system', event_type: 'session.wait_joined', d: '{}' }, { actor: 'system', event_type: 'session.wait_left', d: '{}' }]);
    } finally { await au.end(); }
  });

  it('HP-25, the page itself: used up, on the list, off it, and what it says when a session comes free', async () => {
    const [admin, m] = [await person(), await person()]; await p.setGeneral(admin.id, 0, 3);
    const page = await import('../../src/routes/bookings/sessions/+page.server'), { render } = await import('svelte/server'), View = (await import('../../src/routes/bookings/sessions/+page.svelte')).default;
    const locals = { session: { accountId: m.id } }, shown = async (q = '') => { const data = await page.load({ locals, url: new URL('http://x/bookings/sessions' + q), setHeaders: () => {} } as never); return render(View as never, { props: { data, form: null } as never }).body.replace(/<!--.*?-->/g, ''); };
    const press = async (a: 'wait' | 'leave') => { try { return await page.actions[a]({ locals, url: new URL('http://x/bookings/sessions') } as never); } catch (e) { return (e as { location: string }).location; } };
    const year = p.yearOf(new Date());
    expect(await shown(`?for=${year}`)).toMatch(/That session was not booked\.[\s\S]*The free sessions are used up for now[\s\S]*Join the list[\s\S]*href="\/directory"[\s\S]*href="\/ask-expert"[\s\S]*href="\/help"/);
    expect(await press('wait')).toBe('/bookings/sessions?done=on'); expect(await shown('?done=on')).toMatch(/You are on the list\.[\s\S]*Leave the list/);
    await p.setGeneral(admin.id, 1, 3); expect(await p.sweepWaits()).toBe(1);
    const open = await shown(); expect(open).toMatch(/A free session is open\. It is not held for you[\s\S]*Book a session/); expect(open).not.toContain('used up');
    expect(await press('leave')).toBe('/bookings/sessions?done=off'); expect((await p.mySessions(m.id)).waiting).toBeNull();
    expect(await press('wait')).toMatchObject({ status: 409 });
  });
});
