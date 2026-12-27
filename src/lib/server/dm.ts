import type { PoolClient } from 'pg';
import dmCfg from '../../../config/dm.v0.json';
import { getPool } from './db';
import { inTx, oneTurn } from './one-turn';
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
 *  - a planned deletion (L836, operator 26 Dec 2026: "Keep, both ways") ends no conversation until the account is gone; nothing new opens;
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
export type Met = 'crew' | 'grootman' | 'net' | 'fireside' | 'wall';
export async function metKind(x: string, y: string): Promise<Met | null> {
  const between = (who: string) => `((${who} = $1 AND p.account_id = $2) OR (${who} = $2 AND p.account_id = $1)) AND p.deleted_at IS NULL AND NOT p.hidden AND NOT p.is_demo`;
  const r = (await getPool('operational').query(
    `SELECT EXISTS (SELECT 1 FROM operational.crew_members m JOIN operational.crew_members n ON n.crew_id = m.crew_id AND NOT n.hide_row JOIN operational.crews w ON w.id = m.crew_id AND w.status = 'open' WHERE m.account_id = $1 AND n.account_id = $2 AND NOT m.hide_row) AS crew,
            EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.status = 'active' AND ((g.grootman_id = $1 AND g.member_id = $2) OR (g.grootman_id = $2 AND g.member_id = $1))) AS grootman,
            EXISTS (SELECT 1 FROM operational.net_members n WHERE n.status = 'yes' AND ((n.owner_id = $1 AND n.member_id = $2) OR (n.owner_id = $2 AND n.member_id = $1))) AS net, -- Δ100: a yes to a Net is a yes to messages
            (SELECT bool_or(NOT wall) FROM (
               SELECT o.wall FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id JOIN operational.rooms o ON o.id = p.room_id WHERE ${between('c.account_id')} AND c.deleted_at IS NULL AND NOT c.hidden AND NOT c.is_demo
               UNION ALL
               SELECT o.wall FROM operational.reactions c JOIN operational.posts p ON p.id = c.post_id JOIN operational.rooms o ON o.id = p.room_id WHERE ${between('c.account_id')}) e) AS room`, [x, y])).rows[0];
  return r.crew ? 'crew' : r.grootman ? 'grootman' : r.net ? 'net' : r.room === null ? null : r.room ? 'fireside' : 'wall';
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
  if (!me) return { ok: false, reason: 'not_found' };
  if (!me.attested || !other.attested) return { ok: false, reason: 'age_attestation' };
  if (other.id === me.id) return { ok: false, reason: 'not_found' };
  // G35: a man who was blocked gets the same answer as for a handle that does not exist
  if (await blocked(me.id, other.id)) return { ok: false, reason: (await blockedByMe(me.id, other.id)) ? 'blocked' : 'not_found' };
  const had = (await getPool('operational').query(`SELECT id FROM operational.dm_threads WHERE ${PAIR}`, [me.id, other.id])).rows[0];
  if (had) return { ok: true, threadId: had.id };
  if (me.deleted || other.deleted) return { ok: false, reason: 'not_found' }; // L836: only what they already had carries on
  if (isExpert(other)) return me.role !== 'member' ? { ok: false, reason: 'staff_never_initiates' } : (await hasSession(me.id, other.id)) ? { ok: true, threadId: null } : { ok: false, reason: 'book_first' };
  if (isStaff(me)) return { ok: false, reason: 'staff_never_initiates' }; // MDR: OPEN; he answers a conversation the man opened
  if (!(await unlockState(me.id)).unlocked) return { ok: false, reason: 'locked' };
  const met = await metKind(me.id, other.id);
  // a moderator or an admin is not asked; the answer never says what he is. An expert not (yet) verified is one of the men
  if (isStaff(other)) return { ok: false, reason: met ? 'unavailable' : 'not_met' };
  if (met === 'crew' || met === 'grootman' || met === 'net') return { ok: true, threadId: null };
  return { ok: false, reason: met ? 'ask_first' : 'not_met' };
}

export async function openThread(meId: string, otherHandle: string): Promise<{ ok: true; threadId: string; handle: string } | { ok: false; reason: string }> {
  const other = await account('handle', otherHandle);
  if (!other) return { ok: false, reason: 'not_found' };
  const may = await openTo(meId, other);
  if (!may.ok) return may;
  if (may.threadId) return { ok: true, threadId: may.threadId, handle: other.handle };
  const r = await oneTurn('dm-open', meId, async (q) => {
    const theirs = async () => (await q.query(`SELECT id FROM operational.dm_threads WHERE ${PAIR}`, [meId, other.id])).rows[0]?.id as string | undefined;
    const had = await theirs(); // his other tap opened it: that is not one more
    if (had) return { id: had, made: false };
    const today = (await q.query(`SELECT count(*)::int n FROM operational.dm_threads WHERE opened_by = $1 AND created_at > now() - interval '1 day'`, [meId])).rows[0].n;
    if (today >= dmCfg.maxNewThreadsPerDay) return null;
    const made = await q.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) ON CONFLICT DO NOTHING RETURNING id`, [meId, other.id]);
    return made.rowCount ? { id: made.rows[0].id as string, made: true } : { id: (await theirs())!, made: false }; // both opened it at once: one conversation
  });
  if (!r) return { ok: false, reason: 'rate_limited' };
  if (r.made) await auditEvent(meId, 'dm.thread_opened', { threadId: r.id, withRole: other.role }); // ids and a role, never a handle or a word
  return { ok: true, threadId: r.id, handle: other.handle };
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
  await delivered(meId);
  const { rows } = await getPool('operational').query(
    `SELECT t.id, a.handle, a.role, a.expert_status AS "expertStatus", COALESCE(l.created_at, t.last_at) AS "lastAt", t.opened_by = $1 AS "openedByMe",
            l.body AS last, l.deleted_at IS NOT NULL AS gone,
            EXISTS (SELECT 1 FROM operational.dm_messages m WHERE m.thread_id = t.id AND m.sender_id <> $1 AND m.read_at IS NULL AND m.deleted_at IS NULL) AS unread
       FROM operational.dm_threads t JOIN operational.accounts a ON a.id = CASE WHEN t.a_id = $1 THEN t.b_id ELSE t.a_id END
       LEFT JOIN operational.dm_removed d ON d.thread_id = t.id AND d.account_id = $1
       LEFT JOIN LATERAL (SELECT m.body, m.deleted_at, m.created_at FROM operational.dm_messages m WHERE m.thread_id = t.id AND (d.removed_at IS NULL OR m.created_at > d.removed_at)
                           ORDER BY m.created_at DESC, m.id DESC LIMIT 1) l ON true
      WHERE ($1 = t.a_id OR $1 = t.b_id) AND (d.removed_at IS NULL OR l.created_at IS NOT NULL)
        AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = $1 AND b.blocked_id = a.id) OR (b.blocker_id = a.id AND b.blocked_id = $1))
      ORDER BY 5 DESC LIMIT 50`, [meId]);
  return rows.map((r) => ({ id: r.id, handle: r.handle, expert: r.role === 'expert' && r.expertStatus === 'verified', lastAt: r.lastAt, last: r.gone ? 'Message deleted' : (r.last ?? ''), unread: r.unread, openedByMe: r.openedByMe }));
}

/** His phone has fetched his messages: everything written to him before now is on it. Never for a pair with a block between them. */
async function delivered(meId: string, threadId: string | null = null): Promise<void> {
  await getPool('operational').query(
    // L766: here, in messages() and in removeThread(): the messages are taken in the order of their ids, so two of these at once wait for each other in turn and never both ways
    `WITH due AS MATERIALIZED (SELECT m.id FROM operational.dm_messages m JOIN operational.dm_threads t
      ON t.id = m.thread_id AND $1 IN (t.a_id, t.b_id) AND ($2::uuid IS NULL OR t.id = $2) AND m.sender_id <> $1 AND m.delivered_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = t.a_id AND b.blocked_id = t.b_id) OR (b.blocker_id = t.b_id AND b.blocked_id = t.a_id))
      ORDER BY m.id FOR NO KEY UPDATE OF m)
     UPDATE operational.dm_messages m SET delivered_at = now() FROM due WHERE m.id = due.id`, [meId, threadId]);
}

/** MS-09: read receipts are on until he turns them off, and work both ways: "Read" shows only while both men have them on. */
export async function receiptsOn(...ids: string[]): Promise<boolean> {
  return !(await getPool('operational').query(`SELECT 1 FROM operational.message_settings WHERE account_id = ANY($1) AND NOT read_receipts`, [ids])).rowCount;
}
export async function setReceipts(meId: string, on: boolean): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.message_settings (account_id, read_receipts) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET read_receipts = EXCLUDED.read_receipts, changed_at = now()`, [meId, on]);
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
  await delivered(meId, threadId);
  const both = await receiptsOn(meId, t.other_id);
  // "Read" stands on the newest one he read and on nothing above it, so a gap never says that one was read in private
  const { rows } = await op.query(
    `WITH newest_read AS (SELECT created_at, id FROM operational.dm_messages WHERE thread_id = $2 AND sender_id = $1 AND read_shown AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1)
     SELECT id, sender_id = $1 AS mine, body, created_at AS "createdAt", edited_at IS NOT NULL AS edited, deleted_at IS NOT NULL AS deleted,
            CASE WHEN sender_id <> $1 OR deleted_at IS NOT NULL THEN NULL WHEN $5 AND (created_at, id) = (SELECT r.created_at, r.id FROM newest_read r) THEN 'read' WHEN $5 AND (created_at, id) < (SELECT r.created_at, r.id FROM newest_read r) THEN NULL WHEN delivered_at IS NOT NULL THEN 'delivered' ELSE 'sent' END AS mark,
            CASE WHEN sender_id = $1 AND deleted_at IS NULL THEN GREATEST(0, floor(extract(epoch FROM created_at + make_interval(mins => $6) - now())))::int ELSE 0 END AS "editFor"
       FROM operational.dm_messages m WHERE thread_id = $2
        AND m.created_at > COALESCE((SELECT d.removed_at FROM operational.dm_removed d WHERE d.thread_id = $2 AND d.account_id = $1), '-infinity')
        AND ($3::uuid IS NULL OR (m.created_at, m.id) < (SELECT o.created_at, o.id FROM operational.dm_messages o WHERE o.id = $3 AND o.thread_id = $2))
      ORDER BY created_at DESC, id DESC LIMIT $4`, [meId, threadId, before, dmCfg.page + 1, both, dmCfg.editWindowMinutes]);
  // read only up to the newest one he was given: a message that lands meanwhile keeps its "New" and its notice
  if (!before && rows[0]) await op.query(
    `WITH due AS MATERIALIZED (SELECT m.id FROM operational.dm_messages m JOIN operational.dm_messages o ON o.id = $3
      WHERE m.thread_id = $1 AND m.sender_id <> $2 AND m.read_at IS NULL AND (m.created_at, m.id) <= (o.created_at, o.id) ORDER BY m.id FOR NO KEY UPDATE OF m)
     UPDATE operational.dm_messages m SET read_at = now(), read_shown = $4 FROM due WHERE m.id = due.id`, [threadId, meId, rows[0].id, both && !(await blocked(meId, t.other_id))]); // behind a block nothing the other man can see moves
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
  if (!other) return null; // his account is gone, and the thread with it
  return { handle: other.handle, met: await metWord(meId, other), blockedByMe: await blockedByMe(meId, other.id) };
}

/** Why he can't write to this man now, if anything. G35: 'unavailable' never says that he was blocked. L836: a man who is leaving can still be written to. */
async function cannotWrite(meId: string, otherId: string): Promise<'blocked' | 'unavailable' | 'book_first' | null> {
  if (await blockedByMe(meId, otherId)) return 'blocked';
  const other = await account('id', otherId), me = await account('id', meId);
  if (!other || !me || (await blocked(meId, otherId))) return 'unavailable';
  return (await needsSession(me, other)) ? 'book_first' : null;
}

/** MS-07: change his own message, for a short time after he sent it. It is then marked Edited; the words before are kept (dm_edits). */
export async function editMessage(meId: string, threadId: string, messageId: string, body: string): Promise<{ ok: true; changed: boolean } | { ok: false; reason: string }> {
  const text = body.replace(/\u0000/g, '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > dmCfg.maxBody) return { ok: false, reason: 'too_long' };
  const t = await participant(meId, threadId);
  if (!t || !UUID.test(messageId)) return { ok: false, reason: 'not_found' };
  const no = await cannotWrite(meId, t.other_id);
  if (no) return { ok: false, reason: no };
  const r = (await getPool('operational').query( // one statement: the old words are kept or nothing changes
    `WITH was AS (SELECT id, body, created_at + make_interval(mins => $5) > now() AS open FROM operational.dm_messages WHERE id = $1 AND thread_id = $2 AND sender_id = $3 AND deleted_at IS NULL FOR UPDATE),
          kept AS (INSERT INTO operational.dm_edits (message_id, account_id, old_body) SELECT id, $3, body FROM was WHERE open AND body <> $4 RETURNING message_id),
          done AS (UPDATE operational.dm_messages m SET body = $4, edited_at = now() FROM kept WHERE m.id = kept.message_id RETURNING m.id)
     SELECT was.open OR was.body = $4 AS open, EXISTS (SELECT 1 FROM done) AS changed FROM was`, [messageId, threadId, meId, text, dmCfg.editWindowMinutes])).rows[0];
  if (!r) return { ok: false, reason: 'not_found' };
  // the same words again after a lost answer: yes, they are there
  return r.open ? { ok: true, changed: r.changed } : { ok: false, reason: 'window_closed' };
}

/** MS-08: delete his own message for both of them, whenever he likes, also when they can no longer write. The words go at once. */
export async function deleteMessage(meId: string, threadId: string, messageId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const t = await participant(meId, threadId);
  if (!t || !UUID.test(messageId)) return { ok: false, reason: 'not_found' };
  return inTx(async (tx) => {
    const r = await tx.query(`UPDATE operational.dm_messages SET body = '', deleted_at = COALESCE(deleted_at, now()) WHERE id = $1 AND thread_id = $2 AND sender_id = $3`, [messageId, threadId, meId]);
    if (!r.rowCount) return { ok: false as const, reason: 'not_found' };
    // a statement of its own, after the lock: an edit that was still landing has left its old words here by now
    await tx.query(`DELETE FROM operational.dm_edits WHERE message_id = $1`, [messageId]);
    await tx.query(
      `DELETE FROM operational.notifications WHERE account_id = $1 AND ref = $2 AND why = 'message'
          AND NOT EXISTS (SELECT 1 FROM operational.dm_messages m WHERE m.thread_id = $2::uuid AND m.sender_id <> $1 AND m.read_at IS NULL AND m.deleted_at IS NULL)`, [t.other_id, threadId]);
    return { ok: true as const }; // twice is once
  });
}

/** MS-25: out of HIS inbox, with everything in it so far. The other man keeps his copy and is not told. A new message brings back
 *  the conversation with only what came after. What was unread is not marked "Read" for the other man. */
export async function removeThread(meId: string, threadId: string): Promise<boolean> {
  if (!(await participant(meId, threadId))) return false;
  await inTx(async (tx) => {
    await tx.query(`SELECT 1 FROM operational.dm_threads WHERE id = $1 FOR UPDATE`, [threadId]); // send() takes the same lock: a message is wholly before this or wholly after
    await tx.query(
      `INSERT INTO operational.dm_removed (thread_id, account_id, removed_at) VALUES ($1, $2, COALESCE((SELECT max(created_at) FROM operational.dm_messages WHERE thread_id = $1), now()))
       ON CONFLICT (thread_id, account_id) DO UPDATE SET removed_at = EXCLUDED.removed_at`, [threadId, meId]);
    await tx.query(
      `WITH due AS MATERIALIZED (SELECT id FROM operational.dm_messages WHERE thread_id = $1 AND sender_id <> $2 AND read_at IS NULL ORDER BY id FOR NO KEY UPDATE)
       UPDATE operational.dm_messages m SET read_at = now() FROM due WHERE m.id = due.id`, [threadId, meId]);
    await tx.query(`DELETE FROM operational.notifications WHERE account_id = $1 AND ref = $2 AND why IN ('message', 'talk_yes')`, [meId, threadId]);
  });
  return true;
}

/** `clientRef`: the phone's one-time reference, so a message sent again after a lost answer lands once. */
export async function send(meId: string, threadId: string, body: string, clientRef: string | null = null): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  const text = body.replace(/\u0000/g, '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > dmCfg.maxBody) return { ok: false, reason: 'too_long' };
  const t = await participant(meId, threadId);
  if (!t) return { ok: false, reason: 'not_found' };
  // before anything that may have changed since: a message that already landed is never called "not sent"
  const again = async (q: Pick<PoolClient, 'query'> = getPool('operational')) => (clientRef ? (await q.query(`SELECT id, thread_id AS "threadId" FROM operational.dm_messages WHERE sender_id = $1 AND client_ref = $2`, [meId, clientRef])).rows[0] : null);
  const same = (m: { id: string; threadId: string }) => (m.threadId === threadId ? { ok: true as const, id: m.id } : { ok: false as const, reason: 'bad_ref' });
  const landed = await again();
  if (landed) return same(landed);
  const no = await cannotWrite(meId, t.other_id);
  if (no) return { ok: false, reason: no };
  const r = await oneTurn('dm-send', meId, async (tx) => {
    const twin = await again(tx); // the same message twice at once: the other one has just landed
    if (twin) return same(twin);
    const hour = (await tx.query(`SELECT count(*)::int n FROM operational.dm_messages WHERE sender_id = $1 AND created_at > now() - interval '1 hour'`, [meId])).rows[0].n;
    if (hour >= dmCfg.maxMessagesPerHour) return { ok: false as const, reason: 'rate_limited' };
    await tx.query(`UPDATE operational.dm_threads SET last_at = now() WHERE id = $1`, [threadId]); // the lock removeThread() waits for; the time is taken after it
    return { id: (await tx.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body, client_ref, created_at) VALUES ($1, $2, $3, $4, clock_timestamp()) RETURNING id`, [threadId, meId, text, clientRef])).rows[0].id as string };
  });
  if ('ok' in r) return r;
  void notifyMessage(t.other_id, threadId, r.id, { id: meId, handle: (await account('id', meId))?.handle ?? 'A brother' });
  return { ok: true, id: r.id }; // no audit entry per message: the audit log records events, never conversation volume per pair
}

/** Block / unblock — easy, immediate, both directions in effect; audited with ids only. */
export async function setBlock(meId: string, otherHandle: string, on: boolean): Promise<{ ok: true; blocked: boolean; crews: { id: string; name: string }[] } | { ok: false; reason: string }> {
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
  // his Net, both ways; an unblock brings nothing back. A no, or an ask not answered yet, is only hidden: deleted, he could be asked
  // again without end, and the day's limit would forget it
  if (on) await op.query(
    `WITH yes AS (DELETE FROM operational.net_members WHERE status = 'yes' AND ((owner_id = $1 AND member_id = $2) OR (owner_id = $2 AND member_id = $1)))
     UPDATE operational.net_members SET hidden = true WHERE status <> 'yes' AND NOT hidden AND ((owner_id = $1 AND member_id = $2) OR (owner_id = $2 AND member_id = $1))`, [meId, other.id]);
  await auditEvent(meId, on ? 'dm.blocked' : 'dm.unblocked', { accountId: other.id });
  // F19, MS-13: the crews they share, so he can stay, move or leave. A hidden row stays hidden; and a man who blocked HIM is
  // left out, because his crew page already leaves that man out: naming the crew here would tell him why
  const crews = on ? (await op.query(
    `SELECT w.id, w.name FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id AND w.status = 'open'
       JOIN operational.crew_members h ON h.crew_id = m.crew_id AND h.account_id = $2 AND NOT h.hide_row
      WHERE m.account_id = $1 AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE b.blocker_id = $2 AND b.blocked_id = $1) ORDER BY m.agreed_at, w.id`, [meId, other.id])).rows : [];
  return { ok: true, blocked: on, crews };
}

/** N37 — the men HE blocked, newest first: handles only, for him only. Never who blocked him. */
export async function listBlocked(meId: string): Promise<string[]> {
  const { rows } = await getPool('operational').query(
    `SELECT a.handle FROM operational.dm_blocks b JOIN operational.accounts a ON a.id = b.blocked_id
      WHERE b.blocker_id = $1 ORDER BY b.created_at DESC, a.handle LIMIT 500`, [meId]);
  return rows.map((r) => r.handle as string);
}
