import { dropIdle } from './staff-idle';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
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
 * ignored here; `sameDate` below checks it) and time ("10:00") become the next such moment in South African time that is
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

/** N45 (L1140): "mon 08:00", in South African time */
const slotKey = (at: Date): string => { const l = new Date(at.getTime() + timeCfg.utcOffsetMinutes * 60_000); return `${WEEKDAYS[l.getUTCDay()]} ${l.toISOString().slice(11, 16)}`; };
/** the times in a week this professional takes sessions; null: never set, so every time the app offers */
export const openHours = async (expertId: string): Promise<string[] | null> => (await getPool('operational').query(`SELECT open_slots FROM operational.expert_hours WHERE account_id = $1`, [expertId])).rows[0]?.open_slots ?? null;
const closedThen = async (expertId: string, at: Date): Promise<boolean> => { const h = await openHours(expertId); return !!h && !h.includes(slotKey(at)); };
export const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
/** Only for new requests: what is already asked for or confirmed stays as it is. */
export async function setOpenHours(expertId: string, slots: string[]): Promise<void> {
  const known = WEEK.flatMap((d) => BOOK_TIMES.map((t) => `${d} ${t}`)).filter((s) => slots.includes(s));
  await getPool('operational').query(`INSERT INTO operational.expert_hours (account_id, open_slots) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET open_slots = $2, updated_at = now()`, [expertId, known]);
  await auditEvent(expertId, 'booking.hours_set', { open: known.length });
}

/**
 * L967: is this the moment he saw? `at` is the exact moment on his screen. A page from before L967 sends only the words
 * ("Thu 18"), so their number must at least be that day's date. A weekday alone names no date, so there is nothing to compare.
 */
export function sameDate(startsAt: Date, saw: { day: string; at?: string }): boolean {
  if (saw.at !== undefined) return startsAt.getTime() === Date.parse(saw.at);
  const number = /\d+/.exec(saw.day)?.[0];
  return !number || Number(number) === new Date(startsAt.getTime() + timeCfg.utcOffsetMinutes * 60_000).getUTCDate();
}

export async function requestBooking(memberId: string, expertHandle: string, slot: { mode: Mode; day: string; time: string; at?: string })
  : Promise<{ ok: true; id: string; expertHandle: string } | { ok: false; reason: string }> {
  if (!(MODES as readonly string[]).includes(slot.mode)) return { ok: false, reason: 'bad_mode' };
  const startsAt = nextSlot(slot.day, slot.time);
  if (!startsAt) return { ok: false, reason: 'bad_slot' };
  if (!sameDate(startsAt, slot)) return { ok: false, reason: 'other_date' }; // L967: never another day than the one he saw
  const op = getPool('operational');
  const ex = (await op.query(`SELECT a.id, a.handle, p.modes FROM operational.accounts a LEFT JOIN operational.expert_profiles p ON p.account_id = a.id WHERE lower(a.handle) = lower($1) AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`, [expertHandle])).rows[0];
  if (!ex) return { ok: false, reason: 'no_such_expert' };
  if (ex.id === memberId) return { ok: false, reason: 'self' };
  if (ex.modes && !ex.modes.includes(slot.mode)) return { ok: false, reason: 'bad_mode' }; // N49: a way this professional doesn't offer
  if (await closedThen(ex.id, startsAt)) return { ok: false, reason: 'bad_slot' }; // N45
  // L809: counted and saved in one go, one request at a time per man, so taps at the same moment cannot pass the limit together
  let rows: { id: string }[];
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('booking:' || $1::text))`, [memberId]);
    // L1604: the very booking he already has (his phone heard no answer and he asks again): it is his, so yes; written and told once
    const his = (await client.query(`SELECT id FROM operational.bookings WHERE member_account_id = $1 AND expert_account_id = $2 AND starts_at = $3 AND mode = $4 AND status IN ('requested', 'confirmed')`, [memberId, ex.id, startsAt, slot.mode])).rows[0];
    if (his) { await client.query('ROLLBACK'); return { ok: true, id: his.id, expertHandle: ex.handle }; }
    // F21: one nobody answered in time no longer blocks him
    const open = (await client.query(`SELECT count(*)::int n FROM operational.bookings WHERE member_account_id = $1 AND status = 'requested' AND (starts_at IS NULL OR starts_at > now())`, [memberId])).rows[0].n;
    if (open >= 3) { await client.query('ROLLBACK'); return { ok: false, reason: 'too_many_open' }; }
    // L97: the unique indexes are the double-booking guard — two requests for one moment cannot both land, even at once
    ({ rows } = await client.query(
      `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [memberId, ex.id, slot.mode, slot.day.slice(0, 12), slot.time.slice(0, 8), startsAt]));
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  } finally { client.release(); }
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
            (b.offer_at > now()) IS TRUE AS offered, b.remind_day AS "remindDay", b.remind_hour AS "remindHour", r.rating, COALESCE(r.chips, '{}') AS chips,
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

/** L350: the same rows plus each member's account id, for his access log only (N33). Never sent to a page or an API.
 *  G78: what is over comes last, so old sessions never push a coming one off the list. */
export interface DeskBooking { id: string; memberHandle: string; memberId: string; mode: string; day: string; time: string; startsAt: Date | null; status: string; createdAt: Date; offerAt: Date | null }
export async function expertBookingsWithMembers(expertId: string): Promise<DeskBooking[]> {
  const { rows } = await getPool('operational').query(
    `SELECT b.id, a.handle AS "memberHandle", b.member_account_id::text AS "memberId", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt", b.offer_at AS "offerAt"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id
      WHERE b.expert_account_id = $1 AND b.status IN ('requested', 'confirmed')
      ORDER BY ${ahead('b')} DESC, CASE WHEN ${ahead('b')} THEN b.status END DESC, CASE WHEN ${ahead('b')} THEN b.starts_at END, b.starts_at DESC, b.created_at LIMIT ${atLeast(50, 'expert_account_id')}`, [expertId]);
  return rows;
}

/** `seen`: the start time on the professional's screen. If the man has moved it since, nothing is decided. */
export async function decideBooking(expertId: string, bookingId: string, decision: 'confirmed' | 'declined', seen?: string | null): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET status = $3, decided_at = now(), offer_day = NULL, offer_time = NULL, offer_at = NULL WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND ($3 <> 'confirmed' OR starts_at IS NULL OR starts_at > now())
        AND ($4::boolean OR date_trunc('milliseconds', starts_at) IS NOT DISTINCT FROM $5::timestamptz)
      RETURNING member_account_id AS member, day, time, (SELECT handle FROM operational.accounts a WHERE a.id = $2) AS handle`, // F21: never "confirmed" for a time that has passed
    [bookingId, expertId, decision, seen === undefined, seen ?? null]);
  if (!r.rowCount) {
    const moved = seen !== undefined && (await getPool('operational').query(`SELECT 1 FROM operational.bookings WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' AND date_trunc('milliseconds', starts_at) IS DISTINCT FROM $3::timestamptz`, [bookingId, expertId, seen])).rowCount;
    return { ok: false, reason: moved ? 'moved' : 'not_yours_or_decided' };
  }
  await auditEvent(expertId, `booking.${decision}`, { bookingId });
  const b = r.rows[0];
  void notify(b.member, 'Mentions', decision === 'confirmed' ? lines.bookingConfirmed(b.handle, b.day, b.time) : lines.bookingDeclined(b.handle), bookingId, 'booking');
  return { ok: true };
}

/** HP-28: until it starts. The professional is told; no reason is asked and nothing counts against him. */
export async function cancelBooking(memberId: string, bookingId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.bookings SET status = 'cancelled', decided_at = now(), offer_day = NULL, offer_time = NULL, offer_at = NULL WHERE id = $1 AND member_account_id = $2 AND status IN ('requested', 'confirmed') AND (starts_at IS NULL OR starts_at > now())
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
  const pro = (await op.query(`SELECT expert_account_id AS id FROM operational.bookings WHERE id = $1 AND member_account_id = $2`, [bookingId, memberId])).rows[0];
  if (pro && (await closedThen(pro.id, startsAt))) return { ok: false, reason: 'bad_slot' }; // N45
  let r;
  try {
    r = await op.query(
      `UPDATE operational.bookings b SET day = $3, time = $4, starts_at = $5, status = 'requested', decided_at = NULL, moved_at = now(), reminded_day_at = NULL, reminded_hour_at = NULL, offer_day = NULL, offer_time = NULL, offer_at = NULL
         FROM operational.accounts a
        WHERE b.id = $1 AND b.member_account_id = $2 AND b.status IN ('requested', 'confirmed') AND b.starts_at IS DISTINCT FROM $5::timestamptz
          AND (b.starts_at IS NULL OR b.starts_at > now() + make_interval(mins => $6))
          AND a.id = b.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL
       RETURNING b.expert_account_id AS expert`, [bookingId, memberId, to.day.slice(0, 12), to.time.slice(0, 8), startsAt, timeCfg.leadMinutes]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  }
  if (!r.rowCount) {
    const b = (await op.query(`SELECT status, starts_at AS at FROM operational.bookings WHERE id = $1 AND member_account_id = $2`, [bookingId, memberId])).rows[0];
    if (!b || !['requested', 'confirmed'].includes(b.status)) return { ok: false, reason: 'not_yours_or_done' };
    if (b.at?.getTime() === startsAt.getTime()) return { ok: false, reason: 'same_time' };
    return { ok: false, reason: b.at && b.at.getTime() <= Date.now() + timeCfg.leadMinutes * 60_000 ? 'too_late' : 'no_such_expert' };
  }
  await auditEvent(memberId, 'booking.moved', { bookingId });
  void notify(r.rows[0].expert, 'Mentions', lines.bookingMoved(await handleOf(memberId), to.day, to.time), bookingId, 'booking_for_you');
  return { ok: true };
}

/**
 * PR-22 (L1138): instead of a yes or a no, the professional offers one other time; PR-23 (L1142): or for a session already confirmed.
 * The booking stays as it is until the man answers, and
 * nothing holds the offered time for him. `seen` as in decideBooking; `to.at` as in moveBooking.
 */
export async function offerTime(expertId: string, bookingId: string, to: { day: string; time: string; at: string }, seen: string | null): Promise<{ ok: true } | { ok: false; reason: string }> {
  const at = nextSlot(to.day, to.time);
  if (!at || at.getTime() !== Date.parse(to.at)) return { ok: false, reason: 'bad_slot' };
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.bookings b SET offer_day = $4, offer_time = $5, offer_at = $6
      WHERE b.id = $1 AND b.expert_account_id = $2 AND b.status IN ('requested', 'confirmed') AND b.starts_at > now() AND date_trunc('milliseconds', b.starts_at) = $3::timestamptz AND b.offer_at IS DISTINCT FROM $6::timestamptz
        AND NOT EXISTS (SELECT 1 FROM operational.bookings o WHERE o.expert_account_id = $2 AND o.status IN ('requested', 'confirmed') AND o.starts_at = $6)
      RETURNING b.member_account_id AS member, (SELECT handle FROM operational.accounts a WHERE a.id = $2) AS handle`, [bookingId, expertId, seen, to.day.slice(0, 12), to.time.slice(0, 8), at]);
  if (!r.rowCount) {
    const b = (await op.query(`SELECT status, starts_at AS at, offer_at AS offer FROM operational.bookings WHERE id = $1 AND expert_account_id = $2`, [bookingId, expertId])).rows[0];
    if (!b || !['requested', 'confirmed'].includes(b.status)) return { ok: false, reason: 'not_yours_or_decided' };
    if (b.offer?.getTime() === at.getTime()) return { ok: true }; // sent twice: he is told once
    return { ok: false, reason: b.at && b.at.getTime() <= Date.now() ? 'started' : b.at?.getTime() !== Date.parse(seen ?? '') ? 'moved' : 'slot_taken' };
  }
  await auditEvent(expertId, 'booking.time_offered', { bookingId });
  void notify(r.rows[0].member, 'Mentions', lines.bookingOffer(r.rows[0].handle, to.day, to.time), bookingId, 'booking_offer');
  return { ok: true };
}

/** PR-23 (L1142): the professional can't make a session they confirmed. He sees "couldn't make that time" and is told; nothing counts against him, no reason is kept. */
export async function callOff(expertId: string, bookingId: string, seen: string | null): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET status = 'declined', decided_at = now(), offer_day = NULL, offer_time = NULL, offer_at = NULL
      WHERE id = $1 AND expert_account_id = $2 AND status = 'confirmed' AND starts_at > now() AND date_trunc('milliseconds', starts_at) = $3::timestamptz
      RETURNING member_account_id AS member, day, time, (SELECT handle FROM operational.accounts a WHERE a.id = $2) AS handle`, [bookingId, expertId, seen]);
  if (!r.rowCount) return { ok: false, reason: 'not_yours_or_decided' };
  await auditEvent(expertId, 'booking.called_off', { bookingId });
  void notify(r.rows[0].member, 'Mentions', lines.bookingCalledOff(r.rows[0].handle, r.rows[0].day, r.rows[0].time), bookingId, 'booking');
  return { ok: true };
}

export type Offer = { id: string; status: string; expertHandle: string; startsAt: Date; offerAt: Date };
/** his own request, with the offer on it; null when there is none to answer any more */
export const offerFor = async (memberId: string, bookingId: string): Promise<Offer | null> => (await getPool('operational').query(
  `SELECT b.id, b.status, a.handle AS "expertHandle", b.starts_at AS "startsAt", b.offer_at AS "offerAt" FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id
    WHERE b.id = $1 AND b.member_account_id = $2 AND b.offer_at > now()`, [bookingId, memberId])).rows[0] ?? null;

/** His answer to the time he saw (`at`). Yes: it is confirmed at once, because the professional chose that time. No: his own request, or the session already confirmed, still stands. */
export async function answerOffer(memberId: string, bookingId: string, yes: boolean, at: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const op = getPool('operational');
  let r;
  try {
    r = await op.query(
      `UPDATE operational.bookings b SET day = CASE WHEN $3 THEN b.offer_day ELSE b.day END, time = CASE WHEN $3 THEN b.offer_time ELSE b.time END, starts_at = CASE WHEN $3 THEN b.offer_at ELSE b.starts_at END,
              status = CASE WHEN $3 THEN 'confirmed' ELSE b.status END, decided_at = CASE WHEN $3 THEN now() ELSE b.decided_at END, moved_at = CASE WHEN $3 THEN now() ELSE b.moved_at END,
              reminded_day_at = CASE WHEN $3 THEN NULL ELSE b.reminded_day_at END, reminded_hour_at = CASE WHEN $3 THEN NULL ELSE b.reminded_hour_at END, offer_day = NULL, offer_time = NULL, offer_at = NULL
         FROM operational.accounts a
        WHERE b.id = $1 AND b.member_account_id = $2 AND date_trunc('milliseconds', b.offer_at) = $4::timestamptz
          AND a.id = b.expert_account_id AND (NOT $3 OR (b.offer_at > now() AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL))
        RETURNING b.expert_account_id AS expert, b.day, b.time, b.status`, [bookingId, memberId, yes, at]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  }
  if (!r.rowCount) return { ok: false, reason: 'gone' };
  await auditEvent(memberId, yes ? 'booking.offer_taken' : 'booking.offer_refused', { bookingId });
  const who = await handleOf(memberId), b = r.rows[0];
  void notify(b.expert, 'Mentions', yes ? lines.bookingOfferYes(who, b.day, b.time) : lines.bookingOfferNo(who, b.day, b.time, b.status === 'confirmed'), bookingId, 'booking_for_you');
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
 * to next week, so the screen must not offer it). Of the rest, a professional who set hours
 * (N45) offers only those; one who never did offers every time. Only a verified expert has a calendar; anything else is "no_such_expert", never a demo calendar.
 */
export async function availability(expertHandle: string, now: Date = new Date()): Promise<{ ok: true; days: AvailDay[] } | { ok: false; reason: 'no_such_expert' }> {
  const op = getPool('operational');
  const ex = (await op.query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [expertHandle])).rows[0];
  if (!ex) return { ok: false, reason: 'no_such_expert' };
  const off = timeCfg.utcOffsetMinutes * 60_000;
  const local = new Date(now.getTime() + off);
  const earliest = now.getTime() + timeCfg.leadMinutes * 60_000;
  const from = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off);
  const until = new Date(from.getTime() + 5 * 86_400_000);
  const taken = new Set((await op.query(
    `SELECT starts_at FROM operational.bookings WHERE expert_account_id = $1 AND status IN ('requested', 'confirmed') AND starts_at >= $2 AND starts_at < $3`,
    [ex.id, from, until])).rows.map((r) => (r.starts_at as Date).getTime()));
  const hours = await openHours(ex.id);
  const days: AvailDay[] = [];
  for (let i = 0; i < 5; i++) {
    const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i));
    const dow = WEEKDAYS[day.getUTCDay()];
    days.push({
      dow: dow.charAt(0).toUpperCase() + dow.slice(1), d: String(day.getUTCDate()), date: day.toISOString().slice(0, 10),
      times: BOOK_TIMES.map((time) => {
        const [h, m] = time.split(':').map(Number);
        const at = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) - off;
        return { time, at: new Date(at).toISOString(), off: at < earliest || taken.has(at) || (!!hours && !hours.includes(slotKey(new Date(at)))) };
      })
    });
  }
  return { ok: true, days };
}
