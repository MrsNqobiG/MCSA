import { getPool } from './db';
import { notifyReaction } from './notifications';
import { trustedSees } from './post-access';

/**
 * Recognition (NODE A9): "compute by fixed rule and count only — additive respect; no
 * downvote … DENY variable-reward loops, ML-timed nudges, engagement optimisation."
 * So: two named reactions, one per man per post, counted. Nothing here feeds ranking
 * (the feed's order never reads this table) and nothing is written to analytics.
 */
export type ReactionKind = 'respect' | 'solidarity';
const KINDS: readonly string[] = ['respect', 'solidarity'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setReaction(
  accountId: string, postId: string, kind: ReactionKind, on: boolean
): Promise<{ ok: true } | { ok: false; reason: 'bad_kind' | 'not_found' }> {
  if (!KINDS.includes(kind)) return { ok: false, reason: 'bad_kind' };
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  // he may only react to a post he is allowed to see — the same wall the feed applies
  const visible = await op.query(
    `SELECT 1 FROM operational.posts p
       JOIN operational.accounts a ON a.id = p.account_id
       JOIN operational.rooms r ON r.id = p.room_id
       LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
      WHERE p.id = $2 AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL
        AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1) AND ${trustedSees('$1')}`, // L618
    [accountId, postId]
  );
  if (!visible.rowCount) return { ok: false, reason: 'not_found' };
  if (on) {
    const put = await op.query(`INSERT INTO operational.reactions (post_id, account_id, kind) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [postId, accountId, kind]);
    if (put.rowCount) void notifyReaction(postId, accountId); // M5.1: one Rooms line per post, updated with the count; never awaited
  } else {
    await op.query(`DELETE FROM operational.reactions WHERE post_id = $1 AND account_id = $2 AND kind = $3`, [postId, accountId, kind]);
  }
  return { ok: true };
}
