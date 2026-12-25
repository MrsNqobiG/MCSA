// A16 "men who blocked you never appear" — the client-side mirror of the server's two-way dm_blocks rule
// (src/lib/server/post-access.ts is the authority; this only filters lists already on the phone).
// Bidirectional: if A blocked B OR B blocked A, neither sees the other's items. Review 19 Dec 2026: Gemini's copy of
// the SQL predicate was removed — the server keeps its own, and a second copy here could only drift.

/**
 * @typedef {{ blockerId: string, blockedId: string }} BlockPair
 * @typedef {{
 *   id: string,
 *   authorId?: string | null,
 *   accountId?: string | null,
 *   visibility?: string | null,
 *   surface?: 'feed' | 'room' | 'search' | string
 * }} AuthoredItem
 */

/**
 * True when either account has blocked the other.
 * @param {string | null | undefined} viewerId
 * @param {string | null | undefined} authorId
 * @param {readonly BlockPair[]} blocks
 * @returns {boolean}
 */
export function isBlockedBetween(viewerId, authorId, blocks) {
  if (!viewerId || !authorId || viewerId === authorId) return false;
  for (const b of blocks ?? []) {
    if (!b) continue;
    if ((b.blockerId === viewerId && b.blockedId === authorId) || (b.blockerId === authorId && b.blockedId === viewerId)) {
      return true;
    }
  }
  return false;
}

/**
 * Filter items so blocked authors never appear for any visibility in feeds, rooms, or search.
 * @template {AuthoredItem} T
 * @param {readonly T[]} items
 * @param {string | null | undefined} viewerId
 * @param {readonly BlockPair[]} blocks
 * @returns {T[]}
 */
export function filterBlockedItems(items, viewerId, blocks) {
  if (!viewerId || !blocks?.length) return [...(items ?? [])];
  return (items ?? []).filter((item) => {
    const author = item.authorId ?? item.accountId ?? null;
    return !isBlockedBetween(viewerId, author, blocks);
  });
}
