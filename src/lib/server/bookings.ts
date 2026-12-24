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
  : Promise<{ ok: true; id: string; expertHandle: string } | { ok: false; reason: string }> {
  if (!(MODES as readonly string[]).includes(slot.mode)) return { ok: false, reason: 'bad_mode' };
  const startsAt = nextSlot(slot.day, slot.time);
  if (!startsAt) return { ok: false, reason: 'bad_slot' };
  const op = getPool('operational');
  const ex = (await op.query(`SELECT id, handle FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [expertHandle])).rows[0];
  if (!ex) return { ok: false, reason: 'no_such_expert' };
  if (ex.id === memberId) return { ok: false, reason: 'self' };
  const open = (await op.query(`SELECT count(*)::int n FROM operational.bookings WHERE member_account_id = $1 AND status = 'requested'`, [memberId])).rows[0].n;
  if (open >= 3) return { ok: false, reason: 'too_many_open' };
  // L97: the unique indexes are the double-booking guard — two requests for one moment cannot both land, even at once
  let rows: { id: string }[];
  try {
    ({ rows } = await op.query(
      `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [memberId, ex.id, slot.mode, slot.day.slice(0, 12), slot.time.slice(0, 8), startsAt]));
  } catch (e) {
    if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'slot_taken' };
    throw e;
  }
  await auditEvent(memberId, 'booking.requested', { bookingId: rows[0].id, expertId: ex.id });
  const who = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [memberId])).rows[0];
  void notify(ex.id, 'Mentions', lines.bookingRequested(who?.handle ?? 'A member', slot.day, slot.time), rows[0].id);
  return { ok: true, id: rows[0].id, expertHandle: ex.handle };
}

export async function myBookings(memberId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT b.id, a.handle AS "expertHandle", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id
      WHERE b.member_account_id = $1 ORDER BY b.created_at DESC LIMIT 20`, [memberId]);
  return rows;
}

/** What the expert sees: the member's HANDLE (his pseudonym — what the rooms show anyway), the slot, the status. */
export async function expertBookings(expertId: string) {
  return (await expertBookingsWithMembers(expertId)).map(({ memberId: _m, ...b }) => b);
}

/** L350: the same rows plus each member's account id, for his access log only (N33). Never sent to a page or an API. */
export async function expertBookingsWithMembers(expertId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT b.id, a.handle AS "memberHandle", b.member_account_id::text AS "memberId", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "createdAt"
       FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id
      WHERE b.expert_account_id = $1 AND b.status IN ('requested', 'confirmed') ORDER BY b.status DESC, b.created_at LIMIT 50`, [expertId]);
  return rows;
}

export async function decideBooking(expertId: string, bookingId: string, decision: 'confirmed' | 'declined'): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET status = $3, decided_at = now() WHERE id = $1 AND expert_account_id = $2 AND status = 'requested' RETURNING id`,
    [bookingId, expertId, decision]);
  if (!r.rowCount) return { ok: false, reason: 'not_yours_or_decided' };
  await auditEvent(expertId, `booking.${decision}`, { bookingId });
  const b = (await getPool('operational').query(`SELECT b.member_account_id, b.day, b.time, a.handle FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id WHERE b.id = $1`, [bookingId])).rows[0];
  if (b) void notify(b.member_account_id, 'Mentions', decision === 'confirmed' ? lines.bookingConfirmed(b.handle, b.day, b.time) : lines.bookingDeclined(b.handle), bookingId);
  return { ok: true };
}

export async function cancelBooking(memberId: string, bookingId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET status = 'cancelled', decided_at = now() WHERE id = $1 AND member_account_id = $2 AND status IN ('requested', 'confirmed')
     RETURNING expert_account_id AS expert, day, time, (SELECT handle FROM operational.accounts a WHERE a.id = $2) AS handle`, [bookingId, memberId]);
  if (!r.rowCount) return { ok: false, reason: 'not_yours_or_done' };
  await auditEvent(memberId, 'booking.cancelled', { bookingId });
  void notify(r.rows[0].expert, 'Mentions', lines.bookingCancelled(r.rows[0].handle ?? 'A member', r.rows[0].day, r.rows[0].time), bookingId);
  return { ok: true };
}

/** The on-call switch (E4). A verified expert only; the row exists from verification (or the seed). Audited. */
export async function setOnCall(expertId: string, active: boolean): Promise<{ ok: true; active: boolean; isBackup: boolean } | { ok: false; reason: string }> {
  const op = getPool('operational');
  const acc = (await op.query(`SELECT role, expert_status FROM operational.accounts WHERE id = $1`, [expertId])).rows[0];
  if (!acc || acc.role !== 'expert' || acc.expert_status !== 'verified') return { ok: false, reason: 'not_verified' };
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
 * to next week, so the screen must not offer it). Expert-set hours are not modelled yet (Pro spec P23): every other time
 * is offered. Only a verified expert has a calendar; anything else is "no_such_expert", never a demo calendar.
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
  const days: AvailDay[] = [];
  for (let i = 0; i < 5; i++) {
    const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i));
    const dow = WEEKDAYS[day.getUTCDay()];
    days.push({
      dow: dow.charAt(0).toUpperCase() + dow.slice(1), d: String(day.getUTCDate()), date: day.toISOString().slice(0, 10),
      times: BOOK_TIMES.map((time) => {
        const [h, m] = time.split(':').map(Number);
        const at = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, m) - off;
        return { time, at: new Date(at).toISOString(), off: at < earliest || taken.has(at) };
      })
    });
  }
  return { ok: true, days };
}
