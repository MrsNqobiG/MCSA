import { getPool } from './db';
/**
 * The ONE rule for whether the viewer in the given placeholder may see a post aliased `p`, before the room rules each
 * caller adds. His own post always. Otherwise:
 *  - F1 (operator: "block works everywhere"): never when either man has blocked the other;
 *  - L618 (L609, A5: "Your grootman and majita you've messaged"): a 'trusted' post only when the author has sent him a
 *    message in their thread.
 * Used everywhere a post can be reached: the feed and the room (feed.ts), one post and its replies (one-post.ts), saved
 * posts, reactions, stickers, rally, answering.
 */
export function trustedSees(viewer: string): string {
  return `(p.account_id = ${viewer} OR (
      ${notBlocked(viewer, 'p.account_id')}
  AND (p.visibility <> 'trusted' OR EXISTS (
        SELECT 1 FROM operational.dm_threads t JOIN operational.dm_messages dm ON dm.thread_id = t.id AND dm.sender_id = p.account_id
         WHERE (t.a_id = p.account_id AND t.b_id = ${viewer}) OR (t.b_id = p.account_id AND t.a_id = ${viewer})))))`;
}

/** L831 (operator, 16 Dec, no. 5: "any community write"): he has asked for his account to be deleted. Nothing he writes would be seen
 *  (every list leaves him out), so it is refused with the reason. Never asked on the way to help, a check-in or a read. */
export async function isLeaving(accountId: string): Promise<boolean> {
  return !!(await getPool('operational').query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND deletion_requested_at IS NOT NULL`, [accountId])).rowCount;
}

/** Neither man has blocked the other: the viewer in the placeholder, and the account in the given column (his words, his face). */
export function notBlocked(viewer: string, column: string): string {
  if (!/^\$\d+$/.test(viewer) || !/^[a-z0-9]+\.[a-z_]+$/.test(column)) throw new Error('post-access: a placeholder and a column only');
  return `NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = ${column} AND b.blocked_id = ${viewer}) OR (b.blocker_id = ${viewer} AND b.blocked_id = ${column}))`;
}

/** F19, MS-12: he did not mute the man in the column. For LISTS only (feed, Firesides, walls, replies): a post he opens himself still opens. */
export function notMuted(viewer: string, column: string): string {
  if (!/^\$\d+$/.test(viewer) || !/^[a-z0-9]+\.[a-z_]+$/.test(column)) throw new Error('post-access: a placeholder and a column only');
  return `NOT EXISTS (SELECT 1 FROM operational.mutes u WHERE u.muter_id = ${viewer} AND u.muted_id = ${column})`;
}

/** The whole wall for one post read by id, for the viewer $1: use POST_FROM with POST_VISIBLE. */
export const POST_FROM = `FROM operational.posts p
  JOIN operational.accounts a ON a.id = p.account_id
  JOIN operational.rooms r ON r.id = p.room_id
  LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1`;
const ONE = `NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo AND a.deletion_requested_at IS NULL
  AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1) AND ${trustedSees('$1')}`;
/** a reply is only as visible as the post it answers */
export const POST_VISIBLE = `${ONE} AND (p.parent_id IS NULL OR EXISTS (
  SELECT 1 FROM (SELECT p.parent_id AS id) up CROSS JOIN LATERAL (SELECT 1 ${POST_FROM} WHERE p.id = up.id AND ${ONE}) seen))`;

/** F4 (operator, 25 Oct): how many reacted, and who, go to the author, and to others only while he shows them. `p` is the post. */
export const countsSeen = (viewer: string) => `(p.account_id = ${viewer} OR p.show_counts)`;
