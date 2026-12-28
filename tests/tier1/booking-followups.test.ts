import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F21 (Tier 1): moving and cancelling a booking, reminders, the rating, the two questions, the data copy. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 booking-followups SKIPPED: database not configured.');
const ALL = [true, true, true] as [boolean, boolean, boolean];

describe.skipIf(!HAVE_DB)('after a booking (Tier 1, F21)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), bk: typeof import('../../src/lib/server/bookings');
  let fu: typeof import('../../src/lib/server/booking-followups'), rights: typeof import('../../src/lib/server/rights');
  let owner: pg.Client;
  beforeAll(async () => {
    [id, auth, bk, fu, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/bookings'), import('../../src/lib/server/booking-followups'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  async function account(role: 'member' | 'expert') {
    const h = (role === 'expert' ? 'fux_' : 'fum_') + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role, acks: ALL, consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (role === 'expert') await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { handle: h, id: s.accountId };
  }
  const slot = (h: number) => { const t = new Date(Date.now() + h * 3_600_000 + 2 * 3_600_000); return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getUTCDay()], time: t.toISOString().slice(11, 16), at: new Date(Math.floor((Date.now() + h * 3_600_000) / 60_000) * 60_000).toISOString() }; };
  const ask = async (m: { id: string }, e: { handle: string }, h: number) => { const r = await bk.requestBooking(m.id, e.handle, { mode: 'Call', day: slot(h).day, time: slot(h).time }); expect(r.ok, JSON.stringify(r)).toBe(true); return (r as { id: string }).id; };
  const at = (b: string, when: string) => owner.query(`UPDATE operational.bookings SET starts_at = now() + $2::interval WHERE id = $1`, [b, when]);
  const row = async (b: string) => (await owner.query(`SELECT * FROM operational.bookings WHERE id = $1`, [b])).rows[0];
  const notes = async (a: string) => (await owner.query(`SELECT text, why, ref FROM operational.notifications WHERE account_id = $1 ORDER BY created_at`, [a])).rows;
  const done = async (m: { id: string }, e: { id: string; handle: string }) => { const b = await ask(m, e, 72); await bk.decideBooking(e.id, b, 'confirmed'); await at(b, '-' + (1 + Math.random() * 1000) + ' hours'); return b; };

  it('G78: more than 50 old sessions never push a coming one, or a request, off the professional\'s list', async () => {
    const m = await account('member'), e = await account('expert');
    const coming = await ask(m, e, 48); await bk.decideBooking(e.id, coming, 'confirmed');
    const asked = await ask(m, e, 72);
    await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status, created_at)
      SELECT $1, $2, 'Call', 'Mon', '10:00', now() - (n || ' days')::interval, 'confirmed', now() - (n + 5 || ' days')::interval FROM generate_series(2, 61) n`, [m.id, e.id]);
    const list = await bk.expertBookings(e.id);
    expect(list).toHaveLength(50);
    expect(list.slice(0, 2).map((b) => b.id)).toEqual([asked, coming]);
  });

  it('L1138, PR-22: another time is offered on his own request only, he answers the time he saw, and a yes confirms it', async () => {
    const m = await account('member'), m2 = await account('member'), e = await account('expert'), e2 = await account('expert');
    const b = await ask(m, e, 48), seen = slot(48).at, to = slot(72), no = (reason: string) => ({ ok: false, reason });
    expect(await bk.offerTime(e2.id, b, to, seen)).toEqual(no('not_yours_or_decided'));
    expect(await bk.offerTime(e.id, b, to, slot(24).at)).toEqual(no('moved'));
    expect(await bk.offerTime(e.id, b, { ...to, at: slot(96).at }, seen)).toEqual(no('bad_slot'));
    const other = await ask(m2, e, 72); expect(await bk.offerTime(e.id, b, to, seen)).toEqual(no('slot_taken')); await bk.cancelBooking(m2.id, other);
    expect(await bk.offerTime(e.id, b, to, seen)).toEqual({ ok: true }); expect(await bk.offerTime(e.id, b, to, seen)).toEqual({ ok: true });
    expect(await row(b)).toMatchObject({ status: 'requested', starts_at: new Date(seen), offer_at: new Date(to.at) });
    await expect.poll(async () => (await notes(m.id)).filter((n) => n.why === 'booking_offer').map((n) => n.ref)).toEqual([b]); // sent twice, told once
    expect((await bk.myBookings(m.id))[0].offered).toBe(true); expect((await rights.exportData(m.id) as { timeYouBooked: { otherTimeOffered: Date }[] }).timeYouBooked[0].otherTimeOffered).toEqual(new Date(to.at));

    expect(await bk.offerFor(m2.id, b)).toBeNull(); expect(await bk.answerOffer(m2.id, b, true, to.at)).toEqual(no('gone'));
    expect(await bk.answerOffer(m.id, b, true, slot(96).at)).toEqual(no('gone')); // the offer changed since he opened the page
    expect(await bk.answerOffer(m.id, b, false, to.at)).toEqual({ ok: true });
    expect(await row(b)).toMatchObject({ status: 'requested', starts_at: new Date(seen), offer_at: null, decided_at: null });

    await bk.offerTime(e.id, b, to, seen);
    const quick = await ask(m2, e, 72); expect(await bk.answerOffer(m.id, b, true, to.at)).toEqual(no('slot_taken')); expect((await row(b)).starts_at).toEqual(new Date(seen)); // somebody was first: he keeps his own request
    await bk.cancelBooking(m2.id, quick);
    expect(await bk.answerOffer(m.id, b, true, to.at)).toEqual({ ok: true });
    expect(await row(b)).toMatchObject({ status: 'confirmed', starts_at: new Date(to.at), day: to.day, time: to.time, offer_at: null });
    await expect.poll(async () => (await notes(e.id)).some((n) => n.text.startsWith(`${m.handle} said yes.`))).toBe(true);

    // PR-23 (L1142): a confirmed session can be moved with his yes, or called off
    expect(await bk.offerTime(e.id, b, slot(96), to.at)).toEqual({ ok: true }); expect(await row(b)).toMatchObject({ status: 'confirmed', starts_at: new Date(to.at) });
    expect(await bk.answerOffer(m.id, b, false, slot(96).at)).toEqual({ ok: true }); const kept = await row(b); expect(kept).toMatchObject({ status: 'confirmed', starts_at: new Date(to.at), offer_at: null }); expect(kept.decided_at).not.toBeNull();
    await expect.poll(async () => (await notes(e.id)).some((n) => n.text.includes('Your session is still'))).toBe(true);
    await owner.query(`UPDATE operational.bookings SET reminded_day_at = now() WHERE id = $1`, [b]); await bk.offerTime(e.id, b, slot(96), to.at);
    expect(await bk.answerOffer(m.id, b, true, slot(96).at)).toEqual({ ok: true }); expect(await row(b)).toMatchObject({ status: 'confirmed', starts_at: new Date(slot(96).at), reminded_day_at: null });
    await bk.offerTime(e.id, b, slot(100), slot(96).at);
    expect(await bk.callOff(e2.id, b, slot(96).at)).toEqual(no('not_yours_or_decided')); expect(await bk.callOff(e.id, b, to.at)).toEqual(no('not_yours_or_decided')); // not theirs; a time that is not the one they saw
    expect(await bk.callOff(e.id, b, slot(96).at)).toEqual({ ok: true }); expect(await row(b)).toMatchObject({ status: 'declined', offer_at: null });
    await expect.poll(async () => (await notes(m.id)).some((n) => n.why === 'booking' && n.text.includes('that session is off'))).toBe(true);
    expect(await bk.offerTime(e.id, b, slot(100), slot(96).at)).toEqual(no('not_yours_or_decided'));
    const waits = await ask(m, e, 120); expect(await bk.callOff(e.id, waits, slot(120).at)).toEqual(no('not_yours_or_decided')); await bk.cancelBooking(m.id, waits); // a request is declined, not called off

    const clears = async (h: number, act: (id: string) => Promise<unknown>) => { const x = await ask(m, e, h); await bk.offerTime(e.id, x, slot(h + 1), slot(h).at); expect((await row(x)).offer_at).not.toBeNull(); await act(x); expect((await row(x)).offer_at).toBeNull(); };
    await clears(50, (x) => bk.decideBooking(e.id, x, 'confirmed')); await clears(53, (x) => bk.decideBooking(e.id, x, 'declined'));
    await clears(56, (x) => bk.cancelBooking(m.id, x)); await clears(59, (x) => bk.moveBooking(m.id, x, slot(62)));
  });

  it('HP-28: a move keeps one booking, needs a new yes, tells the pro, and never costs him the old time', async () => {
    const m = await account('member'), m2 = await account('member'), e = await account('expert');
    const b = await ask(m, e, 48); await bk.decideBooking(e.id, b, 'confirmed');
    const held = await ask(m2, e, 72), before = await row(b);
    expect(await bk.moveBooking(m.id, b, slot(72))).toEqual({ ok: false, reason: 'slot_taken' });
    expect((await row(b))).toMatchObject({ status: 'confirmed', starts_at: before.starts_at });
    expect(await bk.moveBooking(m.id, b, slot(48))).toEqual({ ok: false, reason: 'same_time' });
    expect(await bk.moveBooking(m2.id, b, slot(96))).toEqual({ ok: false, reason: 'not_yours_or_done' });
    expect(await bk.moveBooking(m.id, b, { day: 'Someday', time: '10:00', at: slot(96).at })).toEqual({ ok: false, reason: 'bad_slot' });
    // a page left open: the same weekday, a week later, is not what he picked
    expect(await bk.moveBooking(m.id, b, { ...slot(96), at: new Date(Date.parse(slot(96).at) - 7 * 86_400_000).toISOString() })).toEqual({ ok: false, reason: 'bad_slot' });
    await owner.query(`UPDATE operational.bookings SET reminded_day_at = now() WHERE id = $1`, [b]);
    expect(await bk.moveBooking(m.id, b, slot(96))).toEqual({ ok: true });
    expect(await row(b)).toMatchObject({ status: 'requested', decided_at: null, reminded_day_at: null });
    // the pro still has the old time on his screen: neither answer counts until he has seen the new one
    const old = before.starts_at.toISOString(), now = (await bk.expertBookings(e.id)).find((x) => x.id === b)!.startsAt!;
    for (const d of ['confirmed', 'declined'] as const) expect(await bk.decideBooking(e.id, b, d, old)).toEqual({ ok: false, reason: 'moved' });
    expect((await row(b)).status).toBe('requested');
    expect(await bk.decideBooking(e.id, b, 'confirmed', now.toISOString())).toEqual({ ok: true });
    await expect.poll(async () => (await notes(e.id)).some((n) => n.text.startsWith(`${m.handle} moved his session.`) && n.why === 'booking_for_you')).toBe(true);
    await at(b, '10 minutes');
    expect(await bk.moveBooking(m.id, b, slot(120))).toEqual({ ok: false, reason: 'too_late' });
    await owner.query(`UPDATE operational.accounts SET expert_status = 'declined' WHERE id = $1`, [e.id]);
    expect(await bk.moveBooking(m2.id, held, slot(120))).toEqual({ ok: false, reason: 'no_such_expert' });
  });

  it('HP-28: a cancel tells the pro; once it started there is nothing to cancel; a passed time is never confirmed', async () => {
    const m = await account('member'), e = await account('expert');
    const b = await ask(m, e, 48);
    expect(await bk.cancelBooking(m.id, b)).toEqual({ ok: true });
    await expect.poll(async () => (await notes(e.id)).some((n) => n.text.startsWith(`${m.handle} cancelled:`))).toBe(true);
    const c = await ask(m, e, 48); await at(c, '-1 minute');
    expect(await bk.cancelBooking(m.id, c)).toEqual({ ok: false, reason: 'started' });
    expect(await bk.decideBooking(e.id, c, 'confirmed')).toEqual({ ok: false, reason: 'not_yours_or_decided' });
    expect(await bk.decideBooking(e.id, c, 'declined')).toEqual({ ok: true });
  });

  it('requests nobody answered in time do not stop him from asking again', async () => {
    const m = await account('member'), e = await account('expert');
    for (const h of [48, 72, 96]) await at(await ask(m, e, h), `-${h} hours`);
    await ask(m, e, 30);
  });

  it('HP-27: one neutral line each, only for what he asked, only when confirmed, once', async () => {
    const m = await account('member'), other = await account('member'), e = await account('expert');
    const b = await ask(m, e, 48);
    expect(await fu.setReminders(other.id, b, true, true)).toEqual({ ok: false, reason: 'not_yours_or_done' });
    expect(await fu.setReminders(m.id, b, true, false)).toEqual({ ok: true });
    const mine = async () => (await notes(m.id)).filter((n) => n.why === 'booking_reminder');
    await at(b, '23 hours'); await fu.sweepReminders(); expect(await mine()).toEqual([]); // not confirmed
    await bk.decideBooking(e.id, b, 'confirmed');
    await Promise.all([fu.sweepReminders(), fu.sweepReminders()]);
    expect(await mine()).toHaveLength(1);
    expect(JSON.stringify(await mine())).not.toContain(e.handle);
    await at(b, '30 minutes'); await fu.sweepReminders(); expect(await mine()).toHaveLength(1); // the hour one is off
    await fu.setReminders(m.id, b, true, true); await fu.sweepReminders(); expect(await mine()).toHaveLength(2);
    await at(b, '-1 minute'); expect(await fu.setReminders(m.id, b, false, false)).toEqual({ ok: false, reason: 'not_yours_or_done' });
  });

  it('HP-29: only his own confirmed session, after its time; staff see full tens only, never the pro', async () => {
    const e = await account('expert'), admin = await account('member');
    const men = await Promise.all(Array.from({ length: 11 }, () => account('member')));
    const early = await ask(men[0], e, 48); await bk.decideBooking(e.id, early, 'confirmed');
    expect(await fu.rate(men[0].id, early, 'good', [])).toEqual({ ok: false, reason: 'not_yet' });
    const ids: string[] = [];
    for (const m of men) ids.push(await done(m, e));
    expect(await fu.rate(men[1].id, ids[0], 'good', [])).toEqual({ ok: false, reason: 'not_yet' });
    const seen = async () => (await fu.sessionsDesk(admin.id)).ratings.find((r) => r.expert === e.handle);
    const day = () => owner.query(`UPDATE operational.booking_ratings SET captured_at = captured_at - interval '25 hours' WHERE expert_account_id = $1`, [e.id]);
    for (let i = 0; i < 9; i++) expect(await fu.rate(men[i].id, ids[i], 'good', ['listened', 'listened'])).toEqual({ ok: true });
    await fu.rate(men[0].id, await done(men[0], e), 'good', []); // the same man twice is one man
    await day(); await fu.closeGroups(); expect(await seen()).toBeUndefined();
    await fu.rate(men[9].id, ids[9], 'okay', []);
    expect(await fu.bookedPros(men[0].id)).toEqual([e.handle]);
    await fu.closeGroups(); expect(await seen()).toBeUndefined(); // ten men, but one of them may still change his mind today
    await day(); await fu.rate(men[9].id, ids[9], 'good', []); await fu.rate(men[9].id, ids[9], 'okay', []); await fu.closeGroups(); expect(await seen()).toBeUndefined(); // changing it starts his day again
    await day(); await Promise.all([fu.closeGroups(), fu.closeGroups()]); await fu.closeGroups();
    const ten = { expert: e.handle, n: 10, good: 9, okay: 1, notGood: 0, chips: { listened: 8 } };
    expect(await seen()).toEqual(ten);
    // a new answer, a changed one, one taken back, a second one from a counted man and a deleted account: no number moves
    await fu.rate(men[10].id, ids[10], 'not_good', []); await fu.rate(men[9].id, ids[9], 'not_good', ['clear']); await fu.rate(men[1].id, ids[1], null, []);
    await fu.rate(men[2].id, await done(men[2], e), 'not_good', []);
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [men[3].id]);
    // taken back after it was counted, then answered again: still one man, never in the next ten
    await fu.rate(men[1].id, ids[1], 'good', []); expect((await owner.query(`SELECT counted, rating FROM operational.booking_ratings WHERE booking_id = $1`, [ids[1]])).rows).toEqual([{ counted: true, rating: 'good' }]);
    await day(); await fu.closeGroups(); expect(await seen()).toEqual(ten);
    expect(JSON.stringify(await bk.expertBookings(e.id))).not.toMatch(/not_good|rating/);
    expect((await bk.myBookings(men[10].id))[0]).toMatchObject({ rating: 'not_good' });
    expect(await fu.rate(men[10].id, ids[10], null, [])).toEqual({ ok: true });
    expect((await bk.myBookings(men[10].id))[0]).toMatchObject({ rating: null, chips: [] });
  });

  it('HP-31: once, only after a confirmed booking, and the answer carries no man, booking or time', async () => {
    const m = await account('member'), e = await account('expert'), admin = await account('member');
    const answers = async () => (await owner.query(`SELECT * FROM analytics.first_answers`)).rows;
    const n = (await answers()).length, b = await ask(m, e, 48);
    expect((await bk.myBookings(m.id))[0].askFirst).toBe(false);
    expect(await fu.firstQuestions(m.id, { first: true, stopped: 'cost' })).toEqual({ ok: false, reason: 'not_now' });
    await bk.decideBooking(e.id, b, 'confirmed');
    expect((await bk.myBookings(m.id))[0].askFirst).toBe(true);
    const both = await Promise.all([fu.firstQuestions(m.id, { first: true, stopped: 'cost' }), fu.firstQuestions(m.id, { first: true, stopped: 'cost' })]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    const now = await answers(); expect(now).toHaveLength(n + 1);
    expect(Object.keys(now[0]).sort()).toEqual(['derived_from', 'first', 'id', 'pipeline_version', 'source', 'stopped']); // no time, no man, no booking
    const mark = (await owner.query(`SELECT captured_at FROM operational.asked_once WHERE account_id = $1`, [m.id])).rows[0].captured_at as Date;
    expect(mark.getUTCDate()).toBe(1); // the month only
    // asked once, also when the professional's account and that booking are gone
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [e.id]);
    const e2 = await account('expert'), b2 = await ask(m, e2, 60); await bk.decideBooking(e2.id, b2, 'confirmed');
    expect((await bk.myBookings(m.id))[0].askFirst).toBe(false);
    const s = await account('member'), c = await ask(s, e2, 50); await bk.decideBooking(e2.id, c, 'confirmed');
    expect(await fu.firstQuestions(s.id, null)).toEqual({ ok: true });
    expect(await answers()).toHaveLength(n + 1); // skipped: nothing kept
    // staff see closed tens only
    for (let i = 0; i < 10; i++) await owner.query(`INSERT INTO analytics.first_answers (first) VALUES (true)`);
    await fu.closeGroups(); const first = (await fu.sessionsDesk(admin.id)).first!;
    expect(first.n % 10).toBe(0); expect(first.n).toBeGreaterThan(0); expect(first.n).toBeLessThanOrEqual((await answers()).length);
  });

  it('HP-27: confirmed less than 20 hours before still gets its line', async () => {
    const m = await account('member'), e = await account('expert'), b = await ask(m, e, 48);
    await fu.setReminders(m.id, b, true, false); await at(b, '18 hours'); await bk.decideBooking(e.id, b, 'confirmed'); await fu.sweepReminders();
    expect((await notes(m.id)).filter((x) => x.why === 'booking_reminder')).toHaveLength(1);
  });

  it('s24: deleting his account takes his bookings, answers and marks, and his name out of the professional\'s notices', async () => {
    const m = await account('member'), e = await account('expert'), b = await done(m, e);
    await fu.rate(m.id, b, 'good', []); await fu.firstQuestions(m.id, null);
    const c = await ask(m, e, 50); await bk.cancelBooking(m.id, c);
    await expect.poll(async () => JSON.stringify(await notes(e.id)).includes(`${m.handle} cancelled`)).toBe(true);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [m.id]);
    await expect.poll(async () => { await rights.purgeDueDeletions(); return (await owner.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [m.id])).rowCount; }).toBe(0);
    expect(JSON.stringify(await notes(e.id))).not.toContain(m.handle);
    for (const t of ['bookings WHERE member_account_id', 'booking_ratings WHERE account_id', 'asked_once WHERE account_id']) expect((await owner.query(`SELECT 1 FROM operational.${t} = $1`, [m.id])).rowCount).toBe(0);
  });

  it('48 hours without an answer reaches the admin, without saying which man; his data copy has his sessions', async () => {
    const m = await account('member'), e = await account('expert'), b = await ask(m, e, 100);
    const mine = async () => (await fu.sessionsDesk(e.id)).waiting.filter((w) => w.expert === e.handle);
    expect(await mine()).toEqual([]);
    await owner.query(`UPDATE operational.bookings SET created_at = now() - interval '49 hours' WHERE id = $1`, [b]);
    expect(await mine()).toMatchObject([{ expert: e.handle, hours: 49 }]);
    expect(JSON.stringify(await mine())).not.toMatch(new RegExp(`${m.handle}|${b}`));
    expect(await fu.sessionsWaiting()).toBeGreaterThan(0);
    const copy = await rights.exportData(m.id) as unknown as { timeYouBooked: object[] };
    expect(copy.timeYouBooked).toMatchObject([{ professional: e.handle, status: 'requested', mode: 'Call' }]);
  });
});
