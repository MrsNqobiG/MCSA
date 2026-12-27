import { getPool } from './db';
import { knownRoom } from './posts';
import { countsSeen, trustedSees, notBlocked, notMuted } from './post-access';

/**
 * The feed (NODE A5): ordered deterministically — joined rooms first, then newest first.
 * NOTHING else decides the order: no engagement, dwell or behavioural signal is collected,
 * let alone used ("DENY … as ranking inputs — forever"). Expert-content interleaving at
 * fixed intervals is NOT built yet (no expert content exists to interleave).
 *
 * Never shown: enforcement-hidden posts, author-deleted posts, demo-seeded rows, posts of a
 * man who has asked to be deleted (gone from view at once, not after the grace period), and —
 * on the HOME feed — posts from a sensitive room to anyone who is not in that room.
 * Only the pseudonymous handle leaves the server, never an account id.
 */
export interface FeedPost {
  id: string; handle: string; roomId: string; roomName: string; body: string; createdAt: string; mine: boolean;
  /** null: hidden from this reader (F4) */
  respectN: number | null; solidarityN: number | null; myRespect: boolean; mySolidarity: boolean;
  /** up to 3 most recent handles per reaction — the faces the design stacks beside each count */
  respectBy: string[]; solidarityBy: string[];
  /** M5.3 rally: opened by a moderator; how many men asked; whether I asked */
  rallyOpenedAt: string | null; rallyAsked: number; myRallyRequest: boolean;
  /** U9: he saved it (A17); only ever his own flag, never a count */
  mySaved: boolean;
  /** L977: only he sees it now; never true on another man's post, because he is never sent one */
  covered: boolean;
}

// Counts only (NODE A9). These columns are DISPLAY data: the ORDER BY below never reads them.
const REACTIONS = `
  CASE WHEN ${countsSeen('$1')} THEN (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'respect') END AS respect_n,
  CASE WHEN ${countsSeen('$1')} THEN (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'solidarity') END AS solidarity_n,
  EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'respect') AS my_respect,
  EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'solidarity') AS my_solidarity,
  ARRAY(SELECT a2.handle FROM operational.reactions x JOIN operational.accounts a2 ON a2.id = x.account_id
         WHERE x.post_id = p.id AND x.kind = 'respect' AND ${countsSeen('$1')} AND ${notBlocked('$1', 'x.account_id')} AND ${notMuted('$1', 'x.account_id')} ORDER BY x.created_at DESC LIMIT 3) AS respect_by,
  ARRAY(SELECT a2.handle FROM operational.reactions x JOIN operational.accounts a2 ON a2.id = x.account_id
         WHERE x.post_id = p.id AND x.kind = 'solidarity' AND ${countsSeen('$1')} AND ${notBlocked('$1', 'x.account_id')} AND ${notMuted('$1', 'x.account_id')} ORDER BY x.created_at DESC LIMIT 3) AS solidarity_by,
  p.rally_opened_at,
  (SELECT count(*)::int FROM operational.rally_requests q WHERE q.post_id = p.id AND (p.rally_opened_at IS NOT NULL OR q.account_id = $1)) AS rally_asked, -- F6: before it is open, only his own ask
  EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id = $1) AS my_rally_request,
  EXISTS (SELECT 1 FROM operational.saved_posts sp WHERE sp.post_id = p.id AND sp.account_id = $1) AS my_saved, p.covered_at IS NOT NULL AS covered`;

/**
 * L609 (A5): who may see a post by its visibility. His own always. 'trusted': a man he has messaged (he sent a message in
 * their thread) and neither has blocked the other. 'room' and 'public' are decided per place: the home feed (VISIBLE_ON_HOME) and the room itself.
 */
const SEES = trustedSees('$1'); // L618: the one rule, shared (post-access.ts)
/** on Home a 'room' post reaches the room's members only ("Only the room you pick"); in the room itself, anyone who opens it */
const VISIBLE_ON_HOME = `(p.visibility <> 'room' OR m.account_id IS NOT NULL OR p.account_id = $1)`;

const BASE = `
  FROM operational.posts p
  JOIN operational.accounts a ON a.id = p.account_id
  JOIN operational.rooms r ON r.id = p.room_id
  LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
 WHERE p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo
   AND a.deletion_requested_at IS NULL
   AND ${SEES} AND ${notMuted('$1', 'p.account_id')}`;

const shape = (r: Record<string, unknown>): FeedPost => ({
  id: r.id as string,
  handle: r.handle as string,
  roomId: r.room_id as string,
  roomName: r.room_name as string,
  body: r.body as string,
  createdAt: (r.created_at as Date).toISOString(),
  mine: r.mine as boolean,
  respectN: r.respect_n as number | null,
  solidarityN: r.solidarity_n as number | null,
  myRespect: r.my_respect as boolean,
  mySolidarity: r.my_solidarity as boolean,
  respectBy: r.respect_by as string[],
  solidarityBy: r.solidarity_by as string[],
  rallyOpenedAt: r.rally_opened_at ? (r.rally_opened_at as Date).toISOString() : null,
  rallyAsked: r.rally_asked as number,
  myRallyRequest: r.my_rally_request as boolean,
  mySaved: r.my_saved as boolean,
  covered: r.covered as boolean
});

/** F28: where a page of the feed ends: "1 or 0 (his room or not), when in microseconds, which post". The order is his rooms first, so the time alone would skip posts. */
export const FEED_PLACE = /^([01])~(\d{1,17})~([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

const MICROS = `(extract(epoch FROM p.created_at) * 1000000)::bigint`; // exact; a JavaScript date would round it and skip or repeat a post

export async function feedFor(accountId: string, opts: { limit?: number } = {}): Promise<FeedPost[]> {
  return (await feedPage(accountId, opts)).posts;
}

/** One page of the feed, and the place the next one starts (null: he has seen them all). */
export async function feedPage(accountId: string, opts: { limit?: number; after?: string } = {}): Promise<{ posts: FeedPost[]; next: string | null }> {
  const limit = Math.min(Math.max(opts.limit ?? 30, 1), 200);
  const at = FEED_PLACE.exec(opts.after ?? '');
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, p.room_id, r.name AS room_name, p.created_at, a.handle, (p.account_id = $1) AS mine,
            (m.account_id IS NOT NULL)::int || '~' || ${MICROS} || '~' || p.id AS place,
            ${REACTIONS}
     ${BASE}
       AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1)
       AND NOT r.wall -- F2: wins and questions have their own pages
       AND r.tier NOT IN ('private', 'crew') -- L415: a private Fireside is never on the home feed, his own included (a shared screen)
       AND ${VISIBLE_ON_HOME}
       AND ($3::int IS NULL OR ((m.account_id IS NOT NULL)::int, ${MICROS}, p.id) < ($3::int, $4::bigint, $5::uuid))
     ORDER BY (m.account_id IS NOT NULL) DESC, p.created_at DESC, p.id DESC
     LIMIT $2`,
    [accountId, limit + 1, at ? Number(at[1]) : null, at?.[2] ?? null, at?.[3] ?? null]
  );
  const seen = rows.slice(0, limit);
  return { posts: seen.map(shape), next: rows.length > limit ? (seen.at(-1)!.place as string) : null };
}

/** F33 (A16): his words in posts everyone on Home may see, newest first. Never a sensitive room (his own included), a private
 *  Fireside, a crew or a wall. The words are used for this one question: never stored, never logged. */
export async function searchPosts(accountId: string, words: string, limit = 20): Promise<Pick<FeedPost, 'id' | 'handle' | 'roomName' | 'body' | 'createdAt' | 'mine'>[]> {
  const each = [...new Set(words.toLowerCase().split(/\s+/).filter(Boolean))].map((w) => '%' + w.replace(/[\\%_]/g, '\\$&') + '%');
  if (!each.length) return [];
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, r.name AS room_name, p.created_at, a.handle, (p.account_id = $1) AS mine
     ${BASE}
       AND NOT r.sensitive AND NOT r.wall AND r.tier NOT IN ('private', 'crew') AND ${VISIBLE_ON_HOME}
       AND p.body ILIKE ALL ($2::text[])
     ORDER BY p.created_at DESC, p.id DESC LIMIT $3`, [accountId, each, limit]);
  return rows.map((r) => ({ id: r.id, handle: r.handle, roomName: r.room_name, body: r.body, createdAt: (r.created_at as Date).toISOString(), mine: r.mine }));
}

/** A room's own posts, oldest first (it reads as a conversation). A sensitive room is readable only by its members. */
export async function roomPosts(accountId: string, roomId: string, limit = 100, during: { from: string; to: string } | null = null): Promise<FeedPost[]> {
  const cfg = await knownRoom(roomId);
  if (!cfg || cfg.wall) return []; // F2: a wall has its own page, where counts go to the author alone
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, p.room_id, r.name AS room_name, p.created_at, a.handle, (p.account_id = $1) AS mine,
            ${REACTIONS}
     ${BASE}
       AND p.room_id = $2
       AND (NOT r.sensitive OR m.account_id IS NOT NULL)
       AND ($4::timestamptz IS NULL OR (p.created_at >= $4 AND p.created_at < $5))
     ORDER BY p.created_at DESC -- F10: the newest ones; the oldest 100 hid every new word in a busy room
     LIMIT $3`,
    [accountId, roomId, Math.min(limit, 200), during?.from ?? null, during?.to ?? null]
  );
  return rows.reverse().map(shape);
}
