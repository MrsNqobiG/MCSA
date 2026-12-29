import { getPool } from './db';
import { roomConfig } from './posts';
import { STICKER_WORDS } from '../sticker-words';
import { crewStickers } from './crews';
import { trustedSees } from './post-access';

/**
 * L608 (W7, A6): stickers saved on posts. Placeholder art, real mechanics (M4). Members and moderators only — experts never
 * send stickers (MDR), and staff admins are not in the rooms. A room with its own allowed set (the Better Man Journey
 * room, gbv.v0.json) keeps it: a banter sticker must not land on a disclosure. Only on a post he may see (the same wall as
 * reactions). One per man per post: a new one replaces his last.
 */
// the design's own seven categories, in its order (src/lib/mockup/logic.js `stickerCats`; guarded by tests/unit/stickers-cats.test.ts)
export const STICKER_CATEGORIES = STICKER_WORDS;
export const SENDERS: ReadonlySet<string> = new Set(['member', 'moderator']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SendResult = { ok: true } | { ok: false; reason: 'experts_never' | 'bad_sticker' | 'not_found' | 'not_allowed_here' };

export async function sendSticker(who: { accountId: string; role: string }, postId: string, category: string, number: number): Promise<SendResult> {
  if (!SENDERS.has(who.role)) return { ok: false, reason: 'experts_never' };
  if (!STICKER_CATEGORIES.includes(category) || !Number.isInteger(number) || number < 1 || number > 8) return { ok: false, reason: 'bad_sticker' };
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT p.room_id FROM operational.posts p
       JOIN operational.accounts a ON a.id = p.account_id
       JOIN operational.rooms r ON r.id = p.room_id
       LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
      WHERE p.id = $2 AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL
        AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1) AND ${trustedSees('$1')}`, [who.accountId, postId]); // L618
  if (!rows.length) return { ok: false, reason: 'not_found' };
  const allowed = await allowedIn(rows[0].room_id);
  if (allowed && !allowed.includes(category)) return { ok: false, reason: 'not_allowed_here' };
  await op.query(
    `INSERT INTO operational.post_stickers (post_id, account_id, category, number) VALUES ($1, $2, $3, $4)
     ON CONFLICT (post_id, account_id) DO UPDATE SET category = EXCLUDED.category, number = EXCLUDED.number, created_at = now(), captured_at = now()`,
    [postId, who.accountId, category, number]);
  return { ok: true };
}

const allowedIn = async (roomId: string): Promise<string[] | null> => roomConfig(roomId)?.stickers ?? await crewStickers(roomId);

/** F443 (N8): on one post, what he may put there (none on his own, none for a professional or an admin), the one he did, and,
 *  for the author or when he shows his counts, how many of each. */
export async function stickersAt(viewer: string, post: { id: string; roomId: string; mine: boolean; counted: boolean }): Promise<{ can: string[]; mine: string | null; got: { label: string; n: number }[] }> {
  const [me, allowed, got] = await Promise.all([
    getPool('operational').query(`SELECT a.role, (SELECT s.category FROM operational.post_stickers s WHERE s.post_id = $2 AND s.account_id = $1) AS mine FROM operational.accounts a WHERE a.id = $1`, [viewer, post.id]),
    allowedIn(post.roomId), post.counted ? stickersOn([post.id]) : {}]);
  const can = !post.mine && SENDERS.has(me.rows[0]?.role) ? STICKER_CATEGORIES.filter((c) => !allowed || allowed.includes(c)) : [];
  return { can, mine: me.rows[0]?.mine ?? null, got: (got as Record<string, { label: string; n: number }[]>)[post.id] ?? [] };
}

/** F443: he takes his own sticker back, whenever he likes. Twice is once. */
export async function takeSticker(accountId: string, postId: string): Promise<void> {
  if (UUID.test(postId)) await getPool('operational').query(`DELETE FROM operational.post_stickers WHERE post_id = $1 AND account_id = $2`, [postId, accountId]);
}

/** Counts per category on each post, for the feed. Never who sent them. */
export async function stickersOn(postIds: string[]): Promise<Record<string, { label: string; n: number }[]>> {
  const ids = postIds.filter((x) => UUID.test(x));
  if (!ids.length) return {};
  const { rows } = await getPool('operational').query(
    `SELECT post_id, category, count(*)::int AS n FROM operational.post_stickers WHERE post_id = ANY($1::uuid[])
      GROUP BY post_id, category ORDER BY post_id, n DESC, category`, [ids]);
  const out: Record<string, { label: string; n: number }[]> = {};
  for (const r of rows) (out[r.post_id as string] ??= []).push({ label: r.category as string, n: r.n as number });
  return out;
}

/** His last four, newest first, in the design's own label style ("Respect · 4"). */
export async function recentStickers(accountId: string): Promise<string[]> {
  const { rows } = await getPool('operational').query(
    `SELECT category, number FROM operational.post_stickers WHERE account_id = $1 ORDER BY created_at DESC LIMIT 4`, [accountId]);
  return rows.map((r) => `${r.category} · ${r.number}`);
}
