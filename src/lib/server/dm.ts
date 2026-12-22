import dmCfg from '../../../config/dm.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { env } from './env';

/**
 * M5.4 — direct messages with the MDR's safety design (Option B). OPERATIONAL store only.
 *  - who may open a thread: a MEMBER with a verified EXPERT (expert-first; an expert never initiates —
 *    OPEN in the MDR); a member with a member only after the earned unlock AND only with a man he has
 *    already talked with in a room (both posted in the same room, or one replied to the other);
 *  - age: AGE_POLICY must be 18_PLUS and the account must hold the 18+ attestation record;
 *  - Block is easy and mutual in effect; rate limits on new threads and messages;
 *  - bodies never reach the audit log (ids only), analytics or the crisis layer; the design's distress
 *    nudge on a draft runs on the phone, not here.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Acc = { id: string; handle: string; role: string; expertStatus: string; deleted: boolean; attested: boolean; createdAt: Date };

async function account(where: 'id' | 'handle', v: string): Promise<Acc | null> {
  const r = await getPool('operational').query(
    `SELECT a.id, a.handle, a.role, a.expert_status, a.deletion_requested_at IS NOT NULL AS deleted, a.created_at,
            EXISTS (SELECT 1 FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'attest_18_plus' AND c.granted) AS attested
       FROM operational.accounts a WHERE ${where === 'id' ? 'a.id = $1' : 'lower(a.handle) = lower($1)'}`, [v]);
  const a = r.rows[0];
  return a ? { id: a.id, handle: a.handle, role: a.role, expertStatus: a.expert_status, deleted: a.deleted, attested: a.attested, createdAt: a.created_at } : null;
}
const isExpert = (a: Acc) => a.role === 'expert' && a.expertStatus === 'verified';
const isStaff = (a: Acc) => a.role === 'moderator' || a.role === 'admin' || isExpert(a);

/** The earned unlock, and the five marks the design shows on A21. */
export async function unlockState(accountId: string): Promise<{ unlocked: boolean; marks: boolean[] }> {
  const op = getPool('operational');
  const r = (await op.query(
    `SELECT (SELECT count(*)::int FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id AND NOT r.wall WHERE p.account_id = $1 AND p.deleted_at IS NULL AND NOT p.is_demo) AS posts,
            (SELECT count(DISTINCT p.room_id)::int FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id AND NOT r.wall WHERE p.account_id = $1 AND p.deleted_at IS NULL AND NOT p.is_demo) AS rooms, -- F2: a wall is not a room
            (SELECT count(*)::int FROM operational.room_members m JOIN operational.rooms r ON r.id = m.room_id WHERE m.account_id = $1 AND r.tier NOT IN ('private', 'crew')) AS joined, -- L407: a private Fireside never counts towards anything
            EXTRACT(EPOCH FROM (now() - a.created_at)) / 86400 AS days, a.role, a.expert_status
       FROM operational.accounts a WHERE a.id = $1`, [accountId])).rows[0];
  if (!r) return { unlocked: false, marks: [false, false, false, false, false] };
  const u = dmCfg.unlock;
  const marks = [r.posts >= 1, r.posts >= u.minPosts, r.rooms >= u.minRooms, r.joined >= 1, Number(r.days) >= u.minAccountDays];
  const staff = r.role === 'moderator' || r.role === 'admin' || (r.role === 'expert' && r.expert_status === 'verified');
  return { unlocked: staff || marks.every(Boolean), marks };
}

async function blocked(x: string, y: string): Promise<boolean> {
  const r = await getPool('operational').query(`SELECT 1 FROM operational.dm_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1) LIMIT 1`, [x, y]);
  return (r.rowCount ?? 0) > 0;
}

/** HIS block only. The other direction is never told to him, as a flag, a reason or a changed screen (G35). */
async function blockedByMe(meId: string, otherId: string): Promise<boolean> {
  const r = await getPool('operational').query(`SELECT 1 FROM operational.dm_blocks WHERE blocker_id = $1 AND blocked_id = $2`, [meId, otherId]);
  return (r.rowCount ?? 0) > 0;
}

async function talkedInARoom(x: string, y: string): Promise<boolean> {
  const r = await getPool('operational').query(
    `SELECT 1 FROM operational.posts p1 JOIN operational.posts p2 ON p2.room_id = p1.room_id JOIN operational.rooms r ON r.id = p1.room_id AND NOT r.wall
      WHERE p1.account_id = $1 AND p2.account_id = $2 AND p1.deleted_at IS NULL AND p2.deleted_at IS NULL AND NOT p1.is_demo AND NOT p2.is_demo LIMIT 1`, [x, y]);
  return (r.rowCount ?? 0) > 0;
}

/** Why a thread may (not) be opened — every rule of the safety design, in order. `header`: only the "Met in" words of a
 *  thread that exists, so a block does not change them. */
export async function mayOpen(meId: string, other: Acc, header = false): Promise<{ ok: true; metIn: string } | { ok: false; reason: string }> {
  if (env().AGE_POLICY !== '18_PLUS') return { ok: false, reason: 'age_policy' };
  const me = await account('id', meId);
  if (!me || me.deleted) return { ok: false, reason: 'not_found' };
  if (!me.attested || !other.attested) return { ok: false, reason: 'age_attestation' };
  if (other.deleted || other.id === me.id) return { ok: false, reason: 'not_found' };
  // G35: a man who was blocked gets the same answer as for a handle that does not exist
  if (!header && (await blocked(me.id, other.id))) return { ok: false, reason: (await blockedByMe(me.id, other.id)) ? 'blocked' : 'not_found' };
  if (isExpert(other)) return { ok: true, metIn: 'an expert you reached out to' };
  if (isStaff(me) && !isExpert(other)) {
    // an expert or moderator never initiates with a member (MDR: OPEN); he may only answer a thread the member opened
    const t = await getPool('operational').query(`SELECT 1 FROM operational.dm_threads WHERE a_id = LEAST($1::uuid, $2::uuid) AND b_id = GREATEST($1::uuid, $2::uuid) AND opened_by = $2`, [me.id, other.id]);
    return (t.rowCount ?? 0) > 0 ? { ok: true, metIn: 'he reached out' } : { ok: false, reason: 'staff_never_initiates' };
  }
  if (!(await unlockState(me.id)).unlocked) return { ok: false, reason: 'locked' };
  if (other.role !== 'member') return { ok: false, reason: 'not_found' };
  if (!(await talkedInARoom(me.id, other.id))) return { ok: false, reason: 'not_met' };
  // L417 (security review of L415): a private Fireside is never named in a DM header (Δ082: "Met in a Fireside"), and a
  // sensitive room is never named either; an open room he shares is preferred, so the header says no more than it must
  const room = (await getPool('operational').query(
    `SELECT r.name, r.tier FROM operational.posts p1 JOIN operational.posts p2 ON p2.room_id = p1.room_id JOIN operational.rooms r ON r.id = p1.room_id AND NOT r.wall
      WHERE p1.account_id = $1 AND p2.account_id = $2 ORDER BY (r.tier = 'open') DESC, p1.created_at DESC LIMIT 1`, [me.id, other.id])).rows[0];
  const metIn = !room ? 'a room' : room.tier === 'private' ? 'a Fireside' : room.tier === 'crew' ? 'a crew' : room.tier === 'sensitive' ? 'a room' : room.name;
  return { ok: true, metIn };
}

export async function openThread(meId: string, otherHandle: string): Promise<{ ok: true; threadId: string; handle: string; metIn: string } | { ok: false; reason: string }> {
  const other = await account('handle', otherHandle);
  if (!other) return { ok: false, reason: 'not_found' };
  const may = await mayOpen(meId, other);
  if (!may.ok) return may;
  const op = getPool('operational');
  const existing = (await op.query(`SELECT id FROM operational.dm_threads WHERE a_id = LEAST($1::uuid, $2::uuid) AND b_id = GREATEST($1::uuid, $2::uuid)`, [meId, other.id])).rows[0];
  if (existing) return { ok: true, threadId: existing.id, handle: other.handle, metIn: may.metIn };
  const today = (await op.query(`SELECT count(*)::int n FROM operational.dm_threads WHERE opened_by = $1 AND created_at > now() - interval '1 day'`, [meId])).rows[0].n;
  if (today >= dmCfg.maxNewThreadsPerDay) return { ok: false, reason: 'rate_limited' };
  const { rows } = await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [meId, other.id]);
  await auditEvent(meId, 'dm.thread_opened', { threadId: rows[0].id, withRole: other.role }); // ids and a role, never a handle or a word
  return { ok: true, threadId: rows[0].id, handle: other.handle, metIn: may.metIn };
}

/** A19 — his threads: the other man's handle and role, when, the last line (his own thread's content, for him). */
export async function threads(meId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT t.id, a.handle, a.role, a.expert_status AS "expertStatus", t.last_at AS "lastAt", t.opened_by = $1 AS "openedByMe",
            (SELECT m.body FROM operational.dm_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS last,
            EXISTS (SELECT 1 FROM operational.dm_messages m WHERE m.thread_id = t.id AND m.sender_id <> $1 AND m.read_at IS NULL) AS unread
       FROM operational.dm_threads t JOIN operational.accounts a ON a.id = CASE WHEN t.a_id = $1 THEN t.b_id ELSE t.a_id END
      WHERE ($1 = t.a_id OR $1 = t.b_id) AND a.deletion_requested_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = $1 AND b.blocked_id = a.id) OR (b.blocker_id = a.id AND b.blocked_id = $1))
      ORDER BY t.last_at DESC LIMIT 50`, [meId]);
  return rows.map((r) => ({ id: r.id, handle: r.handle, expert: r.role === 'expert' && r.expertStatus === 'verified', lastAt: r.lastAt, last: r.last ?? '', unread: r.unread, openedByMe: r.openedByMe }));
}

async function participant(meId: string, threadId: string) {
  if (!UUID.test(threadId)) return null;
  const r = await getPool('operational').query(
    `SELECT t.id, CASE WHEN t.a_id = $1 THEN t.b_id ELSE t.a_id END AS other_id, t.opened_by FROM operational.dm_threads t WHERE t.id = $2 AND ($1 = t.a_id OR $1 = t.b_id)`, [meId, threadId]);
  return r.rows[0] ?? null;
}

/** A20 — the messages of one thread, for a participant only; marks the other man's messages read. */
export async function messages(meId: string, threadId: string) {
  const t = await participant(meId, threadId);
  if (!t) return null;
  const op = getPool('operational');
  const other = await account('id', t.other_id);
  const { rows } = await op.query(`SELECT id, sender_id = $1 AS mine, body, created_at AS "createdAt" FROM operational.dm_messages WHERE thread_id = $2 ORDER BY created_at LIMIT 500`, [meId, threadId]);
  await op.query(`UPDATE operational.dm_messages SET read_at = now() WHERE thread_id = $1 AND sender_id <> $2 AND read_at IS NULL`, [threadId, meId]);
  const isBlocked = other ? await blockedByMe(meId, other.id) : false;
  const may = other ? await mayOpen(meId, other, true) : null;
  const metIn = !may ? '' : may.ok ? may.metIn : t.opened_by === meId ? 'a thread you opened' : 'he reached out';
  return { threadId, handle: other?.handle ?? '', expert: other ? isExpert(other) : false, metIn, blocked: isBlocked, messages: rows };
}

/**
 * MS-05 — who the thread is with, for a participant only. Unlike messages() it reads no message and marks nothing read.
 * `blockedByMe` is HIS block only (never that the other man blocked him); Δ082: the room he was met in is never named.
 */
export async function threadInfo(meId: string, threadId: string): Promise<{ handle: string; met: 'expert' | 'reached_out' | 'fireside'; blockedByMe: boolean } | null> {
  const t = await participant(meId, threadId);
  if (!t) return null;
  const [me, other] = await Promise.all([account('id', meId), account('id', t.other_id)]);
  if (!me || !other || other.deleted) return null;
  return { handle: other.handle, met: isExpert(other) ? 'expert' : isStaff(me) ? 'reached_out' : 'fireside', blockedByMe: await blockedByMe(meId, other.id) };
}

export async function send(meId: string, threadId: string, body: string): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const text = body.trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > dmCfg.maxBody) return { ok: false, reason: 'too_long' };
  const t = await participant(meId, threadId);
  if (!t) return { ok: false, reason: 'not_found' };
  // G35: 'unavailable' is also the answer when the other account is being deleted, so it does not say which
  if (await blockedByMe(meId, t.other_id)) return { ok: false, reason: 'blocked' };
  if ((await blocked(meId, t.other_id)) || ((await account('id', t.other_id))?.deleted ?? true)) return { ok: false, reason: 'unavailable' };
  const op = getPool('operational');
  const hour = (await op.query(`SELECT count(*)::int n FROM operational.dm_messages WHERE sender_id = $1 AND created_at > now() - interval '1 hour'`, [meId])).rows[0].n;
  if (hour >= dmCfg.maxMessagesPerHour) return { ok: false, reason: 'rate_limited' };
  const { rows } = await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, $3) RETURNING id`, [threadId, meId, text]);
  await op.query(`UPDATE operational.dm_threads SET last_at = now() WHERE id = $1`, [threadId]);
  return { ok: true, id: rows[0].id }; // no audit entry per message: the audit log records events, never conversation volume per pair
}

/** Block / unblock — easy, immediate, both directions in effect; audited with ids only. */
export async function setBlock(meId: string, otherHandle: string, on: boolean): Promise<{ ok: true; blocked: boolean } | { ok: false; reason: string }> {
  const other = await account('handle', otherHandle);
  if (!other || other.id === meId) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  if (on) await op.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [meId, other.id]);
  else await op.query(`DELETE FROM operational.dm_blocks WHERE blocker_id = $1 AND blocked_id = $2`, [meId, other.id]);
  await auditEvent(meId, on ? 'dm.blocked' : 'dm.unblocked', { accountId: other.id });
  return { ok: true, blocked: on };
}

/** N37 — the men HE blocked, newest first: handles only, for him only. Never who blocked him. */
export async function listBlocked(meId: string): Promise<string[]> {
  const { rows } = await getPool('operational').query(
    `SELECT a.handle FROM operational.dm_blocks b JOIN operational.accounts a ON a.id = b.blocked_id
      WHERE b.blocker_id = $1 ORDER BY b.created_at DESC, a.handle LIMIT 500`, [meId]);
  return rows.map((r) => r.handle as string);
}
