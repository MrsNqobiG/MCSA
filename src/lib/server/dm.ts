import dmCfg from '../../../config/dm.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { env } from './env';
import { notifyMessage } from './notifications';

/**
 * M5.4 — direct messages with the MDR's safety design (Option B). OPERATIONAL store only.
 *  - who may open a thread (F17): two men only through a "Can we talk?" yes (talk.ts), after an exchange and the earned
 *    unlock; crew mates and a matched grootman pair need no request. A man and a pro only around a confirmed session
 *    (operator, 19 Oct: "No open DMs from men to pros"); a pro never starts one. Conversations that exist stay readable;
 *  - age: AGE_POLICY must be 18_PLUS and the account must hold the 18+ attestation record;
 *  - Block is easy and mutual in effect; rate limits on new threads and messages;
 *  - bodies never reach the audit log (ids only), analytics or the crisis layer; the design's distress
 *    nudge on a draft runs on the phone, not here.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Acc = { id: string; handle: string; role: string; expertStatus: string; deleted: boolean; attested: boolean; createdAt: Date };

export async function account(where: 'id' | 'handle', v: string): Promise<Acc | null> {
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

/** Where two men met, for the words on the screen: never which Fireside (Δ082). An exchange is a reply or a reaction between them. */
export type Met = 'crew' | 'grootman' | 'fireside' | 'wall';
export async function metKind(x: string, y: string): Promise<Met | null> {
  const between = (who: string) => `((${who} = $1 AND p.account_id = $2) OR (${who} = $2 AND p.account_id = $1)) AND p.deleted_at IS NULL AND NOT p.hidden AND NOT p.is_demo`;
  const r = (await getPool('operational').query(
    `SELECT EXISTS (SELECT 1 FROM operational.crew_members m JOIN operational.crew_members n ON n.crew_id = m.crew_id AND NOT n.hide_row JOIN operational.crews w ON w.id = m.crew_id AND w.status = 'open' WHERE m.account_id = $1 AND n.account_id = $2 AND NOT m.hide_row) AS crew,
            EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.status = 'active' AND ((g.grootman_id = $1 AND g.member_id = $2) OR (g.grootman_id = $2 AND g.member_id = $1))) AS grootman,
            (SELECT bool_or(NOT wall) FROM (
               SELECT o.wall FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id JOIN operational.rooms o ON o.id = p.room_id WHERE ${between('c.account_id')} AND c.deleted_at IS NULL AND NOT c.hidden AND NOT c.is_demo
               UNION ALL
               SELECT o.wall FROM operational.reactions c JOIN operational.posts p ON p.id = c.post_id JOIN operational.rooms o ON o.id = p.room_id WHERE ${between('c.account_id')}) e) AS room`, [x, y])).rows[0];
  return r.crew ? 'crew' : r.grootman ? 'grootman' : r.room === null ? null : r.room ? 'fireside' : 'wall';
}

const PAIR = 'a_id = LEAST($1::uuid, $2::uuid) AND b_id = GREATEST($1::uuid, $2::uuid)';
/** a session between a man and a pro that the pro confirmed: the only thing that lets them write to each other */
async function hasSession(x: string, y: string): Promise<boolean> {
  const r = await getPool('operational').query(`SELECT 1 FROM operational.bookings WHERE status = 'confirmed' AND ((member_account_id = $1 AND expert_account_id = $2) OR (member_account_id = $2 AND expert_account_id = $1)) LIMIT 1`, [x, y]);
  return (r.rowCount ?? 0) > 0;
}

/** a man and a pro without a confirmed session: they can read what they wrote, not write */
async function needsSession(x: Acc, y: Acc): Promise<boolean> {
  return (isExpert(x) || isExpert(y)) && !(await hasSession(x.id, y.id));
}

/** Whether he may write to this man now — every rule of the safety design, in order. A conversation they already have is
 *  theirs; without one, `ask_first` means only the other man's yes opens it (talk.ts). */
export async function openTo(meId: string, other: Acc): Promise<{ ok: true; threadId: string | null } | { ok: false; reason: string }> {
  if (env().AGE_POLICY !== '18_PLUS') return { ok: false, reason: 'age_policy' };
  const me = await account('id', meId);
  if (!me || me.deleted) return { ok: false, reason: 'not_found' };
  if (!me.attested || !other.attested) return { ok: false, reason: 'age_attestation' };
  if (other.deleted || other.id === me.id) return { ok: false, reason: 'not_found' };
  // G35: a man who was blocked gets the same answer as for a handle that does not exist
  if (await blocked(me.id, other.id)) return { ok: false, reason: (await blockedByMe(me.id, other.id)) ? 'blocked' : 'not_found' };
  const had = (await getPool('operational').query(`SELECT id FROM operational.dm_threads WHERE ${PAIR}`, [me.id, other.id])).rows[0];
  if (had) return { ok: true, threadId: had.id };
  if (isExpert(other)) return me.role !== 'member' ? { ok: false, reason: 'staff_never_initiates' } : (await hasSession(me.id, other.id)) ? { ok: true, threadId: null } : { ok: false, reason: 'book_first' };
  if (isStaff(me)) return { ok: false, reason: 'staff_never_initiates' }; // MDR: OPEN; he answers a conversation the man opened
  if (!(await unlockState(me.id)).unlocked) return { ok: false, reason: 'locked' };
  const met = await metKind(me.id, other.id);
  // a moderator or an admin is not asked; the answer never says what he is. An expert not (yet) verified is one of the men
  if (isStaff(other)) return { ok: false, reason: met ? 'unavailable' : 'not_met' };
  if (met === 'crew' || met === 'grootman') return { ok: true, threadId: null };
  return { ok: false, reason: met ? 'ask_first' : 'not_met' };
}

export async function openThread(meId: string, otherHandle: string): Promise<{ ok: true; threadId: string; handle: string } | { ok: false; reason: string }> {
  const other = await account('handle', otherHandle);
  if (!other) return { ok: false, reason: 'not_found' };
  const may = await openTo(meId, other);
  if (!may.ok) return may;
  if (may.threadId) return { ok: true, threadId: may.threadId, handle: other.handle };
  const op = getPool('operational');
  const today = (await op.query(`SELECT count(*)::int n FROM operational.dm_threads WHERE opened_by = $1 AND created_at > now() - interval '1 day'`, [meId])).rows[0].n;
  if (today >= dmCfg.maxNewThreadsPerDay) return { ok: false, reason: 'rate_limited' };
  const made = await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) ON CONFLICT DO NOTHING RETURNING id`, [meId, other.id]);
  if (made.rowCount) await auditEvent(meId, 'dm.thread_opened', { threadId: made.rows[0].id, withRole: other.role }); // ids and a role, never a handle or a word
  const id = made.rows[0]?.id ?? (await op.query(`SELECT id FROM operational.dm_threads WHERE ${PAIR}`, [meId, other.id])).rows[0].id; // both opened it at once: one conversation
  return { ok: true, threadId: id, handle: other.handle };
}

/** MS-05's words for how they know each other. */
async function metWord(meId: string, other: Acc): Promise<Met | 'expert' | 'reached_out' | null> {
  if (isExpert(other)) return 'expert';
  const me = await account('id', meId);
  if (me && isStaff(me)) return 'reached_out';
  return metKind(meId, other.id); // null once nothing is left to show it: the screen then says nothing
}

/** A19 — his threads: the other man's handle and role, when, the last line (his own thread's content, for him). */
export async function threads(meId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT t.id, a.handle, a.role, a.expert_status AS "expertStatus", t.last_at AS "lastAt", t.opened_by = $1 AS "openedByMe",
            (SELECT m.body FROM operational.dm_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last,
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

/** A20 — the newest messages of one thread (oldest first), for a participant only; marks the other man's messages read.
 *  `before`: the page of older ones above a message he already has. */
export async function messages(meId: string, threadId: string, before: string | null = null) {
  const t = await participant(meId, threadId);
  if (!t || (before !== null && !UUID.test(before))) return null;
  const op = getPool('operational');
  const other = await account('id', t.other_id);
  const { rows } = await op.query(
    `SELECT id, sender_id = $1 AS mine, body, created_at AS "createdAt" FROM operational.dm_messages m WHERE thread_id = $2
        AND ($3::uuid IS NULL OR (m.created_at, m.id) < (SELECT o.created_at, o.id FROM operational.dm_messages o WHERE o.id = $3 AND o.thread_id = $2))
      ORDER BY created_at DESC, id DESC LIMIT $4`, [meId, threadId, before, dmCfg.page + 1]);
  // read only up to the newest one he was given: a message that lands meanwhile keeps its "New" and its notice
  if (!before && rows[0]) await op.query(
    `UPDATE operational.dm_messages m SET read_at = now() FROM operational.dm_messages o
      WHERE o.id = $3 AND m.thread_id = $1 AND m.sender_id <> $2 AND m.read_at IS NULL AND (m.created_at, m.id) <= (o.created_at, o.id)`, [threadId, meId, rows[0].id]);
  await op.query(
    `UPDATE operational.notifications SET read_at = now() WHERE account_id = $1 AND ref = $2 AND why IN ('message', 'talk_yes') AND read_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM operational.dm_messages m WHERE m.thread_id = $2::uuid AND m.sender_id <> $1 AND m.read_at IS NULL)`, [meId, threadId]);
  const me = await account('id', meId);
  return { threadId, handle: other?.handle ?? '', met: other ? await metWord(meId, other) : null, blocked: other ? await blockedByMe(meId, other.id) : false,
    readOnly: !!me && !!other && (await needsSession(me, other)), earlier: rows.length > dmCfg.page, messages: rows.slice(0, dmCfg.page).reverse() };
}

/**
 * MS-05 — who the thread is with, for a participant only. Unlike messages() it reads no message and marks nothing read.
 * `blockedByMe` is HIS block only (never that the other man blocked him); Δ082: the room he was met in is never named.
 */
export async function threadInfo(meId: string, threadId: string): Promise<{ handle: string; met: Met | 'expert' | 'reached_out' | null; blockedByMe: boolean } | null> {
  const t = await participant(meId, threadId);
  if (!t) return null;
  const other = await account('id', t.other_id);
  if (!other) return null; // a man who is leaving still shows here: only one answer less would say who left and who blocked
  return { handle: other.handle, met: await metWord(meId, other), blockedByMe: await blockedByMe(meId, other.id) };
}

/** `clientRef`: the phone's one-time reference, so a message sent again after a lost answer lands once. */
export async function send(meId: string, threadId: string, body: string, clientRef: string | null = null): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const text = body.replace(/\u0000/g, '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > dmCfg.maxBody) return { ok: false, reason: 'too_long' };
  const t = await participant(meId, threadId);
  if (!t) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  // before anything that may have changed since: a message that already landed is never called "not sent"
  const again = async () => (clientRef ? (await op.query(`SELECT id, thread_id AS "threadId" FROM operational.dm_messages WHERE sender_id = $1 AND client_ref = $2`, [meId, clientRef])).rows[0] : null);
  const same = (m: { id: string; threadId: string }) => (m.threadId === threadId ? { ok: true as const, id: m.id } : { ok: false as const, reason: 'bad_ref' });
  const landed = await again();
  if (landed) return same(landed);
  // G35: 'unavailable' is also the answer when the other account is being deleted, so it does not say which
  if (await blockedByMe(meId, t.other_id)) return { ok: false, reason: 'blocked' };
  const other = await account('id', t.other_id), me = await account('id', meId);
  if (!other || !me || other.deleted || (await blocked(meId, t.other_id))) return { ok: false, reason: 'unavailable' };
  if (await needsSession(me, other)) return { ok: false, reason: 'book_first' };
  const hour = (await op.query(`SELECT count(*)::int n FROM operational.dm_messages WHERE sender_id = $1 AND created_at > now() - interval '1 hour'`, [meId])).rows[0].n;
  if (hour >= dmCfg.maxMessagesPerHour) return { ok: false, reason: 'rate_limited' };
  const { rows, rowCount } = await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body, client_ref) VALUES ($1, $2, $3, $4) ON CONFLICT (sender_id, client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id`, [threadId, meId, text, clientRef]);
  if (!rowCount) return same(await again()); // the same message twice at once
  await op.query(`UPDATE operational.dm_threads SET last_at = now() WHERE id = $1`, [threadId]);
  void notifyMessage(t.other_id, threadId, me.handle);
  return { ok: true, id: rows[0].id }; // no audit entry per message: the audit log records events, never conversation volume per pair
}

/** Block / unblock — easy, immediate, both directions in effect; audited with ids only. */
export async function setBlock(meId: string, otherHandle: string, on: boolean): Promise<{ ok: true; blocked: boolean } | { ok: false; reason: string }> {
  const other = await account('handle', otherHandle);
  if (!other || other.id === meId) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  // F17: one statement, so a block and the end of any "Can we talk?" between them happen together: his own is taken back, the
  // other man's reads as waiting to that man until its days run out. An unblock then brings nothing back
  if (on) await op.query(
    `WITH b AS (INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING),
          mine AS (UPDATE operational.talk_requests SET status = 'withdrawn', ended_at = now(), note = NULL WHERE from_id = $1 AND to_id = $2 AND status IN ('waiting', 'not_now') RETURNING id),
          his AS (UPDATE operational.talk_requests SET status = 'not_now', ended_at = now() WHERE from_id = $2 AND to_id = $1 AND status = 'waiting' RETURNING id)
     DELETE FROM operational.notifications n WHERE n.why = 'talk_ask' AND n.ref IN (SELECT id::text FROM mine UNION ALL SELECT id::text FROM his)`, [meId, other.id]);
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
