/**
 * L618 — the ONE rule for a 'trusted' post (L609, A5: "Your grootman and majita you've messaged"), as SQL over a post
 * aliased `p`, for the viewer in the given placeholder. His own post always; any other visibility passes here (room and
 * sensitive-room rules are applied by each caller); a trusted post only for a man the author has messaged (the author
 * sent a message in their thread, L610) when neither has blocked the other. Used everywhere a post can be reached by id:
 * the feed and the room (feed.ts), reactions, stickers, rally, replies. Tests review of L616: before this, only the feed
 * and the room applied it.
 */
export function trustedSees(viewer: string): string {
  if (!/^\$\d+$/.test(viewer)) throw new Error('trustedSees: a placeholder only');
  return `(p.account_id = ${viewer} OR p.visibility <> 'trusted' OR (
      EXISTS (SELECT 1 FROM operational.dm_threads t JOIN operational.dm_messages dm ON dm.thread_id = t.id AND dm.sender_id = p.account_id
               WHERE (t.a_id = p.account_id AND t.b_id = ${viewer}) OR (t.b_id = p.account_id AND t.a_id = ${viewer}))
  AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = p.account_id AND b.blocked_id = ${viewer}) OR (b.blocker_id = ${viewer} AND b.blocked_id = p.account_id))))`;
}
