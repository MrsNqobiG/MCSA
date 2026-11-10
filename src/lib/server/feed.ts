import { getPool } from './db';
import { knownRoom } from './posts';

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
  respectN: number; solidarityN: number; myRespect: boolean; mySolidarity: boolean;
  /** up to 3 most recent handles per reaction — the faces the design stacks beside each count */
  respectBy: string[]; solidarityBy: string[];
  /** M5.3 rally: opened by a moderator; how many men asked; whether I asked */
  rallyOpenedAt: string | null; rallyAsked: number; myRallyRequest: boolean;
}

// Counts only (NODE A9). These columns are DISPLAY data: the ORDER BY below never reads them.
const REACTIONS = `
  (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'respect') AS respect_n,
  (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'solidarity') AS solidarity_n,
  EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'respect') AS my_respect,
  EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'solidarity') AS my_solidarity,
  ARRAY(SELECT a2.handle FROM operational.reactions x JOIN operational.accounts a2 ON a2.id = x.account_id
         WHERE x.post_id = p.id AND x.kind = 'respect' ORDER BY x.created_at DESC LIMIT 3) AS respect_by,
  ARRAY(SELECT a2.handle FROM operational.reactions x JOIN operational.accounts a2 ON a2.id = x.account_id
         WHERE x.post_id = p.id AND x.kind = 'solidarity' ORDER BY x.created_at DESC LIMIT 3) AS solidarity_by,
  p.rally_opened_at,
  (SELECT count(*)::int FROM operational.rally_requests q WHERE q.post_id = p.id) AS rally_asked,
  EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id = $1) AS my_rally_request`;

/**
 * L609 (A5): who may see a post by its visibility. His own always. 'trusted': a man he has messaged (he sent a message in
 * their thread) and neither has blocked the other. 'room' and 'public' are decided per place: the home feed (VISIBLE_ON_HOME) and the room itself.
 */
const SEES = `(p.account_id = $1 OR p.visibility <> 'trusted' OR (
      -- "majita YOU'VE messaged": the author himself sent a message in a thread with the viewer (security review of L609:
      -- a thread the viewer opened, or one the author never wrote in, does not make him trusted)
      EXISTS (SELECT 1 FROM operational.dm_threads t JOIN operational.dm_messages dm ON dm.thread_id = t.id AND dm.sender_id = p.account_id
               WHERE (t.a_id = p.account_id AND t.b_id = $1) OR (t.b_id = p.account_id AND t.a_id = $1))
  AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = p.account_id AND b.blocked_id = $1) OR (b.blocker_id = $1 AND b.blocked_id = p.account_id))))`;
/** on Home a 'room' post reaches the room's members only ("Only the room you pick"); in the room itself, anyone who opens it */
const VISIBLE_ON_HOME = `(p.visibility <> 'room' OR m.account_id IS NOT NULL OR p.account_id = $1)`;

const BASE = `
  FROM operational.posts p
  JOIN operational.accounts a ON a.id = p.account_id
  JOIN operational.rooms r ON r.id = p.room_id
  LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
 WHERE p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo
   AND a.deletion_requested_at IS NULL
   AND ${SEES}`;

const shape = (r: Record<string, unknown>): FeedPost => ({
  id: r.id as string,
  handle: r.handle as string,
  roomId: r.room_id as string,
  roomName: r.room_name as string,
  body: r.body as string,
  createdAt: (r.created_at as Date).toISOString(),
  mine: r.mine as boolean,
  respectN: r.respect_n as number,
  solidarityN: r.solidarity_n as number,
  myRespect: r.my_respect as boolean,
  mySolidarity: r.my_solidarity as boolean,
  respectBy: r.respect_by as string[],
  solidarityBy: r.solidarity_by as string[],
  rallyOpenedAt: r.rally_opened_at ? (r.rally_opened_at as Date).toISOString() : null,
  rallyAsked: r.rally_asked as number,
  myRallyRequest: r.my_rally_request as boolean
});

export async function feedFor(accountId: string, opts: { limit?: number; before?: string } = {}): Promise<FeedPost[]> {
  const limit = Math.min(Math.max(opts.limit ?? 30, 1), 200);
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, p.room_id, r.name AS room_name, p.created_at, a.handle, (p.account_id = $1) AS mine,
            ${REACTIONS}
     ${BASE}
       AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1)
       AND r.tier <> 'private' -- L415: a private Fireside is never on the home feed, his own included (a shared screen)
       AND ${VISIBLE_ON_HOME}
       AND ($3::timestamptz IS NULL OR p.created_at < $3)
     ORDER BY (m.account_id IS NOT NULL) DESC, p.created_at DESC
     LIMIT $2`,
    [accountId, limit, opts.before ?? null]
  );
  return rows.map(shape);
}

/** A room's own posts, oldest first (it reads as a conversation). A sensitive room is readable only by its members. */
export async function roomPosts(accountId: string, roomId: string, limit = 100): Promise<FeedPost[]> {
  const cfg = await knownRoom(roomId);
  if (!cfg) return [];
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, p.room_id, r.name AS room_name, p.created_at, a.handle, (p.account_id = $1) AS mine,
            ${REACTIONS}
     ${BASE}
       AND p.room_id = $2
       AND (NOT r.sensitive OR m.account_id IS NOT NULL)
     ORDER BY p.created_at ASC
     LIMIT $3`,
    [accountId, roomId, Math.min(limit, 200)]
  );
  return rows.map(shape);
}
