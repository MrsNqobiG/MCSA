import { randomBytes } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notify } from './notifications';
import { rememberCommunityRoom } from './posts';
import { HAS_MODERATOR } from './firesides';
import cfg from '../../../config/firesides.v0.json';
import timeCfg from '../../../config/bookings.v0.json';

/**
 * L613 (session C, step 3: Firesides). Screens List v1:
 *  - N7 "Start a Fireside" is a REQUEST. Staff (moderators, admins) decide with a note he can read; an approval assigns a
 *    room moderator who holds it (Δ077) and opens a real, open room. Names are life-and-interest words, never diagnosis,
 *    and a moderator approves the name (Δ138): the server checks only the shape of a name; a person judges its meaning.
 *  - MJ-04 rules and pins: house rules until the room moderator writes his own; pins are a post of the room or a titled
 *    resource (http/https link at most); only the room's moderator, an admin, or a verified expert pins (only the
 *    moderator or an admin writes rules).
 *  - N11 the weekly Fireside: a weekday, a time (South African time), three opening questions; upcoming / live (the
 *    hour) / ended; it does not start without its moderator.
 * Join and leave stay silent (H7, H14): nothing here notifies anyone about membership. No AI anywhere.
 */
export const HOUSE_RULES: readonly string[] = cfg.houseRules;
type Staff = { accountId: string; role: string };
const DECIDERS: ReadonlySet<string> = new Set(['moderator', 'admin']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// letters (any script), digits, spaces and a little punctuation: words, never markup
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’&,.+-]{1,38}[\p{L}\p{N}.)+]$|^[\p{L}\p{N}][\p{L}\p{N} '’&,.+-]{1,38}$/u;
const MAX_OPEN = 3;
/** pins per room (safety review of L616: unbounded before) */
export const MAX_PINS = 20;

type Words = { name: string; purpose: string; language: string };
function clean(r: Words): { ok: true; words: Words } | { ok: false; reason: 'bad_name' | 'bad_request' } {
  const name = String(r.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 40 || !NAME.test(name)) return { ok: false, reason: 'bad_name' };
  const purpose = String(r.purpose ?? '').trim(), language = String(r.language ?? '').trim();
  if (!purpose || purpose.length > 300 || !language || language.length > 20) return { ok: false, reason: 'bad_request' };
  return { ok: true, words: { name, purpose, language } };
}

export async function requestFireside(accountId: string, r: Words):
  Promise<{ ok: true; id: string } | { ok: false; reason: 'bad_name' | 'bad_request' | 'too_many_open' }> {
  const c = clean(r);
  if (!c.ok) return c;
  const { name, purpose, language } = c.words;
  const op = await getPool('operational').connect();
  let id: string;
  try {
    await op.query('BEGIN'); await op.query(`SELECT pg_advisory_xact_lock(hashtextextended('fireside-request:' || $1::text, 0))`, [accountId]); // F414: one at a time for each man
    const waiting = (await op.query(`SELECT id, name, purpose, language FROM operational.fireside_requests WHERE account_id = $1 AND status = 'requested'`, [accountId])).rows;
    // F215: the same request again, still waiting: his phone never got the first answer. One request, not two
    const same = waiting.find((w) => w.name === name && w.purpose === purpose && w.language === language);
    if (same || waiting.length >= MAX_OPEN) { await op.query('ROLLBACK'); return same ? { ok: true, id: same.id } : { ok: false, reason: 'too_many_open' }; }
    id = (await op.query(`INSERT INTO operational.fireside_requests (account_id, name, purpose, language) VALUES ($1, $2, $3, $4) RETURNING id`, [accountId, name, purpose, language])).rows[0].id;
    await op.query('COMMIT');
  } catch (e) { await op.query('ROLLBACK').catch(() => {}); throw e; } finally { op.release(); }
  await auditEvent(accountId, 'fireside.requested', { requestId: id }); // ids only
  return { ok: true, id };
}

/** F216 (N60): he changes the request staff sent back, and it waits again. Only his, only while it is with him; the same words again (a lost answer) are the same yes. */
export async function changeRequest(accountId: string, id: string, r: Words): Promise<{ ok: true; id: string } | { ok: false; reason: 'bad_name' | 'bad_request' | 'not_found' }> {
  const c = clean(r);
  if (!c.ok) return c;
  if (!UUID.test(id)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational'), { name, purpose, language } = c.words;
  const done = (await op.query(
    `UPDATE operational.fireside_requests SET name = $3, purpose = $4, language = $5, status = 'requested', decided_by = NULL, decided_at = NULL
      WHERE id = $2 AND account_id = $1 AND status = 'changes'`, [accountId, id, name, purpose, language])).rowCount;
  if (done) { await auditEvent(accountId, 'fireside.request_changed', { requestId: id }); return { ok: true, id }; } // ids only
  const same = (await op.query(
    `SELECT 1 FROM operational.fireside_requests WHERE id = $2 AND account_id = $1 AND status = 'requested' AND reason IS NOT NULL AND name = $3 AND purpose = $4 AND language = $5`,
    [accountId, id, name, purpose, language])).rowCount;
  return same ? { ok: true, id } : { ok: false, reason: 'not_found' };
}

export async function myRequests(accountId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT id, name, purpose, language, status, reason, room_id AS "roomId", created_at AS "createdAt" FROM operational.fireside_requests
      WHERE account_id = $1 ORDER BY created_at DESC LIMIT 20`, [accountId]);
  return rows.map((r) => ({ ...r, reason: r.status === 'declined' || r.status === 'changes' ? r.reason : null })) as { id: string; name: string; purpose: string; language: string; status: string; reason: string | null; roomId: string | null }[];
}

/** For staff: open requests, oldest first. The requester's handle is shown (his pseudonym, as the rooms show it). */
export async function openRequests(staff: Staff) {
  if (!DECIDERS.has(staff.role)) return [];
  const { rows } = await getPool('operational').query(
    `SELECT q.id, q.name, q.purpose, q.language, q.reason AS asked, q.created_at AS "createdAt", a.handle, q.account_id AS author FROM operational.fireside_requests q
       JOIN operational.accounts a ON a.id = q.account_id WHERE q.status = 'requested' ORDER BY q.created_at LIMIT 50`);
  return rows as { id: string; name: string; purpose: string; language: string; asked: string | null; handle: string; author: string }[];
}

export async function decideRequest(staff: Staff, requestId: string, d: { decision: 'approved' | 'declined' | 'changes'; note: string; moderatorHandle?: string; description?: string }):
  Promise<{ ok: true; roomId?: string } | { ok: false; reason: 'forbidden' | 'not_found' | 'note_required' | 'not_a_moderator' | 'description_required' }> {
  if (!DECIDERS.has(staff.role)) return { ok: false, reason: 'forbidden' };
  const note = String(d.note ?? '').trim();
  if (!note || note.length > 300) return { ok: false, reason: 'note_required' };
  if (!UUID.test(requestId)) return { ok: false, reason: 'not_found' };
  // security review (differential, 11 Nov): his purpose was a note to staff, never public; the room's public description is
  // the moderator's own words, written when he approves
  const description = String(d.description ?? '').trim();
  if (d.decision === 'approved' && (!description || description.length > 300)) return { ok: false, reason: 'description_required' };
  const op = getPool('operational');
  let holder: string | null = null;
  if (d.decision === 'approved') {
    const m = (await op.query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'moderator' AND deletion_requested_at IS NULL`, [String(d.moderatorHandle ?? '')])).rows[0];
    if (!m) return { ok: false, reason: 'not_a_moderator' };
    holder = m.id;
  }
  const client = await op.connect();
  let roomId: string | undefined, requester: string;
  try {
    await client.query('BEGIN');
    const q = (await client.query(`SELECT account_id, name, purpose FROM operational.fireside_requests WHERE id = $1 AND status = 'requested' FOR UPDATE`, [requestId])).rows[0];
    if (!q) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    requester = q.account_id;
    if (d.decision === 'approved') {
      roomId = 'c-' + randomBytes(5).toString('hex');
      await client.query(
        `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, tier, adults_only, held_by, community)
         VALUES ($1, $2, $3, true, NULL, false, 'open', false, $4, true)`, [roomId, q.name, description, holder]);
    }
    await client.query(
      `UPDATE operational.fireside_requests SET status = $2, reason = $3, decided_by = $4, decided_at = now(), room_id = $5 WHERE id = $1`,
      [requestId, d.decision, note, staff.accountId, roomId ?? null]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (roomId) rememberCommunityRoom({ id: roomId, name: (await getPool('operational').query(`SELECT name FROM operational.rooms WHERE id = $1`, [roomId])).rows[0]?.name ?? '', desc: description }); // L624
  await auditEvent(staff.accountId, 'fireside.request_decided', { requestId, decision: d.decision });
  void notify(requester, 'System', d.decision === 'approved' ? 'Your Fireside request was approved. It is open now.'
    : d.decision === 'changes' ? 'The team asks you to change something in your Fireside request. Their note is on it.' : 'Your Fireside request was not approved this time. The reason is on the request.', requestId, 'fireside_request');
  return { ok: true, ...(roomId ? { roomId } : {}) };
}

/** The open community rooms (from approved requests): what the phone adds to its room list. Never a member count. */
export async function communityRooms() {
  const { rows } = await getPool('operational').query(
    `SELECT id, name, description AS desc FROM operational.rooms WHERE community AND tier = 'open' ORDER BY name`);
  return rows as { id: string; name: string; desc: string }[];
}

/** F458 (MD-25) — Firesides whose moderator has gone, for another one to take over. A private one that never had a moderator is not here: opening it is
 *  a decision of its own. Crews have their own (crews.ts). */
export const FIRESIDE_ALONE = `r.tier <> 'crew' AND (r.held_by IS NOT NULL OR r.community) AND NOT ${HAS_MODERATOR}`;
export async function firesidesAlone(staff: Staff): Promise<{ id: string; name: string }[]> {
  if (!DECIDERS.has(staff.role)) return [];
  return (await getPool('operational').query(`SELECT r.id, r.name FROM operational.rooms r WHERE ${FIRESIDE_ALONE} ORDER BY r.name LIMIT 50`)).rows;
}
export async function takeFireside(staff: Staff, id: string): Promise<boolean> {
  if (!DECIDERS.has(staff.role)) return false;
  const op = getPool('operational'), was = (await op.query(`SELECT r.held_by FROM operational.rooms r WHERE r.id = $1 AND ${FIRESIDE_ALONE}`, [id])).rows[0];
  if (!was) return false;
  // of two who press at once the second finds another holder than he read, and is told no
  const r = await op.query(
    `UPDATE operational.rooms r SET held_by = m.id FROM operational.accounts m WHERE r.id = $1 AND m.id = $2 AND m.role IN ('moderator', 'admin') AND m.deletion_requested_at IS NULL AND r.held_by IS NOT DISTINCT FROM $3`, [id, staff.accountId, was.held_by]);
  if (r.rowCount) await auditEvent(staff.accountId, 'fireside.held', {}); // never which: a private one says something about the men in it
  return (r.rowCount ?? 0) > 0;
}

async function canEditRoom(staff: Staff, roomId: string): Promise<boolean> {
  if (roomId.startsWith('k-')) return false; // F7: a crew has its charter, not room rules or pins
  if (staff.role === 'admin') return true;
  if (staff.role !== 'moderator') return false;
  const r = (await getPool('operational').query(`SELECT held_by FROM operational.rooms WHERE id = $1`, [roomId])).rows[0];
  return Boolean(r && r.held_by === staff.accountId);
}
async function canPin(staff: Staff, roomId: string): Promise<boolean> {
  if (await canEditRoom(staff, roomId)) return true;
  if (staff.role !== 'expert') return false;
  // security review of L613: a verified expert pins only in an OPEN room (never a sensitive room or a private Fireside)
  const r = (await getPool('operational').query(
    `SELECT 1 FROM operational.accounts a, operational.rooms rm WHERE a.id = $1 AND a.role = 'expert' AND a.expert_status = 'verified' AND rm.id = $2 AND rm.tier = 'open' AND NOT rm.sensitive`,
    [staff.accountId, roomId])).rowCount;
  return (r ?? 0) > 0;
}

export async function setRules(staff: Staff, roomId: string, rules: string[]): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_rules' }> {
  if (!(await canEditRoom(staff, roomId))) return { ok: false, reason: 'forbidden' };
  const clean = (rules ?? []).map((x) => String(x).trim()).filter(Boolean);
  if (!clean.length || clean.length > 10 || clean.some((x) => x.length > 200)) return { ok: false, reason: 'bad_rules' };
  await getPool('operational').query(
    `INSERT INTO operational.room_rules (room_id, rules, updated_by) VALUES ($1, $2, $3)
     ON CONFLICT (room_id) DO UPDATE SET rules = EXCLUDED.rules, updated_by = EXCLUDED.updated_by, updated_at = now(), captured_at = now()`, [roomId, clean, staff.accountId]);
  await auditEvent(staff.accountId, 'room.rules_set', {});
  return { ok: true };
}

export async function pin(staff: Staff, roomId: string, p: { postId?: string; title?: string; url?: string }):
  Promise<{ ok: true; id: string } | { ok: false; reason: 'forbidden' | 'bad_pin' | 'not_found' | 'too_many_pins' }> {
  if (!(await canPin(staff, roomId))) return { ok: false, reason: 'forbidden' };
  const op = getPool('operational');
  if ((await op.query(`SELECT count(*)::int n FROM operational.room_pins WHERE room_id = $1`, [roomId])).rows[0].n >= MAX_PINS) return { ok: false, reason: 'too_many_pins' };
  if (p.postId) {
    if (!UUID.test(p.postId)) return { ok: false, reason: 'not_found' };
    // security review of L613: a Trusted post (L609) is never pinned: a pin shows its words to everyone who reads the room
    const ok = (await op.query(`SELECT 1 FROM operational.posts WHERE id = $1 AND room_id = $2 AND NOT hidden AND deleted_at IS NULL AND visibility <> 'trusted' AND parent_id IS NULL`, [p.postId, roomId])).rowCount;
    if (!ok) return { ok: false, reason: 'not_found' };
    const { rows } = await op.query(`INSERT INTO operational.room_pins (room_id, post_id, pinned_by) VALUES ($1, $2, $3) RETURNING id`, [roomId, p.postId, staff.accountId]);
    await auditEvent(staff.accountId, 'room.pinned', {});
    return { ok: true, id: rows[0].id };
  }
  const title = String(p.title ?? '').trim();
  const url = p.url === undefined || p.url === '' ? null : String(p.url);
  if (!title || title.length > 120 || (url !== null && (!/^https?:\/\/[^\s<>"']+$/.test(url) || url.length > 500))) return { ok: false, reason: 'bad_pin' };
  const { rows } = await op.query(`INSERT INTO operational.room_pins (room_id, title, url, pinned_by) VALUES ($1, $2, $3, $4) RETURNING id`, [roomId, title, url, staff.accountId]);
  await auditEvent(staff.accountId, 'room.pinned', {}); // never the words
  return { ok: true, id: rows[0].id };
}

export async function unpin(staff: Staff, pinId: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' }> {
  if (!UUID.test(pinId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const r = (await op.query(`SELECT room_id, pinned_by FROM operational.room_pins WHERE id = $1`, [pinId])).rows[0];
  if (!r) return { ok: false, reason: 'not_found' };
  if (!(r.pinned_by === staff.accountId && (await canPin(staff, r.room_id))) && !(await canEditRoom(staff, r.room_id))) return { ok: false, reason: 'forbidden' }; // F261: a professional can take off his own
  if ((await op.query(`DELETE FROM operational.room_pins WHERE id = $1`, [pinId])).rowCount) await auditEvent(staff.accountId, 'room.unpinned', {});
  return { ok: true };
}

/** F261 (PR-40): the open Firesides a verified professional may pin in, and what he pinned there himself. */
export async function pinsOf(expertId: string): Promise<{ rooms: { id: string; name: string }[]; mine: { id: string; title: string; url: string | null; room: string }[] }> {
  const op = getPool('operational'), [rooms, mine] = await Promise.all([
    op.query(`SELECT id, name FROM operational.rooms WHERE tier = 'open' AND NOT sensitive AND NOT wall AND id NOT LIKE 'k-%' ORDER BY name`),
    op.query(`SELECT p.id, p.title, p.url, r.name AS room FROM operational.room_pins p JOIN operational.rooms r ON r.id = p.room_id WHERE p.pinned_by = $1 AND p.title IS NOT NULL AND r.tier = 'open' AND NOT r.sensitive ORDER BY r.name, p.created_at`, [expertId])]);
  return { rooms: rooms.rows, mine: mine.rows };
}

/** F255 (MD-04): one place up. `created_at` is only the place in the list, so the two swap it; `captured_at` still says when each was pinned. Skips a pin men can't see (its post is gone), or his press would change nothing. */
export async function pinUp(staff: Staff, pinId: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'first' }> {
  if (!UUID.test(pinId)) return { ok: false, reason: 'not_found' };
  const roomId = (await getPool('operational').query('SELECT room_id FROM operational.room_pins WHERE id = $1', [pinId])).rows[0]?.room_id as string | undefined;
  if (!roomId) return { ok: false, reason: 'not_found' };
  if (!(await canEditRoom(staff, roomId))) return { ok: false, reason: 'forbidden' };
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN'); await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`room-pins:${roomId}`]);
    const pins = (await rulesAndPins(roomId)).pins.map((p) => p.id), at = pins.indexOf(pinId);
    if (at > 0) await c.query(`UPDATE operational.room_pins p SET created_at = o.created_at FROM operational.room_pins o WHERE (p.id = $1 AND o.id = $2) OR (p.id = $2 AND o.id = $1)`, [pinId, pins[at - 1]]);
    await c.query('COMMIT');
    if (at < 1) return { ok: false, reason: at ? 'not_found' : 'first' };
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(staff.accountId, 'room.pins_moved', {});
  return { ok: true };
}

/** MJ-04 for anyone who can see the room: who holds it, the rules, the pins (a pinned post shows its own words). */
export async function rulesAndPins(roomId: string) {
  const op = getPool('operational');
  const room = (await op.query(`SELECT a.handle FROM operational.rooms r LEFT JOIN operational.accounts a ON a.id = r.held_by AND ${HAS_MODERATOR} WHERE r.id = $1`, [roomId])).rows[0];
  const rules = (await op.query(`SELECT rules FROM operational.room_rules WHERE room_id = $1`, [roomId])).rows[0]?.rules as string[] | undefined;
  const pins = (await op.query(
    `SELECT p.id, COALESCE(p.title, left(x.body, 120)) AS title, p.url, p.post_id AS "postId", a.role AS "byRole"
       FROM operational.room_pins p
       LEFT JOIN operational.posts x ON x.id = p.post_id AND NOT x.hidden AND x.deleted_at IS NULL AND x.visibility <> 'trusted'
         AND NOT EXISTS (SELECT 1 FROM operational.accounts xa WHERE xa.id = x.account_id AND xa.deletion_requested_at IS NOT NULL)
       LEFT JOIN operational.accounts a ON a.id = p.pinned_by
      WHERE p.room_id = $1 AND (p.post_id IS NULL OR x.id IS NOT NULL) ORDER BY p.created_at, p.id`, [roomId])).rows;
  return { heldBy: (room?.handle as string | undefined) ?? null, own: Boolean(rules), house: [...HOUSE_RULES], rules: rules ?? [...HOUSE_RULES], pins: pins as { id: string; title: string; url: string | null; postId: string | null; byRole: string }[] };
}

const HOUR = 3_600_000;

export async function setRitual(staff: Staff, roomId: string, r: { weekday: number; time: string; questions: string[] }, now = new Date()): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_ritual' | 'ran_today' }> {
  if (!(await canEditRoom(staff, roomId))) return { ok: false, reason: 'forbidden' };
  const qs = (r.questions ?? []).map((x) => String(x).trim());
  if (!Number.isInteger(r.weekday) || r.weekday < 0 || r.weekday > 6 || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(r.time) || qs.length !== 3 || qs.some((x) => !x || x.length > 160)) return { ok: false, reason: 'bad_ritual' };
  const today = new Date(now.getTime() + timeCfg.utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
  // F10: the day and time stand still while it is open and for the rest of a day it ran on, or men would lose the hour they are in
  const { rowCount } = await getPool('operational').query(
    `INSERT INTO operational.fireside_rituals (room_id, weekday, time, questions, updated_by) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (room_id) DO UPDATE SET weekday = EXCLUDED.weekday, time = EXCLUDED.time, questions = EXCLUDED.questions, updated_by = EXCLUDED.updated_by, updated_at = now(), captured_at = now()
     WHERE (fireside_rituals.weekday, fireside_rituals.time) = (EXCLUDED.weekday, EXCLUDED.time)
        OR NOT EXISTS (SELECT 1 FROM operational.fireside_ritual_opens o WHERE o.room_id = $1 AND (o.day = $6 OR (o.closed_at IS NULL AND o.opened_at > $7)))`,
    [roomId, r.weekday, r.time, qs, staff.accountId, today, new Date(now.getTime() - HOUR)]);
  return rowCount ? { ok: true } : { ok: false, reason: 'ran_today' };
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** N11: this week's Fireside for the room, or null when none is set. South African time. F10: it is live only once its moderator has
 *  opened it, for an hour or until he closes it; one he never opened did not happen, so the next one is next week's. */
export type Weekly = { state: 'upcoming' | 'live' | 'ended' | 'no_moderator'; /** false: nobody holds the room */ held: boolean; day: string; time: string; questions: string[]; startsAt: string; openedAt: string | null; endsAt: string | null };
async function thisWeek(roomId: string, now: Date) {
  const r = (await getPool('operational').query(`SELECT f.weekday, f.time, f.questions, CASE WHEN ${HAS_MODERATOR} THEN r.held_by END AS held_by FROM operational.fireside_rituals f JOIN operational.rooms r ON r.id = f.room_id WHERE f.room_id = $1`, [roomId])).rows[0];
  if (!r) return null;
  const off = timeCfg.utcOffsetMinutes * 60_000;
  const local = new Date(now.getTime() + off);
  const [h, m] = (r.time as string).split(':').map(Number);
  const back = (local.getUTCDay() - r.weekday + 7) % 7; // days since this week's occurrence
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back);
  return { r, start: midnight + h * HOUR + m * 60_000 - off, day: new Date(midnight).toISOString().slice(0, 10) };
}
export async function weeklyBanner(roomId: string, now: Date = new Date()): Promise<Weekly | null> {
  const w = await thisWeek(roomId, now);
  if (!w) return null;
  const t = now.getTime(), o = (await getPool('operational').query(`SELECT opened_at, closed_at FROM operational.fireside_ritual_opens WHERE room_id = $1 AND day = $2`, [roomId, w.day])).rows[0];
  const end = o ? (o.closed_at ?? new Date(o.opened_at.getTime() + HOUR)).getTime() : 0;
  const state = !w.r.held_by ? 'no_moderator' : t < w.start ? 'upcoming'
    : o ? (t < end ? 'live' : t < w.start + 12 * HOUR ? 'ended' : 'upcoming') : t < w.start + HOUR ? 'no_moderator' : 'upcoming';
  const shown = o && (state === 'live' || state === 'ended');
  return { state, held: Boolean(w.r.held_by), day: DAYS[w.r.weekday], time: w.r.time as string, questions: w.r.questions as string[],
    startsAt: new Date(state === 'upcoming' && t >= w.start ? w.start + 7 * 86_400_000 : w.start).toISOString(),
    openedAt: shown ? o.opened_at.toISOString() : null, endsAt: shown ? new Date(end).toISOString() : null };
}

/** The moderator is there: he opens it within the hour it is set for. Closing ends it early; it does not open again that day. */
export async function runWeekly(staff: Staff, roomId: string, on: boolean, now = new Date()): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_now' }> {
  if (!(await canEditRoom(staff, roomId))) return { ok: false, reason: 'forbidden' };
  const w = await thisWeek(roomId, now), t = now.getTime();
  if (!w) return { ok: false, reason: 'not_now' };
  const op = getPool('operational');
  if (on) {
    if (w.r.held_by !== staff.accountId) return { ok: false, reason: 'forbidden' }; // not even an admin: the page says the moderator is here
    if (t < w.start || t >= w.start + HOUR) return { ok: false, reason: 'not_now' };
    const r = await op.query(`INSERT INTO operational.fireside_ritual_opens (room_id, day, opened_by, opened_at) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING day`, [roomId, w.day, staff.accountId, now]);
    if (!r.rowCount) return { ok: false, reason: 'not_now' };
  } else {
    const r = await op.query(`UPDATE operational.fireside_ritual_opens SET closed_at = $3 WHERE room_id = $1 AND day = $2 AND closed_at IS NULL AND opened_at > $4 RETURNING day`, [roomId, w.day, now, new Date(t - HOUR)]);
    if (!r.rowCount) return { ok: false, reason: 'not_now' };
  }
  await auditEvent(staff.accountId, on ? 'room.weekly_opened' : 'room.weekly_closed', {});
  return { ok: true };
}
