import { stickersAt } from './stickers';
import cfg from '../../../config/one-post.v0.json';
import walls from '../../../config/walls.v0.json';
import { eachInTurn } from './run-once';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notMuted, POST_FROM as FROM, POST_VISIBLE as VISIBLE } from './post-access';
import { log } from './log';
import { presortForReview, presortSafely } from './posts';
import { autoRules, holdAgain, tellHeld, whyHeld, type HoldKind } from './post-holds';

/**
 * F1 (N8, MJ-10..MJ-13) — one post with its replies, and what its author may do with it. OPERATIONAL store; the clinical
 * store is asked one yes/no question (is a safety item about this post open?) and its answer is never sent to a member.
 *  - edit: his own words, for a short time; the words before each edit are kept for him (s23) and staff moderators only;
 *  - delete, whenever he likes, gone for everyone at once. The words themselves are wiped at once too, unless a report or a safety
 *    item about the post is still open: then only that review can read them, and the hourly sweep wipes them after it.
 *    ⟦LAWYER: confirm that hold⟧
 *  - replies: open unless he turns them off, the words are heavy, or the room is the sensitive one (operator).
 */
export const editWindowMinutes: number = cfg.editWindowMinutes;
export const MAX_BODY = 5000; // the column's own limit
/** what stands where his words were */
export const WIPED = '[deleted]';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Reply { id: string; handle: string; body: string; createdAt: string; edited: boolean; mine: boolean; canEdit: boolean;
  /** Pass it down: the asker may mark this answer; and the mark, for the two of them alone (F2) */
  canMark: boolean; helpful: boolean }
export interface OnePost {
  id: string; parentId: string | null; handle: string; roomId: string; roomName: string; body: string; /** F108: 'help' or 'tool:<id>' under words he chose to share */ card: string | null; createdAt: string;
  edited: boolean; /** F227: set by the API for a verified professional */ askEdits?: boolean; mine: boolean; myRespect: boolean; mySolidarity: boolean; mySaved: boolean; rallyOpen: boolean;
  /** what he may still do about a rally here: ask, wait for the answer, or nothing (a moderator said no) */
  rallyAsk: 'can' | 'asked' | 'closed';
  maxLength: number; replies: 'open' | 'closed'; items: Reply[]; more: string | null;
  /** F443 (A6): the stickers he may put here, his own, and how many of each (the author's, or shown by him) */
  stickers: { can: string[]; mine: string | null; got: { label: string; n: number }[] };
  /** hidden (null) from everyone but the author, unless he shows them (operator, 25 Oct; F4) */
  counts: { respectN: number; solidarityN: number } | null;
  own: { /** MJ-16: a brother asked and he can answer; what he said, if anything */ rally: { asked: boolean; answer: 'yes' | 'no' | null };
    showCounts: boolean; canEdit: boolean; editUntil: string; canReopen: boolean } | null;
}

/** a win or a question stays as short as it was when he posted it */
const maxLength = (roomId: string, parentId: string | null): number => (parentId ? undefined : [walls.wins, walls.passdown].find((w) => w.id === roomId)?.maxLength) ?? MAX_BODY;

/** 'createdAt_id' of the last reply shown; anything else is the first page */
function cursor(after: string | null | undefined): [string, string] | [null, null] {
  const [at, id] = String(after ?? '').split('_');
  return /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(at) && !Number.isNaN(Date.parse(at)) && UUID.test(id ?? '') ? [at, id] : [null, null];
}

export async function onePost(viewer: string, postId: string, after?: string | null): Promise<OnePost | null> {
  if (!UUID.test(postId)) return null;
  const op = getPool('operational');
  const p = (await op.query(
    `SELECT p.id, p.parent_id, a.handle, p.room_id, r.name AS room_name, p.body, p.card, p.created_at, p.edited_at, (p.account_id = $1) AS mine,
            (p.replies_closed OR r.tier = 'sensitive') AS closed, r.tier, r.wall, p.show_counts, p.rally_opened_at, p.rally_declined_at, p.rally_asked_at, p.rally_answer,
            EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id = $1) AS my_ask,
            p.created_at + make_interval(mins => $3) AS edit_until, p.created_at + make_interval(mins => $3) > now() AND NOT EXISTS (SELECT 1 FROM operational.crew_linkups l WHERE l.post_id = p.id) AS in_window,
            EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'respect') AS my_respect,
            EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'solidarity') AS my_solidarity,
            EXISTS (SELECT 1 FROM operational.saved_posts s WHERE s.post_id = p.id AND s.account_id = $1) AS my_saved,
            (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'respect') AS respect_n,
            (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'solidarity') AS solidarity_n
       ${FROM} WHERE p.id = $2 AND ${VISIBLE}`, [viewer, postId, editWindowMinutes])).rows[0];
  if (!p) return null;
  const rallyOpen = p.rally_opened_at !== null;
  let items: Reply[] = [], more: string | null = null;
  if (!p.parent_id && !rallyOpen) { // an open rally's words belong to the rally, behind its moderator review (rally.ts)
    const [at, lastId] = cursor(after);
    const { rows } = await op.query(
      `SELECT p.id, a.handle, p.body, p.created_at, p.edited_at, (p.account_id = $1) AS mine, p.created_at + make_interval(mins => $6) > now() AS in_window,
              EXISTS (SELECT 1 FROM operational.helpful_marks h WHERE h.answer_id = p.id AND (h.marked_by = $1 OR p.account_id = $1)) AS helpful,
              to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '_' || p.id AS cursor
         ${FROM} WHERE p.parent_id = $2 AND ${VISIBLE} AND ${notMuted('$1', 'p.account_id')}
          AND ($3::timestamptz IS NULL OR (p.created_at, p.id) > ($3::timestamptz, $4::uuid))
        ORDER BY p.created_at, p.id LIMIT $5`, [viewer, postId, at, lastId, cfg.repliesPerPage + 1, editWindowMinutes]);
    const page = rows.slice(0, cfg.repliesPerPage);
    items = page.map((x) => ({ id: x.id, handle: x.handle, body: x.body, createdAt: x.created_at.toISOString(), edited: x.edited_at !== null, mine: x.mine, canEdit: x.mine && x.in_window, canMark: p.mine && !x.mine && p.room_id === walls.passdown.id, helpful: x.helpful }));
    more = rows.length > page.length ? page[page.length - 1].cursor : null;
  }
  return {
    id: p.id, parentId: p.parent_id, handle: p.handle, roomId: p.room_id, roomName: p.room_name, body: p.body, card: p.card as string | null, createdAt: p.created_at.toISOString(),
    edited: p.edited_at !== null, mine: p.mine, myRespect: p.my_respect, mySolidarity: p.my_solidarity, mySaved: p.my_saved, rallyOpen,
    rallyAsk: rallyOpen || p.parent_id || p.rally_declined_at || p.wall || p.tier === 'crew' ? 'closed' : p.my_ask || (p.mine && p.rally_answer === 'yes') ? 'asked' : 'can',
    maxLength: maxLength(p.room_id, p.parent_id), replies: p.closed ? 'closed' : 'open', items, more,
    stickers: await stickersAt(viewer, { id: p.id, roomId: p.room_id, mine: p.mine, counted: p.mine || p.show_counts }),
    counts: p.mine || p.show_counts ? { respectN: p.respect_n, solidarityN: p.solidarity_n } : null,
    own: p.mine ? {
      rally: { asked: !rallyOpen && !p.rally_declined_at && p.rally_asked_at !== null, answer: p.rally_answer },
      showCounts: p.show_counts, canEdit: p.in_window && !rallyOpen, editUntil: p.edit_until.toISOString(),
      canReopen: p.tier !== 'sensitive' && !(p.closed && (await safetyItem(postId, false)))
    } : null
  };
}

/** Is there a safety item about this post (still open, or any)? A store that cannot answer counts as yes. */
async function safetyItem(postId: string, openOnly: boolean): Promise<boolean> {
  try {
    const r = await getPool('clinical').query(
      `SELECT 1 FROM clinical.review_items WHERE post_ref = $1 AND queue = 'distress' ${openOnly ? `AND status = 'open'` : ''} LIMIT 1`, [postId]);
    return (r.rowCount ?? 0) > 0;
  } catch { return true; }
}
const REPORT_OPEN = `EXISTS (SELECT 1 FROM operational.reports q WHERE q.target_kind = 'post' AND q.target_ref = p.id::text AND q.status = 'open')`;

export type EditResult = { ok: true; changed: boolean; /** F196: a room rule makes it wait for a person now */ held?: HoldKind } | { ok: false; reason: 'not_found' | 'empty' | 'too_long' | 'window_closed' | 'rally_open' } | { ok: false; reason: 'changed_elsewhere'; now: string };

/** `was`: the words the page showed him (F260). If others stand there by now, from his other phone, nothing is written over: he is shown them. */
export async function editPost(accountId: string, postId: string, raw: string, was?: string): Promise<EditResult> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const body = raw.trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (body.length > MAX_BODY) return { ok: false, reason: 'too_long' };
  const client = await getPool('operational').connect();
  let result: EditResult;
  let words = body;
  try {
    await client.query('BEGIN');
    const p = (await client.query(
      `SELECT body, room_id, parent_id, presort_due, rally_opened_at, created_at + make_interval(mins => $3) > now() AND NOT EXISTS (SELECT 1 FROM operational.crew_linkups l WHERE l.post_id = posts.id) AS in_window FROM operational.posts -- F446: a link-up stays as a person read it
        WHERE id = $1 AND account_id = $2 AND (NOT hidden OR EXISTS (SELECT 1 FROM operational.post_holds h WHERE h.post_id = posts.id AND h.state = 'waiting')) AND deleted_at IS NULL AND NOT is_demo FOR UPDATE`, [postId, accountId, editWindowMinutes])).rows[0];
    if (!p) result = { ok: false, reason: 'not_found' };
    else if (!p.in_window) result = { ok: false, reason: 'window_closed' };
    else if (p.rally_opened_at) result = { ok: false, reason: 'rally_open' }; // a moderator opened the rally on the words as they stood
    else if (body.length > maxLength(p.room_id, p.parent_id)) result = { ok: false, reason: 'too_long' };
    else if (p.body === body) result = { ok: true, changed: false };
    else if (was !== undefined && p.body !== was) result = { ok: false, reason: 'changed_elsewhere', now: p.body };
    else {
      await client.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, $3)`, [postId, accountId, p.body]);
      // a rally word a moderator already showed was shown for its old words: it waits for a person again
      await client.query(`UPDATE operational.posts SET body = $2, edited_at = now(), presort_due = true, reviewed_at = NULL, reviewed_by = NULL WHERE id = $1`, [postId, body]);
      if (p.presort_due) words = `${p.body}\n${body}`; // the words before were never checked: they are checked now, with the new ones
      const held = whyHeld(await autoRules(p.room_id), body); // F196: a link added later waits as one posted with it does
      if (held) await holdAgain(client, postId, held);
      result = { ok: true, changed: true, ...(held ? { held } : {}) };
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  if (result.ok && result.changed) {
    await auditEvent(accountId, 'post.edited', { postId }); // never the words
    if (result.held) void tellHeld(accountId, postId);
    await presortSafely(accountId, postId, words, body); // the edit is published first, exactly as a post is
  }
  return result;
}

export async function deletePost(accountId: string, postId: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.posts p SET deleted_at = now() WHERE p.id = $1 AND p.account_id = $2 AND p.deleted_at IS NULL AND NOT p.is_demo`, [postId, accountId]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await auditEvent(accountId, 'post.deleted', { postId });
  // Never said to him whether a copy is held: that would tell a man he has been reported. The page says the rule instead.
  // A wipe that fails here is done by the hourly sweep; the post is already gone for everyone.
  await wipe(postId).catch(() => { log.error('post_wipe_failed', {}); });
  return { ok: true };
}

/** F32: he took it back and his phone can't tell whether it landed. If it had not, a deleted, empty row takes its reference, so
 *  a copy still on its way finds the reference used and never appears (the unique index decides, whichever comes first). */
export async function deletePostByRef(accountId: string, clientRef: string, roomId: string): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.posts (account_id, room_id, body, client_ref, deleted_at, wiped_at, derived_from)
     SELECT $1, id, $4, $2, now(), now(), 'taken_back' FROM operational.rooms WHERE id = $3
     ON CONFLICT (account_id, client_ref) WHERE client_ref IS NOT NULL DO NOTHING`, [accountId, clientRef, roomId, WIPED]);
  const p = (await getPool('operational').query(`SELECT id FROM operational.posts WHERE account_id = $1 AND client_ref = $2 AND deleted_at IS NULL`, [accountId, clientRef])).rows[0];
  if (p) await deletePost(accountId, p.id as string);
}

/** Removes the words and the edit history of one deleted post, unless a review of it is still open. */
async function wipe(postId: string): Promise<boolean> {
  if (await safetyItem(postId, true)) return false;
  const r = await getPool('operational').query(
    `WITH done AS (UPDATE operational.posts p SET body = $2, card = NULL, wiped_at = now() WHERE p.id = $1 AND p.deleted_at IS NOT NULL AND p.wiped_at IS NULL AND NOT p.presort_due AND NOT ${REPORT_OPEN} RETURNING p.id),
          gone AS (DELETE FROM operational.post_edits e USING done WHERE e.post_id = done.id)
     SELECT id FROM done`, [postId, WIPED]);
  return (r.rowCount ?? 0) > 0;
}

/** Hourly: posts whose review has ended since he deleted them. Safe to run twice at once (each wipe is one statement). */
export async function wipeDeletedPosts(): Promise<number> {
  // the held ones are left out first, so they can never fill the batch and keep the others waiting
  const held = (await getPool('clinical').query(`SELECT DISTINCT post_ref FROM clinical.review_items WHERE queue = 'distress' AND status = 'open'`)).rows.map((r) => r.post_ref as string);
  const { rows } = await getPool('operational').query(
    `SELECT p.id FROM operational.posts p
      WHERE p.deleted_at IS NOT NULL AND p.wiped_at IS NULL AND NOT p.presort_due AND NOT (p.id = ANY($1::uuid[])) AND NOT ${REPORT_OPEN}
      ORDER BY p.deleted_at LIMIT 500`, [held]);
  let n = 0;
  await eachInTurn(rows, async ({ id }) => { if (await wipe(id)) n++; });
  return n;
}

export async function setRepliesClosed(accountId: string, postId: string, closed: boolean): Promise<{ ok: true; replies: 'open' | 'closed' } | { ok: false; reason: 'not_found' | 'stays_closed' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const p = (await op.query(
    `SELECT r.tier, p.replies_closed FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id
      WHERE p.id = $1 AND p.account_id = $2 AND p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo`, [postId, accountId])).rows[0];
  if (!p) return { ok: false, reason: 'not_found' };
  if (!closed && (p.tier === 'sensitive' || (p.replies_closed && (await safetyItem(postId, false))))) return { ok: false, reason: 'stays_closed' };
  await op.query(`UPDATE operational.posts SET replies_closed = $2 WHERE id = $1`, [postId, closed]);
  if (!closed && (await safetyItem(postId, false))) { // flagged between the look and the change: it stays closed
    await op.query(`UPDATE operational.posts SET replies_closed = true WHERE id = $1`, [postId]);
    return { ok: false, reason: 'stays_closed' };
  }
  await auditEvent(accountId, closed ? 'post.replies_closed' : 'post.replies_opened', { postId });
  return { ok: true, replies: closed ? 'closed' : 'open' };
}

/** MJ-11 — the author shows or hides how many men reacted to his post or reply. */
export async function setShowCounts(accountId: string, postId: string, on: boolean): Promise<{ ok: true; counts: 'shown' | 'hidden' } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.posts SET show_counts = $3 WHERE id = $1 AND account_id = $2 AND NOT hidden AND deleted_at IS NULL AND NOT is_demo`, [postId, accountId, on]);
  return r.rowCount ? { ok: true, counts: on ? 'shown' : 'hidden' } : { ok: false, reason: 'not_found' };
}

/**
 * Every minute: posts whose words never got through the pre-sort because the clinical store did not answer. The words
 * before each edit count too, so softening a post while it waits hides nothing from the person who reviews.
 */
export async function retryPresort(): Promise<number> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.account_id, p.body AS live, concat_ws(E'\n', p.body, (SELECT string_agg(e.old_body, E'\n') FROM operational.post_edits e WHERE e.post_id = p.id)) AS words
       FROM operational.posts p WHERE p.presort_due AND p.wiped_at IS NULL AND GREATEST(p.created_at, p.edited_at) < now() - interval '30 seconds'
      ORDER BY p.created_at LIMIT 100`);
  await eachInTurn(rows, (r) => presortForReview(r.account_id, r.id, r.words, r.live)); // one that fails never keeps the posts after it from the pre-sort
  return rows.length;
}
