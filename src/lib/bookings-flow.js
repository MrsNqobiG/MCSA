// N29 My bookings, HP-28 Reschedule or cancel, HP-26 Booking confirmation: the member side of the EXISTING booking API
// (src/routes/api/bookings/+server.ts: GET his bookings, POST { cancel } to cancel). First drafted by Gemini (batch 02
// part 2); cut down 19 Dec 2026 to what has a real backend. Every call has an explicit timeout and a plain error state.
// No phone number, no health data, no professional's name in the calendar file.
import cfg from '../../config/bookings-flow.v0.json';
import after from '../../config/booking-followups.v0.json';

/**
 * @typedef {'requested' | 'confirmed' | 'declined' | 'cancelled'} BookingStatus
 * @typedef {{ id: string, expertHandle: string, mode: string, day: string, time: string, startsAt: string | null, status: BookingStatus, remindDay: boolean, remindHour: boolean, offered?: boolean, notMet?: boolean, suggests?: string, paidBy?: string, passOn?: string, rating: 'good' | 'okay' | 'not_good' | null, chips: string[], askFirst: boolean }} Booking
 * @typedef {{ state: 'ok', bookings: Booking[] } | { state: 'signed_out' } | { state: 'error' }} LoadResult
 * @typedef {(input: string, init?: RequestInit) => Promise<Response>} FetchFn
 */

export const BOOKINGS_FLOW = cfg;
export const AFTER = after;
export const SHARE = after.share;
const PLAIN = new Set(['expert', 'doctor', 'demo', 'counsellor', 'therapist', 'psychologist', 'help']);
/**
 * HP-30: does the text name a professional he booked? The whole handle however it is spaced, or any name in it of four letters or
 * more as a word of its own. A nickname gets through: the page also asks him to leave the name out.
 * @param {string} text @param {string[]} handles
 */
export function namesAPro(text, handles) {
  const low = text.toLowerCase(), flat = low.replace(/[^\p{L}\p{N}]/gu, ''), words = new Set(low.split(/[^\p{L}]+/u)), tokens = new Set(low.split(/[^\p{L}\p{N}]+/u));
  return handles.some((h) => {
    const l = h.toLowerCase(), f = l.replace(/[^\p{L}\p{N}]/gu, '');
    return (f.length > 3 ? flat.includes(f) : tokens.has(f)) || l.split(/[^\p{L}]+/u).some((w) => w.length > 3 && !PLAIN.has(w) && words.has(w));
  });
}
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
 * @template {Pick<Booking, 'status' | 'startsAt'>} T
 * @param {T[]} bookings
 * @param {number} now
 * @returns {T | null}
 */
export function nextSession(bookings, now) {
  const at = (/** @type {T} */ b) => Date.parse(b.startsAt ?? '');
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
      status: r.status,
      ...(typeof r.paidBy === 'string' ? { paidBy: r.paidBy.slice(0, 80) } : {}),
      remindDay: r.remindDay === true,
      remindHour: r.remindHour === true,
      rating: ['good', 'okay', 'not_good'].includes(r.rating) ? r.rating : null,
      chips: Array.isArray(r.chips) ? r.chips.filter((/** @type {unknown} */ c) => typeof c === 'string' && c in after.chips) : [],
      askFirst: r.askFirst === true,
      offered: r.status === 'requested' && r.offered === true,
      notMet: r.status === 'confirmed' && r.notMet === true,
      suggests: r.status === 'declined' ? str(r.suggests) : '',
      passOn: str(r.passOn)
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

/** F21: has its time passed? @param {{ startsAt: string | null }} b @param {number} now */
export const isPast = (b, now) => !!b.startsAt && Date.parse(b.startsAt) <= now;
/** HP-29: a confirmed session whose time has passed. @param {Booking} b @param {number} now */
export const canRate = (b, now) => b.status === 'confirmed' && isPast(b, now);

/** The line for a booking at this moment: a time that passed never reads as still to come. @param {Booking} b @param {number} now */
export function bookingLine(b, now) {
  if (b.notMet) return cfg.past.notMet;
  if (b.offered) return isPast(b, now) ? cfg.past.offered : cfg.statusLabels.offered;
  if (!isPast(b, now)) return statusLabel(b.status);
  return b.status === 'requested' ? cfg.past.requested : b.status === 'confirmed' ? cfg.past.confirmed : statusLabel(b.status);
}

/** The real day and time in South Africa; the words it was booked with only when no exact time was saved. @param {Booking} b */
export function when(b) {
  if (!b.startsAt) return `${b.day} ${b.time}`.trim();
  return new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(b.startsAt));
}

/**
 * F21, the other changes to his bookings (move, remind, rate, the two questions). ok only when the server says so; 'offline' when it never answered.
 * @param {FetchFn} fetchFn @param {Record<string, unknown>} body @param {number} [ms]
 * @returns {Promise<{ ok: true } | { ok: false, reason: string }>}
 */
export async function changeBooking(fetchFn, body, ms = cfg.timeoutMs) {
  try {
    const res = await withTimeout(fetchFn, '/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, ms);
    const j = await res.json().catch(() => null);
    if (res.ok && j?.ok === true) return { ok: true };
    return { ok: false, reason: typeof j?.reason === 'string' && (res.status < 500 || j.reason === 'busy') ? j.reason : 'offline' }; // no readable answer: it may have been saved
  } catch { return { ok: false, reason: 'offline' }; }
}

/** What to say when a change did not go through. @param {string} reason */
export const whyBooking = (reason) => /** @type {Record<string, string>} */ (cfg.why)[reason] ?? cfg.why.error;

/** @typedef {{ dow: string, d: string | number, times: { time: string, at: string, off?: boolean }[] }} OpenDay */
/**
 * HP-28: the times this professional still has open.
 * @param {FetchFn} fetchFn @param {string} handle @param {number} [ms]
 * @returns {Promise<{ state: 'ok', days: { day: string, label: string, times: { time: string, at: string }[] }[] } | { state: 'gone' | 'error' }>}
 */
export async function openTimes(fetchFn, handle, ms = cfg.timeoutMs) {
  try {
    const res = await withTimeout(fetchFn, `/api/experts/${encodeURIComponent(handle)}/availability`, {}, ms);
    if (res.status === 404) return { state: 'gone' };
    const j = await res.json();
    if (!res.ok || !Array.isArray(j?.days)) return { state: 'error' };
    const open = /** @type {OpenDay[]} */ (j.days).map((d) => ({ day: `${d.dow} ${d.d}`, label: `${d.dow} ${d.d}`, times: d.times.filter((t) => !t.off) }));
    return { state: 'ok', days: open.filter((d) => d.times.length) };
  } catch { return { state: 'error' }; }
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
    return { ok: false, reason: typeof body?.reason === 'string' && res.status < 500 ? body.reason : 'network' }; // no readable answer: it may have been cancelled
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
