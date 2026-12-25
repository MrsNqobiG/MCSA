import { finishing } from './shutdown';
import { getPool } from './db';
import { log } from './log';
import notifCfg from '../../../config/notifications.v0.json';
import { notifyAllowed } from './room-prefs';

/**
 * M5.1 — notifications (A26). OPERATIONAL store. Every line is composed HERE from ids and counts in
 * the shape of the design's own demo sentences; a post body, a check-in or anything clinical never
 * becomes a notification. Writers call `notify()` fire-and-forget: a failure is counted in the log
 * and never blocks the action that caused it (a reaction, a reply, a decision).
 */
export type Kind = 'Rooms' | 'Mentions' | 'System';

export const notify = (accountId: string, kind: Kind, text: string, ref: string | null = null): Promise<void> => finishing(writeLine(accountId, kind, text, ref)); // F42: callers do not wait for it, a stop does
async function writeLine(accountId: string, kind: Kind, text: string, ref: string | null): Promise<void> {
  try {
    await getPool('operational').query(
      `INSERT INTO operational.notifications (account_id, kind, text, ref) VALUES ($1, $2, $3, $4)`,
      [accountId, kind, text.slice(0, 200), ref]);
  } catch {
    log.error('notify_failed', {}); // never the text
  }
}

/**
 * L143 (worklist #29; WP-6): the room's name for a line, or null when naming it would say something about him. A line
 * can be read over his shoulder, and once a sender exists it must never carry more than the app shows on a lock screen.
 * Never named: a room marked sensitive, and a room whose name states special personal information (config).
 */
export function roomForLine(room: { id: string; name: string; sensitive: boolean }): string | null {
  // L624: a room members asked for (c-…) is never named either: its name may say something about him (security review, 11 Nov)
  return room.sensitive || notifCfg.roomsNeverNamed.includes(room.id) || String(room.id).startsWith('c-') ? null : room.name;
}

/** S-051: the only text a member's push or SMS may carry, when a sender exists. Never a notification row. */
export const LOCK_SCREEN_LINE: string = notifCfg.lockScreenLine;

/** The design's sentence shapes, filled with counts and handles only. A new line must be added to tests/unit/notification-lines.test.ts. */
export const lines = {
  respect: (n: number, room: string | null) => (room ? `${n} majita have your back on your ${room} post.` : `${n} majita have your back on your post.`),
  reply: (handle: string, room: string | null) => (room ? `${handle} answered your post in ${room}.` : `${handle} answered your post.`),
  rallyOpened: () => 'A moderator opened a rally on your post. Words open there.',
  bookingConfirmed: (expert: string, day: string, time: string) => `${expert} confirmed ${day}, ${time}.`,
  bookingDeclined: (expert: string) => `${expert} could not make that time. Pick another.`,
  bookingRequested: (member: string, day: string, time: string) => `${member} asked for a session: ${day}, ${time}.`,
  bookingCancelled: (member: string, day: string, time: string) => `${member} cancelled: ${day}, ${time}.`,
  questionAsked: () => 'A new question is waiting for you.',
  questionAnswered: () => 'There is an answer waiting for you.',
  worryWaiting: () => 'Something new is waiting for the on-call team.',
  verified: () => 'A person checked your file. You are verified — sign in again to open the expert view.',
  declined: () => 'A person looked at your file and could not confirm it. Fix the documents and submit again.'
};

/** Rooms-kind notifications for a reaction are ONE line per post that updates its count, not one per tap. */
export const notifyReaction = (postId: string): Promise<void> => finishing(writeReaction(postId));
async function writeReaction(postId: string): Promise<void> {
  try {
    const op = getPool('operational');
    const { rows } = await op.query(
      `SELECT p.account_id, r.id AS room_id, r.name AS room, r.sensitive, (SELECT count(DISTINCT account_id)::int FROM operational.reactions x WHERE x.post_id = p.id) AS n
         FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id WHERE p.id = $1`, [postId]);
    if (!rows.length || rows[0].n === 0) return;
    if (!(await notifyAllowed(rows[0].account_id, rows[0].room_id))) return; // L607: his "Notify me" for this room is off
    const text = lines.respect(rows[0].n, roomForLine({ id: rows[0].room_id, name: rows[0].room, sensitive: rows[0].sensitive }));
    const upd = await op.query(`UPDATE operational.notifications SET text = $2, created_at = now(), read_at = NULL WHERE account_id = $1 AND kind = 'Rooms' AND ref = $3 RETURNING id`, [rows[0].account_id, text, postId]);
    if (!upd.rowCount) await notify(rows[0].account_id, 'Rooms', text, postId);
  } catch { log.error('notify_failed', {}); }
}

export async function listNotifications(accountId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT id, kind, text, created_at AS "createdAt", read_at IS NULL AS unread FROM operational.notifications WHERE account_id = $1 ORDER BY created_at DESC LIMIT 50`, [accountId]);
  return rows;
}

export async function markAllRead(accountId: string): Promise<number> {
  const r = await getPool('operational').query(`UPDATE operational.notifications SET read_at = now() WHERE account_id = $1 AND read_at IS NULL`, [accountId]);
  return r.rowCount ?? 0;
}
