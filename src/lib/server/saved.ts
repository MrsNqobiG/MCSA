import { getPool } from './db';
import { trustedSees } from './post-access';

/**
 * U9 — A17 Saved. A man keeps a post to read again; only he ever sees the list ("Only you can see this. Nobody is told
 * you saved it."). No count, no notification, nothing here is read by the feed's order or written to analytics.
 * He may save only a post he may see now, and the list shows only posts he may STILL see (a post hidden by a
 * moderator, deleted by its author, from a man being deleted, or from a sensitive room he has left drops out).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** the same wall reactions and stickers apply, for the viewer $1 over a post aliased p */
const VISIBLE = `NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo AND a.deletion_requested_at IS NULL
  AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1) AND ${trustedSees('$1')}`;
const FROM = `FROM operational.posts p
  JOIN operational.accounts a ON a.id = p.account_id
  JOIN operational.rooms r ON r.id = p.room_id
  LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1`;

export async function setSaved(accountId: string, postId: string, on: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  if (on) {
    const visible = await op.query(`SELECT 1 ${FROM} WHERE p.id = $2 AND ${VISIBLE}`, [accountId, postId]);
    if (!visible.rowCount) return { ok: false, reason: 'not_found' };
    await op.query(`INSERT INTO operational.saved_posts (account_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [accountId, postId]);
  } else {
    // taking a post OUT of his list never needs the post to be visible: he can always tidy his own list
    await op.query(`DELETE FROM operational.saved_posts WHERE account_id = $1 AND post_id = $2`, [accountId, postId]);
  }
  return { ok: true };
}

export interface SavedPost { id: string; handle: string; roomId: string; roomName: string; body: string; parent: boolean; mine: boolean; savedAt: string }

/** his list, newest saved first; only what he may still see. Only the pseudonymous handle leaves the server. */
export async function listSaved(accountId: string, limit = 100): Promise<SavedPost[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, a.handle, p.room_id, r.name AS room_name, p.body, (p.parent_id IS NOT NULL) AS parent, (p.account_id = $1) AS mine, s.saved_at
       FROM operational.saved_posts s
       JOIN operational.posts p ON p.id = s.post_id
       JOIN operational.accounts a ON a.id = p.account_id
       JOIN operational.rooms r ON r.id = p.room_id
       LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
      WHERE s.account_id = $1 AND ${VISIBLE}
      ORDER BY s.saved_at DESC
      LIMIT $2`,
    [accountId, Math.min(Math.max(limit, 1), 200)]
  );
  return rows.map((r) => ({
    id: r.id, handle: r.handle, roomId: r.room_id, roomName: r.room_name, body: r.body, parent: r.parent, mine: r.mine,
    savedAt: (r.saved_at as Date).toISOString()
  }));
}
