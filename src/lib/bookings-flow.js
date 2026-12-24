// N29 My bookings, HP-28 Reschedule or cancel, HP-26 Booking confirmation: the member side of the EXISTING booking API
// (src/routes/api/bookings/+server.ts: GET his bookings, POST { cancel } to cancel). First drafted by Gemini (batch 02
// part 2); cut down 19 Dec 2026 to what has a real backend. Every call has an explicit timeout and a plain error state.
// No phone number, no health data, no professional's name in the calendar file.
import cfg from '../../config/bookings-flow.v0.json';

/**
 * @typedef {'requested' | 'confirmed' | 'declined' | 'cancelled'} BookingStatus
 * @typedef {{ id: string, expertHandle: string, mode: string, day: string, time: string, startsAt: string | null, status: BookingStatus }} Booking
 * @typedef {{ state: 'ok', bookings: Booking[] } | { state: 'signed_out' } | { state: 'error' }} LoadResult
 * @typedef {(input: string, init?: RequestInit) => Promise<Response>} FetchFn
 */

export const BOOKINGS_FLOW = cfg;
const STATUSES = /** @type {const} */ (['requested', 'confirmed', 'declined', 'cancelled']);

/** @param {unknown} s @returns {s is BookingStatus} */
function isStatus(s) {
  return typeof s === 'string' && /** @type {readonly string[]} */ (STATUSES).includes(s);
}

/**
 * The plain line for a booking's status. Never says "confirmed" unless the server does.
 * @param {string} status
 */
export function statusLabel(status) {
  return isStatus(status) ? cfg.statusLabels[status] : cfg.statusLabels.requested;
}

/** Only a requested or confirmed booking can still be cancelled (the server enforces the same). @param {{ status: string }} b */
export function canCancel(b) {
  return b.status === 'requested' || b.status === 'confirmed';
}

/**
 * His next confirmed session: the soonest one that has not been over for an hour (G51). Null when there is none.
 * @param {Booking[]} bookings
 * @param {number} now
 * @returns {Booking | null}
 */
export function nextSession(bookings, now) {
  const at = (/** @type {Booking} */ b) => Date.parse(b.startsAt ?? '');
  return bookings.filter((b) => b.status === 'confirmed' && at(b) > now - 3_600_000).sort((x, y) => at(x) - at(y))[0] ?? null;
}

/**
 * Keep only well-formed rows from the server's answer (boundary check on what we render).
 * @param {unknown} rows
 * @returns {Booking[]}
 */
export function cleanBookings(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r) => {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !isStatus(r.status)) return [];
    const str = (/** @type {unknown} */ v) => (typeof v === 'string' ? v.slice(0, 40) : '');
    return [{
      id: r.id,
      expertHandle: str(r.expertHandle),
      mode: str(r.mode),
      day: str(r.day),
      time: str(r.time),
      startsAt: typeof r.startsAt === 'string' && !Number.isNaN(Date.parse(r.startsAt)) ? r.startsAt : null,
      status: r.status
    }];
  });
}

/**
 * @param {FetchFn} fetchFn
 * @param {string} url
 * @param {RequestInit} init
 * @param {number} ms
 */
async function withTimeout(fetchFn, url, init, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetchFn(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/**
 * GET /api/bookings. Any failure or timeout is an 'error' state, never an empty list.
 * @param {FetchFn} fetchFn
 * @param {number} [ms]
 * @returns {Promise<LoadResult>}
 */
export async function loadMyBookings(fetchFn, ms = cfg.timeoutMs) {
  try {
    const res = await withTimeout(fetchFn, '/api/bookings', {}, ms);
    if (res.status === 401) return { state: 'signed_out' };
    const body = await res.json();
    if (!res.ok || !body || body.ok !== true) return { state: 'error' };
    return { state: 'ok', bookings: cleanBookings(body.bookings) };
  } catch {
    return { state: 'error' };
  }
}

/**
 * POST /api/bookings { cancel: id }. Says ok only when the server says ok.
 * @param {FetchFn} fetchFn
 * @param {string} id
 * @param {number} [ms]
 * @returns {Promise<{ ok: true } | { ok: false, reason: string }>}
 */
export async function cancelMyBooking(fetchFn, id, ms = cfg.timeoutMs) {
  try {
    const res = await withTimeout(fetchFn, '/api/bookings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cancel: id })
    }, ms);
    const body = await res.json().catch(() => null);
    if (res.ok && body?.ok === true) return { ok: true };
    return { ok: false, reason: typeof body?.reason === 'string' ? body.reason : 'failed' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/** @param {Date} d */
function icsStamp(d) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * HP-26: a neutral .ics for one booking. NEVER the professional's name, profession, topic or any health word. No end
 * time: the session length is not a decided value, so the build does not invent one. Returns null without a valid start.
 * @param {{ uid: string, start: string | null }} opts
 * @param {Date} [now]
 * @returns {string | null}
 */
export function buildCalendarIcs(opts, now = new Date()) {
  if (!opts.start || Number.isNaN(Date.parse(opts.start))) return null;
  const uid = String(opts.uid).replace(/[^A-Za-z0-9-]/g, '').slice(0, 64) || 'mcsa-slot';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MCSA//Appointment//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@mcsa.local`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(new Date(opts.start))}`,
    'SUMMARY:MCSA appointment',
    'DESCRIPTION:Open the MCSA app when it is time.',
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}

/**
 * PF-07: his bookings as "coming up" and "past", and the professionals whose sessions with him were confirmed.
 * A past slot does not prove the session happened, so nothing here says it did. A booking with no exact start time
 * stays in "coming up" while it is open.
 * @param {readonly Booking[]} bookings
 * @param {number} now
 */
export function groupBookings(bookings, now) {
  /** @param {Booking} b */
  const upcoming = (b) => canCancel(b) && !(b.startsAt && Date.parse(b.startsAt) < now);
  return {
    coming: bookings.filter(upcoming),
    past: bookings.filter((b) => !upcoming(b)),
    pros: [...new Set(bookings.filter((b) => b.status === 'confirmed').map((b) => b.expertHandle))]
  };
}
