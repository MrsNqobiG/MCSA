import { dropIdle } from './staff-idle';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { bookable, openToMen } from './expert-pause';
import { closedTimes, openThen } from './expert-hours';
import { takesHim } from './case-cap';
import { payerFor, takeSession, yearOf } from './session-pools';
import timeCfg from '../../../config/bookings.v0.json';

/**
 * M3.6/M3.7 — bookings and the on-call switch. OPERATIONAL store only. A booking is two account
 * ids and a slot; nothing about why he wants to talk is stored (the presenting issue is
 * Data-Lifecycle type 7 and is not collected here). Only a VERIFIED expert can be booked; only the
 * expert named on a booking can decide it; audit entries carry ids only.
 */
export const MODES = ['Call', 'Video', 'Text'] as const;

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/**
 * L97 — the SERVER's clock decides when a booking is (pre-mortem B11): the screen's weekday ("Thu 18" — the number is
 * the design's sample date and is ignored) and time ("10:00") become the next such moment in South African time that is
 * at least config leadMinutes away. The phone's clock is never asked. Returns null for anything it cannot read —
 * never a guess.
 */
export function nextSlot(day: string, time: string, now: Date = new Date()): Date | null {
  const dow = WEEKDAYS.indexOf(String(day).trim().slice(0, 3).toLowerCase());
  const m = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(String(time).trim());
  if (dow < 0 || !m) return null;
  const off = timeCfg.utcOffsetMinutes * 60_000;
  const local = new Date(now.getTime() + off); // the wall clock in South Africa, read through the UTC getters
  const earliest = now.getTime() + timeCfg.leadMinutes * 60_000;
  for (let d = 0; d <= 7; d++) {
    const c = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + d, Number(m[1]), Number(m[2])));
    if (c.getUTCDay() !== dow) continue;
    const at = c.getTime() - off;
    if (at >= earliest) return new Date(at);
  }
  return null;
}
export type Mode = (typeof MODES)[number];

export async function requestBooking(memberId: string, expertHandle: string, slot: { mode: Mode; day: string; time: string })
  : Promise<{ ok: true; id: string; expertHandle: string } | { ok: false; reason: string; year?: number }> {
  if (!(MODES as readonly string[]).includes(slot.mode)) return { ok: false, reason: 'bad_mode' };
  const startsAt = nextSlot(slot.day, slot.time);
  if (!startsAt) return { ok: false, reason: 'bad_slot' };
  const op = getPool('operational');
  const ex = (await op.query(`SELECT id, handle FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL AND ${openToMen('accounts.id')}`, [expertHandle])).rows[0];
  if (!ex) return { ok: false, reason: 'no_such_expert' };
  if (ex.id === memberId) return { ok: false, reason: 'self' };
  if ((await op.query('SELECT 1 FROM operational.expert_profiles WHERE account_id = $1 AND NOT ($2 = ANY(session_modes))', [ex.id, slot.mode])).rowCount) return { ok: false, reason: 'bad_mode' }; // F167: he doesn't hold sessions that way
  if (!(await takesHim(ex.id, memberId))) return { ok: false, reason: 'not_open' }; // F343: he has as many men in hand as he may
  // L809: counted and saved in one go, one request at a time per man, so taps at the same moment cannot pass the limit together
  let rows: { id: string }[];
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('booking:' || $1::text))`, [memberId]);
    // F21: one nobody answered in time no longer blocks him
    const open = (await client.query(`SELECT count(*)::int n FROM operational.bookings WHERE member_account_id = $1 AND status = 'requested' AND (starts_at IS NULL OR starts_at > now())`, [memberId])).rows[0].n;
    if (open >= 3) { await client.query('ROLLBACK'); return { ok: false, reason: 'too_many_open' }; }
    const payer = await payerFor(client, memberId, startsAt); // F384: only when a general pool is set up can this refuse him
    if (payer.from === 'refused') { await client.query('ROLLBACK'); return { ok: false, reason: 'no_sessions', year: yearOf(startsAt) }; }
    // L97: the unique indexes are the double-booking guard — two requests for one moment cannot both land, even at once
    ({ rows } = await client.query(
      `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at) SELECT $1, $2, $3, $4, $5, $6 WHERE ${openThen('$2', '$6::timestamptz')} RETURNING id`,
      [memberId, ex.id, slot.mode, slot.day.slice(0, 12), slot.time.slice(0, 8), startsAt]));
    if (rows.length) await takeSession(client, memberId, rows[0].id, payer);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  } finally { client.release(); }
  if (!rows.length) return { ok: false, reason: 'not_open' }; // F340: he closed that hour while the man was choosing
  await auditEvent(memberId, 'booking.requested', { bookingId: rows[0].id, expertId: ex.id });
  const who = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [memberId])).rows[0];
  void notify(ex.id, 'Mentions', lines.bookingRequested(who?.handle ?? 'A member', slot.day, slot.time), rows[0].id, 'booking_for_you');
  return { ok: true, id: rows[0].id, expertHandle: ex.handle };
}

/** L809: still to come, or begun within the last hour. The lists are cut to a length: these come first and are never cut, however many there are. */
const ahead = (b: string) => `(${b}.starts_at IS NULL OR ${b}.starts_at > now() - interval '1 hour')`;
const atLeast = (n: number, whose: 'member_account_id' | 'expert_account_id') =>
  `(SELECT greatest(${n}, count(*)) FROM operational.bookings l WHERE l.${whose} = $1 AND l.status IN ('requested', 'confirmed') AND ${ahead('l')})`;

export async function myBookings(memberId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT b.id, a.handle AS "expertHandle", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt",
            b.remind_day AS "remindDay", b.remind_hour AS "remindHour", r.rating, COALESCE(r.chips, '{}') AS chips,
            (SELECT s.handle FROM operational.accounts s WHERE s.id = b.suggests_id AND ${bookable('s.id')}) AS suggests, -- F182: only while men can book him
            (b.not_met_at IS NOT NULL) AS "notMet", (b.status = 'requested' AND b.offered_at IS NOT NULL) AS offered, -- L841: a time the professional put forward; it waits for his yes
            (SELECT p.id FROM operational.referrals p WHERE p.booking_id = b.id AND p.status IN ('waiting', 'agreed') LIMIT 1) AS "passOn", -- F222: a question he can answer, or a yes he can take back
            (SELECT COALESCE(s.name, '') FROM operational.booking_funding f LEFT JOIN operational.sponsors s ON s.id = f.sponsor_id WHERE f.booking_id = b.id) AS "paidBy", -- F384: for him only; '' is the general pool
            (b.status = 'confirmed' AND NOT EXISTS (SELECT 1 FROM operational.asked_once q WHERE q.account_id = $1 AND q.what = 'first_session')) AS "askFirst"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id LEFT JOIN operational.booking_ratings r ON r.booking_id = b.id
      WHERE b.id IN (SELECT m.id FROM operational.bookings m WHERE m.member_account_id = $1
                      ORDER BY (m.status IN ('requested', 'confirmed') AND ${ahead('m')}) DESC, m.created_at DESC LIMIT ${atLeast(20, 'member_account_id')})
      ORDER BY b.created_at DESC`, [memberId]);
  return rows;
}

/** What the expert sees: the member's HANDLE (his pseudonym — what the rooms show anyway), the slot, the status. */
export async function expertBookings(expertId: string) {
  return (await expertBookingsWithMembers(expertId)).map(({ memberId: _m, ...b }) => b);
}

/** L350: the same rows plus each member's account id, for his access log only (N33). Never sent to a page or an API. */
export interface DeskBooking { id: string; memberHandle: string; memberId: string; mode: string; day: string; time: string; startsAt: Date | null; status: string; createdAt: Date; offered?: boolean; notMet?: boolean; canSay?: boolean }
export async function expertBookingsWithMembers(expertId: string): Promise<DeskBooking[]> {
  const { rows } = await getPool('operational').query(
    `SELECT b.id, a.handle AS "memberHandle", b.member_account_id::text AS "memberId", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id
      WHERE b.expert_account_id = $1 AND b.status IN ('requested', 'confirmed') AND b.offered_at IS NULL
      ORDER BY ${ahead('b')} DESC, CASE WHEN ${ahead('b')} THEN b.status END DESC, CASE WHEN ${ahead('b')} THEN b.starts_at END, b.starts_at DESC, b.created_at LIMIT ${atLeast(50, 'expert_account_id')}`, [expertId]);
  return rows;
}

/** `seen`: the start time on the professional's screen. If the man has moved it since, nothing is decided. */
export async function decideBooking(expertId: string, bookingId: string, decision: 'confirmed' | 'declined', seen?: string | null, suggests?: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET status = $3, decided_at = now(), suggests_id = $6 WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND ($3 <> 'confirmed' OR (offered_at IS NULL AND (starts_at IS NULL OR starts_at > now())))
        AND ($4::boolean OR date_trunc('milliseconds', starts_at) IS NOT DISTINCT FROM $5::timestamptz)
      RETURNING member_account_id AS member, day, time, (SELECT handle FROM operational.accounts a WHERE a.id = $2) AS handle`, // F21: never "confirmed" for a time that has passed; L841: nor for a time he put forward himself, which is the man's to confirm
    [bookingId, expertId, decision, seen === undefined, seen ?? null, decision === 'declined' ? suggests ?? null : null]);
  if (!r.rowCount) {
    const moved = seen !== undefined && (await getPool('operational').query(`SELECT 1 FROM operational.bookings WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND date_trunc('milliseconds', starts_at) IS DISTINCT FROM $3::timestamptz`, [bookingId, expertId, seen])).rowCount;
    return { ok: false, reason: moved ? 'moved' : 'not_yours_or_decided' };
  }
  await auditEvent(expertId, `booking.${decision}`, { bookingId });
  const b = r.rows[0];
  void notify(b.member, 'Mentions', decision === 'confirmed' ? lines.bookingConfirmed(b.handle, b.day, b.time) : lines.bookingDeclined(b.handle, suggests ? await handleOf(suggests) : undefined), bookingId, 'booking');
  return { ok: true };
}

/**
 * PR-23 (F163): a professional can't make a session he had confirmed. Until it starts, and only for the time on his screen. The man
 * reads that the time can't happen and that it is not about him; his row says the same as a time that was never possible.
 */
export async function callOffBooking(expertId: string, bookingId: string, seen: string, suggests?: string): Promise<{ ok: true } | { ok: false; reason: 'moved' | 'started' | 'not_yours_or_done' }> {
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.bookings SET status = 'declined', decided_at = now(), suggests_id = $4 WHERE id = $1 AND expert_account_id = $2 AND status = 'confirmed' AND starts_at > now() AND date_trunc('milliseconds', starts_at) = $3::timestamptz
     RETURNING member_account_id AS member, day, time`, [bookingId, expertId, seen, suggests ?? null]);
  if (!r.rowCount) {
    const b = (await op.query(`SELECT status, starts_at AS at FROM operational.bookings WHERE id = $1 AND expert_account_id = $2`, [bookingId, expertId])).rows[0];
    if (b?.status === 'confirmed' && b.at && b.at.getTime() <= Date.now()) return { ok: false, reason: 'started' };
    return { ok: false, reason: b && ['requested', 'confirmed'].includes(b.status) ? 'moved' : 'not_yours_or_done' };
  }
  await auditEvent(expertId, 'booking.called_off', { bookingId });
  void notify(r.rows[0].member, 'Mentions', lines.bookingCalledOff(await handleOf(expertId), r.rows[0].day, r.rows[0].time, suggests ? await handleOf(suggests) : undefined), bookingId, 'booking');
  return { ok: true };
}

/**
 * PR-22 (L841) "Propose another time": he can't make the time a man asked for, and puts forward one from his own open times. The old time
 * is free at once and the new one is kept, but it is not a session until the man says yes. One offer at a time.
 */
export async function offerTime(expertId: string, bookingId: string, seen: string | null, at: string): Promise<{ ok: true } | { ok: false; reason: 'paused' | 'bad_slot' | 'slot_taken' | 'moved' | 'not_yours_or_decided' }> {
  const op = getPool('operational'), me = await handleOf(expertId), a = await availability(me);
  if (!a.ok) return { ok: false, reason: 'paused' };
  const to = a.days.flatMap((d) => d.times.map((t) => ({ ...t, day: `${d.dow} ${d.d}` }))).find((t) => t.at === at && !t.off);
  if (!to) return { ok: false, reason: 'bad_slot' };
  let r;
  try {
    r = await op.query(
      `WITH old AS (SELECT id, day, time FROM operational.bookings WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND offered_at IS NULL AND (starts_at IS NULL OR starts_at > now())
                       AND date_trunc('milliseconds', starts_at) IS NOT DISTINCT FROM $3::timestamptz FOR UPDATE)
       UPDATE operational.bookings b SET day = $4, time = $5, starts_at = $6, offered_at = now(), moved_at = now() FROM old WHERE b.id = old.id
       RETURNING b.member_account_id AS member, old.day, old.time`, [bookingId, expertId, seen, to.day, to.time, to.at]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  }
  if (!r.rowCount) {
    const b = (await op.query(`SELECT 1 FROM operational.bookings WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND offered_at IS NULL AND starts_at > now()`, [bookingId, expertId])).rowCount;
    return { ok: false, reason: b ? 'moved' : 'not_yours_or_decided' };
  }
  await auditEvent(expertId, 'booking.offered', { bookingId });
  void notify(r.rows[0].member, 'Mentions', lines.bookingOffered(me, `${r.rows[0].day}, ${r.rows[0].time}`, `${to.day}, ${to.time}`), bookingId, 'booking_offer');
  return { ok: true };
}

/** The man says yes to the time put forward: only for the time on his screen, and only while it is still to come. */
export async function acceptOffer(memberId: string, bookingId: string, at: string): Promise<{ ok: true } | { ok: false; reason: 'offer_gone' | 'slot_taken' }> {
  let r;
  try {
    r = await getPool('operational').query(
      `UPDATE operational.bookings b SET status = 'confirmed', decided_at = now(), offered_at = NULL FROM operational.accounts a
        WHERE b.id = $1 AND b.member_account_id = $2 AND b.status = 'requested' AND b.offered_at IS NOT NULL AND b.starts_at > now() AND date_trunc('milliseconds', b.starts_at) = $3::timestamptz
          AND a.id = b.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL
        RETURNING b.expert_account_id AS expert, b.day, b.time`, [bookingId, memberId, at]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' }; // he has another session then
    throw e;
  }
  if (!r.rowCount) return { ok: false, reason: 'offer_gone' };
  await auditEvent(memberId, 'booking.offer_accepted', { bookingId });
  void notify(r.rows[0].expert, 'Mentions', lines.bookingOfferTaken(await handleOf(memberId), r.rows[0].day, r.rows[0].time), bookingId, 'booking_for_you');
  return { ok: true };
}

/** PR-23 (F350): they did not meet, or it was said by mistake. From a quarter of an hour after the start, for 30 days (stand-ins). The man is told once, without blame; no count of it is kept about him. */
export const NOT_MET = { afterMinutes: 15, days: 30 };
export async function sayNotMet(expertId: string, bookingId: string, notMet: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_now' }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET not_met_at = CASE WHEN $3 THEN now() END WHERE id = $1 AND expert_account_id = $2 AND status = 'confirmed' AND (not_met_at IS NULL) = $3
        AND starts_at <= now() - make_interval(mins => $4) AND starts_at > now() - make_interval(days => $5) RETURNING member_account_id AS member, day, time`, [bookingId, expertId, notMet, NOT_MET.afterMinutes, NOT_MET.days]);
  if (!r.rowCount) return { ok: false, reason: 'not_now' };
  await auditEvent(expertId, notMet ? 'booking.not_met' : 'booking.met_after_all', { bookingId });
  if (notMet) void notify(r.rows[0].member, 'Mentions', lines.bookingNotMet(await handleOf(expertId), r.rows[0].day, r.rows[0].time), bookingId, 'booking');
  return { ok: true };
}

/** N46: his own sessions. Handles and times only; `memberId` is for each man's own access log and never leaves the server. */
export async function expertCalendar(expertId: string, mode: Mode | null): Promise<{ requests: DeskBooking[]; upcoming: DeskBooking[]; past: DeskBooking[] }> {
  const pick = (when: string, order: string, most: number) => getPool('operational').query(
    `SELECT b.id, a.handle AS "memberHandle", b.member_account_id::text AS "memberId", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt", (b.offered_at IS NOT NULL) AS offered, (b.not_met_at IS NOT NULL) AS "notMet",
            (b.status = 'confirmed' AND b.starts_at <= now() - interval '${NOT_MET.afterMinutes} minutes' AND b.starts_at > now() - interval '${NOT_MET.days} days') AS "canSay"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id
      WHERE b.expert_account_id = $1 AND ($2::text IS NULL OR b.mode = $2) AND ${when} ORDER BY ${order} LIMIT ${most}`, [expertId, mode]).then((r) => r.rows as DeskBooking[]);
  const [requests, upcoming, past] = await Promise.all([
    pick(`b.status = 'requested' AND (b.starts_at IS NULL OR b.starts_at > now())`, 'b.starts_at NULLS LAST, b.id', 100),
    pick(`b.status = 'confirmed' AND (b.starts_at IS NULL OR b.starts_at > now())`, 'b.starts_at NULLS LAST, b.id', 100),
    pick(`(b.starts_at <= now() OR b.status IN ('declined', 'cancelled'))`, 'b.starts_at DESC NULLS LAST, b.id', 50)]);
  return { requests, upcoming, past };
}
/** the start of one confirmed session of his, for his own calendar */
export async function confirmedStart(expertId: string, bookingId: string): Promise<Date | null> {
  return (await getPool('operational').query(`SELECT starts_at AS at FROM operational.bookings WHERE id = $1 AND expert_account_id = $2 AND status = 'confirmed'`, [bookingId, expertId])).rows[0]?.at ?? null;
}

/** HP-28: until it starts. The professional is told; no reason is asked and nothing counts against him. */
export async function cancelBooking(memberId: string, bookingId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.bookings SET status = 'cancelled', decided_at = now() WHERE id = $1 AND member_account_id = $2 AND status IN ('requested', 'confirmed') AND (starts_at IS NULL OR starts_at > now())
     RETURNING expert_account_id AS expert, day, time`, [bookingId, memberId]);
  if (!r.rowCount) return { ok: false, reason: (await started(memberId, bookingId)) ? 'started' : 'not_yours_or_done' };
  await auditEvent(memberId, 'booking.cancelled', { bookingId });
  void notify(r.rows[0].expert, 'Mentions', lines.bookingCancelled(await handleOf(memberId), r.rows[0].day, r.rows[0].time), bookingId, 'booking_for_you');
  return { ok: true };
}
const started = async (memberId: string, bookingId: string): Promise<boolean> => !!(await getPool('operational').query(
  `SELECT 1 FROM operational.bookings WHERE id = $1 AND member_account_id = $2 AND status IN ('requested', 'confirmed') AND starts_at <= now()`, [bookingId, memberId])).rowCount;
/** for a notice only: what was saved is saved, whatever happens here */
const handleOf = async (id: string): Promise<string> => { try { return (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1`, [id])).rows[0]?.handle ?? 'A member'; } catch { return 'A member'; } };

/**
 * HP-28: a new time for the same booking. One statement, so he never loses the old time without getting the new one. It goes
 * back to "requested": a confirmed time is a promise about THAT time. Too late inside the same lead time a new booking needs.
 * `at` is the moment he picked: a page left open never moves him to the same weekday a week later.
 */
export async function moveBooking(memberId: string, bookingId: string, to: { day: string; time: string; at: string }): Promise<{ ok: true } | { ok: false; reason: string }> {
  const startsAt = nextSlot(to.day, to.time);
  if (!startsAt || startsAt.getTime() !== Date.parse(to.at)) return { ok: false, reason: 'bad_slot' };
  const op = getPool('operational');
  let r;
  try {
    r = await op.query(
      `UPDATE operational.bookings b SET day = $3, time = $4, starts_at = $5, status = 'requested', decided_at = NULL, offered_at = NULL, moved_at = now(), reminded_day_at = NULL, reminded_hour_at = NULL
         FROM operational.accounts a
        WHERE b.id = $1 AND b.member_account_id = $2 AND b.status IN ('requested', 'confirmed') AND b.starts_at IS DISTINCT FROM $5::timestamptz
          AND (b.starts_at IS NULL OR b.starts_at > now() + make_interval(mins => $6))
          AND a.id = b.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL AND ${openToMen('a.id')} AND ${openThen('a.id', '$5::timestamptz')}
       RETURNING b.expert_account_id AS expert`, [bookingId, memberId, to.day.slice(0, 12), to.time.slice(0, 8), startsAt, timeCfg.leadMinutes]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  }
  if (!r.rowCount) {
    const b = (await op.query(`SELECT status, starts_at AS at FROM operational.bookings WHERE id = $1 AND member_account_id = $2`, [bookingId, memberId])).rows[0];
    if (!b || !['requested', 'confirmed'].includes(b.status)) return { ok: false, reason: 'not_yours_or_done' };
    if (b.at?.getTime() === startsAt.getTime()) return { ok: false, reason: 'same_time' };
    if (b.at && b.at.getTime() <= Date.now() + timeCfg.leadMinutes * 60_000) return { ok: false, reason: 'too_late' };
    const shut = (await op.query(`SELECT NOT ${openThen('b.expert_account_id', '$2::timestamptz')} AS shut FROM operational.bookings b WHERE b.id = $1 AND ${bookable('b.expert_account_id')}`, [bookingId, startsAt])).rows[0]?.shut;
    return { ok: false, reason: shut ? 'not_open' : 'no_such_expert' };
  }
  await auditEvent(memberId, 'booking.moved', { bookingId });
  void notify(r.rows[0].expert, 'Mentions', lines.bookingMoved(await handleOf(memberId), to.day, to.time), bookingId, 'booking_for_you');
  return { ok: true };
}

/** The on-call switch (E4). A verified expert only; the row exists from verification (or the seed). Audited. */
export async function setOnCall(expertId: string, active: boolean): Promise<{ ok: true; active: boolean; isBackup: boolean } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const acc = (await op.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1`, [expertId])).rows[0];
  if (!acc || acc.role !== 'expert' || acc.expert_status !== 'verified') return { ok: false, reason: 'not_verified' };
  if (active) await dropIdle(expertId); // X-12: the limit stops while on call, and must not bring back a sign-in it had ended
  const { rows } = await op.query(
    `INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, $2)
     ON CONFLICT (account_id) DO UPDATE SET active = EXCLUDED.active RETURNING active, is_backup`, [expertId, active]);
  await auditEvent(expertId, active ? 'oncall.on' : 'oncall.off', {});
  return { ok: true, active: rows[0].active, isBackup: rows[0].is_backup };
}

export async function onCallState(expertId: string): Promise<{ active: boolean; isBackup: boolean } | null> {
  const { rows } = await getPool('operational').query(`SELECT active, is_backup AS "isBackup" FROM operational.on_call WHERE account_id = $1`, [expertId]);
  return rows[0] ?? null;
}

/** the design's six session times (src/lib/mockup/logic.js `bookTimes`) */
export const BOOK_TIMES: readonly string[] = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
export type AvailDay = { dow: string; d: string; date: string; times: { time: string; at: string; off: boolean }[] };

/**
 * L610 (A24 "real availability"): the next five real days in South African time, the design's six times each. A time is
 * off when this expert already holds an active session then, or when it is inside the lead time (nextSlot would roll it
 * to next week, so the screen must not offer it), or when he doesn't hold sessions at that hour (F340). Every other time
 * is offered. Only a verified expert has a calendar; anything else is "no_such_expert", never a demo calendar.
 */
export async function availability(expertHandle: string, now: Date = new Date(), memberId?: string): Promise<{ ok: true; days: AvailDay[] } | { ok: false; reason: 'no_such_expert' }> {
  const op = getPool('operational');
  const ex = (await op.query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL AND ${openToMen('accounts.id')}`, [expertHandle])).rows[0];
  if (!ex) return { ok: false, reason: 'no_such_expert' };
  const off = timeCfg.utcOffsetMinutes * 60_000;
  const local = new Date(now.getTime() + off);
  const earliest = now.getTime() + timeCfg.leadMinutes * 60_000;
  const from = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off);
  const until = new Date(from.getTime() + 5 * 86_400_000);
  const taken = new Set((await op.query(
    `SELECT starts_at FROM operational.bookings WHERE expert_account_id = $1 AND status IN ('requested', 'confirmed') AND starts_at >= $2 AND starts_at < $3`,
    [ex.id, from, until])).rows.map((r) => (r.starts_at as Date).getTime()));
  const closed = new Set(await closedTimes(ex.id)), full = memberId !== undefined && !(await takesHim(ex.id, memberId)); // F343: no time for a new man; one he already sees keeps every time
  const days: AvailDay[] = [];
  for (let i = 0; i < 5; i++) {
    const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i));
    const dow = WEEKDAYS[day.getUTCDay()];
    days.push({
      dow: dow.charAt(0).toUpperCase() + dow.slice(1), d: String(day.getUTCDate()), date: day.toISOString().slice(0, 10),
      times: BOOK_TIMES.map((time) => {
        const [h, m] = time.split(':').map(Number);
        const at = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) - off;
        return { time, at: new Date(at).toISOString(), off: full || at < earliest || taken.has(at) || closed.has(`${dow} ${time}`) };
      })
    });
  }
  return { ok: true, days };
}
