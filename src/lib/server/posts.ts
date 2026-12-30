import { finishing } from './shutdown';
import lexicon from '../../../config/lexicon.v2.json';
import gbv from '../../../config/gbv.v0.json';
import wallsCfg from '../../../config/walls.v0.json';
import { presortWith } from '../lexicon.js';
import { getPool } from './db';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
import { log } from './log';
import { notify, lines, roomForLine } from './notifications';
import { FIRESIDES, isFireside, firesideRoomsOnce } from './firesides';
import { ROOMS } from '../mockup/logic.js';
import { notifyAllowed } from './room-prefs';
import { isLeaving, trustedSees } from './post-access';
import { pausedIn } from './notices';

/**
 * Posts + the human-review queue (NODE A6; GBV addendum G1–G2).
 *
 * The order below IS the rule "block the harmful, never block the hurting":
 *   1. the post is published — unconditionally, before anything is inferred;
 *   2. only then is it pre-sorted, and only if he consented to crisis features
 *      (pre-sorting infers something health-adjacent: a data use, so consent gates it —
 *      help itself is never gated);
 *   3. a hit creates ONE distress-queue item for a human. Nothing else happens: no block,
 *      no hide, no notification to anyone outside the platform, no automated action.
 * `gbv_own_behaviour` additionally sets legal_open — duty-to-warn is an OPEN legal item
 * (MDR), so reviewers are told to offer help only and escalate to the operator.
 */
export const presort = (text: string) => presortWith(lexicon as never, text);

interface RoomCfg { id: string; name: string; desc: string; minors: boolean; sensitive: boolean; stickers: string[] | null; wall?: true }

export function roomConfig(roomId: string): RoomCfg | null {
  // L415: a private Fireside is a room for posting and reading by its members (sensitive, so never on another man's feed);
  // joining and leaving go only through firesides.ts, which asks for and records his consent
  const fs = FIRESIDES.find((f) => f.id === roomId);
  if (fs) return { id: fs.id, name: fs.name, desc: fs.desc, minors: !fs.adultsOnly, sensitive: true, stickers: null };
  if (roomId === gbv.room.id) {
    return { id: gbv.room.id, name: gbv.room.name, desc: gbv.room.desc, minors: gbv.room.minors, sensitive: gbv.room.sensitive === true, stickers: gbv.room.allowedStickerCategories };
  }
  const w = [wallsCfg.wins, wallsCfg.passdown].find((x) => x.id === roomId); // F2: a place to post, never a room he is in
  if (w) return { id: w.id, name: w.name, desc: w.desc, minors: false, sensitive: false, stickers: null, wall: true };
  const r = (ROOMS as { id: string; name: string; desc: string }[]).find((x) => x.id === roomId);
  if (r) return { id: r.id, name: r.name, desc: r.desc, minors: true, sensitive: false, stickers: null };
  const c = COMMUNITY.get(roomId); // L613: a room opened from an approved Fireside request (open tier)
  return c ? { id: c.id, name: c.name, desc: c.desc, minors: true, sensitive: false, stickers: null } : null;
}

/** L613: community rooms (approved Fireside requests) live in the database; this process's copy of them */
const COMMUNITY = new Map<string, { id: string; name: string; desc: string }>();
let communityAt = 0;
async function loadCommunity(): Promise<void> {
  communityAt = Date.now();
  const { rows } = await getPool('operational').query(`SELECT id, name, description FROM operational.rooms WHERE community AND tier = 'open'`);
  COMMUNITY.clear();
  for (const r of rows) COMMUNITY.set(r.id, { id: r.id, name: r.name, desc: r.description });
}
/** L624: a room this process just opened (an approval) is known at once, not after the next 5-second re-read */
export function rememberCommunityRoom(r: { id: string; name: string; desc: string }): void { COMMUNITY.set(r.id, { ...r }); }

/**
 * L613: roomConfig, but a room opened by another process since this one last looked is found too. A miss re-reads the
 * community rooms at most once every 5 seconds, so made-up room ids cannot turn into a query each.
 */
export async function knownRoom(roomId: string): Promise<RoomCfg | null> {
  if (/^k-[0-9a-f]{10}$/.test(roomId)) { // F7: a crew's own room; never named to anyone outside it (sensitive)
    const { rows } = await getPool('operational').query(`SELECT id, name FROM operational.rooms WHERE id = $1 AND tier = 'crew'`, [roomId]);
    return rows[0] ? { id: rows[0].id, name: rows[0].name, desc: '', minors: false, sensitive: true, stickers: null } : null;
  }
  const hit = roomConfig(roomId);
  if (hit || !/^c-[0-9a-f]{10}$/.test(roomId) || Date.now() - communityAt < 5000) return hit;
  await loadCommunity();
  return roomConfig(roomId);
}

/** Rooms come from the mock-up's own ROOMS list plus the operator-approved GBV room. Idempotent. */
export async function ensureRooms(): Promise<void> {
  const op = getPool('operational');
  const all = [...(ROOMS as { id: string }[]).map((r) => r.id), gbv.room.id, wallsCfg.wins.id, wallsCfg.passdown.id];
  for (const rid of [...new Set(all)]) {
    const c = roomConfig(rid)!;
    await op.query(
      `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, wall) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
         minors = EXCLUDED.minors, sticker_categories = EXCLUDED.sticker_categories, sensitive = EXCLUDED.sensitive, wall = EXCLUDED.wall`,
      [c.id, c.name, c.desc, c.minors, c.stickers, c.sensitive, c.wall === true]
    );
  }
}

let roomsReady: Promise<void> | null = null;
/** rooms are inserted once per process before the first write that needs them */
const rooms = () => (roomsReady ??= ensureRooms().catch((e) => { roomsReady = null; throw e; }));

export async function joinRoom(accountId: string, roomId: string): Promise<boolean> {
  const known = await knownRoom(roomId);
  if (!known || known.wall || isFireside(roomId) || roomId.startsWith('k-')) return false; // F7: a crew only through its charter (crews.ts); L415: a Fireside is joined only with his consent (firesides.ts)
  await rooms();
  await getPool('operational').query(
    `INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [roomId, accountId]
  );
  // deliberately NO analytics event and NO room id in the audit trail: support-room
  // membership can imply health status (CLAUDE.md §2)
  await auditEvent(accountId, 'room.joined', {});
  return true;
}

export async function leaveRoom(accountId: string, roomId: string): Promise<boolean> {
  if (!(await knownRoom(roomId)) || isFireside(roomId) || roomId.startsWith('k-')) return false; // F7: a crew through crews.ts; L415: leaving a Fireside records the withdrawal (firesides.ts)
  // F9: he also stops playing or cheering for it. Before his settings go: they may be what kept his name out of a challenge.
  await getPool('operational').query(
    `DELETE FROM operational.challenge_parts p USING operational.fireside_challenges c WHERE p.challenge_id = c.id AND p.account_id = $2 AND c.outcome IS NULL
        AND $1 = CASE p.side WHEN 'from' THEN c.from_room ELSE c.to_room END`, [roomId, accountId]);
  await getPool('operational').query(`DELETE FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [roomId, accountId]);
  await getPool('operational').query(`DELETE FROM operational.room_prefs WHERE room_id = $1 AND account_id = $2`, [roomId, accountId]); // L618
  await auditEvent(accountId, 'room.left', {}); // no room id — membership can imply health status
  return true;
}

export async function myRooms(accountId: string): Promise<string[]> {
  const { rows } = await getPool('operational').query(
    // L415: never a private Fireside: this list reaches the app's own screens (his profile, the room list)
    `SELECT m.room_id FROM operational.room_members m JOIN operational.rooms r ON r.id = m.room_id WHERE m.account_id = $1 AND r.tier NOT IN ('private', 'crew') ORDER BY m.joined_at`, [accountId]);
  return rows.map((r) => r.room_id as string);
}

export type CreatePostResult = { ok: true; postId: string; offeredHelp: boolean } | { ok: false; reason: 'bad_room' | 'empty' | 'bad_visibility' | 'replies_closed' | 'paused' | 'leaving' };

/** L609 (A5): the composer's three picks; none sent = public, as every post was before */
export const VISIBILITIES: readonly string[] = ['room', 'public', 'trusted'];
export type Visibility = 'room' | 'public' | 'trusted';

export async function createPost(input: { accountId: string; roomId: string; body: string; parentId?: string; isDemo?: boolean; rally?: boolean; visibility?: Visibility; repliesClosed?: boolean; clientRef?: string; /** F2: posted through walls.ts */ wall?: { theme?: string; othersCanTry?: boolean } }): Promise<CreatePostResult> {
  const body = input.body.trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (input.visibility !== undefined && !VISIBILITIES.includes(input.visibility)) return { ok: false, reason: 'bad_visibility' };
  const known = await knownRoom(input.roomId);
  if (!known || (known.wall && !input.wall && !input.parentId)) return { ok: false, reason: 'bad_room' };
  await rooms();
  // F32: the same post, sent again after a lost answer. It is asked first: a pause or closed replies since then must not make it "not posted"
  if (input.clientRef) {
    const first = await getPool('operational').query(`SELECT id FROM operational.posts WHERE account_id = $1 AND client_ref = $2`, [input.accountId, input.clientRef]);
    if (first.rowCount) return { ok: true, postId: first.rows[0].id, offeredHelp: false };
  }
  if (await isLeaving(input.accountId)) { // L831: never published, but heavy words still reach a person
    await holdForReview(input.accountId, input.roomId, body);
    return { ok: false, reason: 'leaving' };
  }
  // F5 (MJ-06): paused in this ONE room by a moderator; the answer carries the help link like every other (api/posts)
  if (!input.isDemo && (await pausedIn(input.accountId, input.roomId))) return { ok: false, reason: 'paused' };
  // L417 (security review of L415): a reply must answer a visible top-level post in the SAME room, or nothing is written
  if (input.parentId) {
    const par = await getPool('operational').query(
      // F1 (operator): replies are open except in the sensitive room, on heavy-words posts and where he turned them off;
      // an opened rally takes words either way (each one waits for a moderator, rally.ts)
      `SELECT (p.rally_opened_at IS NOT NULL OR (NOT p.replies_closed AND r.tier <> 'sensitive')) AS takes_replies
         FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id
         LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $3
        WHERE p.id = $1 AND p.room_id = $2 AND p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL
          AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $3) AND ${trustedSees('$3')}`, // L618
      [input.parentId, input.roomId, input.accountId]);
    if (!par.rowCount) return { ok: false, reason: 'bad_room' };
    if (!par.rows[0].takes_replies) return { ok: false, reason: 'replies_closed' };
  }
  // L415: only a member may post in a private Fireside, and posting never makes him one (that needs his consent)
  const fireside = isFireside(input.roomId) || input.roomId.startsWith('k-'); // F7: a crew's room keeps the same rule
  if (fireside) {
    if (isFireside(input.roomId)) await firesideRoomsOnce();
    const member = await getPool('operational').query(`SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [input.roomId, input.accountId]);
    if (!member.rowCount) return { ok: false, reason: 'bad_room' };
  }

  // 1. publish — always, first.
  const { rows } = await getPool('operational').query(
    `WITH p AS (
       INSERT INTO operational.posts (account_id, room_id, parent_id, body, is_demo, visibility, replies_closed, client_ref, presort_due, show_counts)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true,
                 $3::uuid IS NULL AND $2 NOT LIKE 'k-%' AND COALESCE((SELECT show_counts FROM operational.message_settings WHERE account_id = $1), false)) -- F19, ST-06: a post, not a reply or a crew's own talk
       ON CONFLICT (account_id, client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id),
     w AS (INSERT INTO operational.post_wins (post_id, theme, others_can_try) SELECT id, $9, $10 FROM p WHERE $9::text IS NOT NULL)
     SELECT id FROM p`,
    [input.accountId, input.roomId, input.parentId ?? null, body.slice(0, 5000), input.isDemo === true, input.parentId ? 'public' : (input.visibility ?? 'public'),
      !input.parentId && input.repliesClosed === true, input.clientRef ?? null,
      input.wall?.theme ?? null, input.wall?.othersCanTry === true]
  );
  if (!rows.length) { // the same post, sent again after a lost answer: it is already here, once
    const first = await getPool('operational').query(`SELECT id FROM operational.posts WHERE account_id = $1 AND client_ref = $2`, [input.accountId, input.clientRef]);
    return { ok: true, postId: first.rows[0].id, offeredHelp: false };
  }
  const postId: string = rows[0].id;
  await auditEvent(input.accountId, 'post.created', { postId }); // no body, no room
  // M5.3: "Ask for a rally on this" — the author's own request; a moderator decides (rally.ts)
  if (input.rally && !input.parentId && !input.roomId.startsWith('k-')) { // F7: no rallies in a crew
    await getPool('operational').query(`INSERT INTO operational.rally_requests (post_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [postId, input.accountId]);
    await getPool('operational').query(`UPDATE operational.posts SET rally_answer = 'yes', rally_answered_at = now() WHERE id = $1`, [postId]); // F6: asking for his own is his yes
    await auditEvent(input.accountId, 'rally.requested', { postId });
  }
  // M5.1: a reply tells the parent's author — handle and room, never the text
  if (input.parentId) {
    void finishing((async () => {
      const p = (await getPool('operational').query(
        `SELECT p.account_id, a.handle AS author, r.id AS room_id, r.name AS room, r.sensitive, (SELECT handle FROM operational.accounts WHERE id = $2) AS replier
           FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id WHERE p.id = $1`, [input.parentId, input.accountId])).rows[0];
      if (p && p.account_id !== input.accountId && (await notifyAllowed(p.account_id, p.room_id))) await notify( // L607: his "Notify me"
        p.account_id, 'Mentions', lines.reply(p.replier, roomForLine({ id: p.room_id, name: p.room, sensitive: p.sensitive })), postId, 'your_post', input.accountId);
    })()).catch(() => {});
  }
  // the design has no join button: posting in a room is what makes it one of "his" rooms (never a private Fireside)
  if (!fireside && !known.wall) await getPool('operational').query(
    `INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [input.roomId, input.accountId]
  );

  // 2. pre-sort only with consent; 3. a hit → one human-review item, nothing else.
  const offeredHelp = await presortSafely(input.accountId, postId, body, body.slice(0, 5000));
  return { ok: true, postId, offeredHelp };
}

/** what `derived_from` says of words that were never published */
export const HELD = 'held_unpublished';
/**
 * L831: words refused because his deletion is planned go through the same pre-sort, on the same consent. No consent or no hit:
 * nothing is stored. A hit: they are kept as a post that is deleted from its first moment, so no list ever shows it and a
 * cancelled deletion never publishes it; the distress queue reads it by its id, and the hourly sweep wipes the words once that
 * review is done. If the clinical store is down, retryPresort tries again. The same words sent twice are kept once.
 * He is told nothing of it (nobody is told he was flagged), and a failure here never changes his answer.
 */
export async function holdForReview(accountId: string, roomId: string, words: string): Promise<void> {
  try {
    if (!(await hasConsent(accountId, 'crisis_features')) || !presort(words).categories.length) return;
    if (isFireside(roomId)) await firesideRoomsOnce();
    const body = words.slice(0, 5000);
    const { rows } = await getPool('operational').query(
      `INSERT INTO operational.posts (account_id, room_id, body, deleted_at, presort_due, derived_from)
       SELECT $1, $2, $3, now(), true, $4 WHERE NOT EXISTS (SELECT 1 FROM operational.posts WHERE account_id = $1 AND body = $3 AND derived_from = $4 AND wiped_at IS NULL)
       RETURNING id`, [accountId, roomId, body, HELD]);
    if (rows[0]) await presortSafely(accountId, rows[0].id, words, body);
  } catch { log.error('hold_for_review_failed', {}); }
}

/** The post is already live, so a pre-sort that fails never undoes it or tells him it failed: it stays due (retryPresort). */
export async function presortSafely(accountId: string, postId: string, words: string, live = words): Promise<boolean> {
  try { return await presortForReview(accountId, postId, words, live); } catch { log.error('presort_failed', {}); return false; }
}

/**
 * Steps 2 and 3 above, for a new post and for an edited one (one-post.ts): only with his crisis-features consent, and
 * only ever ADDING one item for a person to read. An item still waiting that already covers these words is not doubled.
 * `live` is what the post says now: it stops being due only if that is still what it says (an edit since then waits its own turn).
 * F1 (operator: "replies open except ... on heavy-words posts"): replies on that post close too. The flag carries no
 * reason, so no other man can tell it from replies he turned off himself.
 */
export async function presortForReview(accountId: string, postId: string, words: string, live = words): Promise<boolean> {
  const done = () => getPool('operational').query(`UPDATE operational.posts SET presort_due = false WHERE id = $1 AND body = $2`, [postId, live]);
  if (!(await hasConsent(accountId, 'crisis_features'))) { await done(); return false; }
  // Operator, 22 Sep: "drop the sentence" — the card no longer promises "Nobody was notified",
  // so ordinary heavy words reach the human distress queue too, as NODE A6 always said.
  const hit = presort(words);
  if (!hit.categories.length) { await done(); return false; }
  const item = await getPool('clinical').query(
    `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, legal_open, lexicon_version)
     SELECT $1, $2, 'distress', $3, $4, $5
      WHERE NOT EXISTS (SELECT 1 FROM clinical.review_items WHERE post_ref = $1 AND queue = 'distress' AND status = 'open' AND categories @> $3)
     RETURNING id`,
    [postId, accountId, hit.categories, hit.legalOpen, (lexicon as { version: string }).version]
  );
  if (item.rowCount) await auditEvent(accountId, 'review.queued', { itemId: item.rows[0].id }); // no category, no content
  await getPool('operational').query(`UPDATE operational.posts SET replies_closed = replies_closed OR parent_id IS NULL, presort_due = presort_due AND body <> $2 WHERE id = $1`, [postId, live]);
  return true;
}
