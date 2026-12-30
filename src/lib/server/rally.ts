import rallyCfg from '../../../config/rally.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { countsSeen, trustedSees, notBlocked, notMuted } from './post-access';

/**
 * M5.3 — the majita rally. OPERATIONAL store only; this module never reads the clinical store or the
 * distress queue (the rally is community, not crisis — a post's heavy words still go to the human
 * distress queue through the composer's existing path, independently of any rally).
 *  - anyone may ASK for a rally on a post he can see (the poster included); asking is a toggle;
 *  - F6: nothing is public without the author's yes (asking for his own is his yes); a brother's ask is put to him once;
 *  - only a MODERATOR opens or declines it, recorded on the post with who and when;
 *  - the "Words" are the post's replies: under 'tiered' timing a verified staff member's word shows at
 *    once (with a badge), a peer's word shows to everyone as "In review" until a moderator has seen
 *    it — the moderator can only reveal, never hide (hiding is the enforcement queue's job).
 */
export const timing = (): 'tiered' | 'pre' | 'live' => rallyCfg.timing as 'tiered' | 'pre' | 'live';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAFF = new Set(['expert', 'moderator', 'admin']);

async function visible(accountId: string, postId: string): Promise<boolean> {
  if (!UUID.test(postId)) return false;
  const r = await getPool('operational').query(
    `SELECT 1 FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id
       LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
      WHERE p.id = $2 AND p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL AND NOT r.wall AND r.tier <> 'crew' -- F2: no rally on a win or a question
        AND (NOT r.sensitive OR m.account_id IS NOT NULL OR p.account_id = $1) AND ${trustedSees('$1')}`, [accountId, postId]); // L618
  return (r.rowCount ?? 0) > 0;
}

/** MJ-16: he is asked once per post, however many brothers ask. After his "not now" a brother's ask changes nothing, and no one is told. */
async function askHim(postId: string): Promise<void> {
  const first = await getPool('operational').query(
    `UPDATE operational.posts p SET rally_asked_at = now() WHERE id = $1 AND rally_asked_at IS NULL AND rally_answer IS NULL AND rally_opened_at IS NULL AND rally_declined_at IS NULL
        AND EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id <> p.account_id
                      AND NOT EXISTS (SELECT 1 FROM operational.mutes u WHERE u.muter_id = p.account_id AND u.muted_id = q.account_id)) RETURNING account_id`, [postId]);
  if (first.rowCount) void notify(first.rows[0].account_id, 'System', lines.rallyAsk(), postId, 'rally_ask');
}

/** His ask, stored. True: he had asked for this one already. Null: the day's limit. F456: one at a time per man, so the limit holds when he presses many at once. */
async function askOnce(accountId: string, postId: string): Promise<boolean | null> {
  const q = await getPool('operational').connect();
  try {
    await q.query('BEGIN');
    await q.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['rally-ask:' + accountId]);
    const had = !!(await q.query(`SELECT 1 FROM operational.rally_requests WHERE post_id = $1 AND account_id = $2`, [postId, accountId])).rowCount;
    const full = !had && (await q.query(`SELECT count(*)::int n FROM operational.rally_requests WHERE account_id = $1 AND created_at > now() - interval '1 day'`, [accountId])).rows[0].n >= rallyCfg.maxRequestsPerDay;
    if (!had && !full) await q.query(`INSERT INTO operational.rally_requests (post_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [postId, accountId]);
    await q.query('COMMIT');
    return full ? null : had;
  } catch (e) { await q.query('ROLLBACK').catch(() => {}); throw e; } finally { q.release(); }
}

type Asked = { ok: true; asked: number; mine: boolean } | { ok: false; reason: string };
/** F6: the count in the answer is his own ask only; how many asked is the moderator's to know until the rally is open. */
export async function requestRally(accountId: string, postId: string, on: boolean): Promise<Asked> {
  if (!(await visible(accountId, postId))) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const post = (await op.query(`SELECT account_id = $2 AS own, rally_opened_at, rally_declined_at FROM operational.posts WHERE id = $1`, [postId, accountId])).rows[0];
  if (post.rally_opened_at) return { ok: false, reason: 'already_open' };
  if (on && post.rally_declined_at) return { ok: false, reason: 'declined' };
  if (on) {
    const had = await askOnce(accountId, postId);
    if (had === null) return { ok: false, reason: 'daily_cap' };
    if (!had) await auditEvent(accountId, 'rally.requested', { postId });
    if (post.own) await answerRally(accountId, postId, true); // asking for his own rally is his yes
    else await askHim(postId);
  } else {
    await op.query(`DELETE FROM operational.rally_requests WHERE post_id = $1 AND account_id = $2`, [postId, accountId]);
    if (post.own) await op.query(`UPDATE operational.posts SET rally_answer = NULL, rally_answered_at = NULL WHERE id = $1 AND rally_opened_at IS NULL AND rally_answer = 'yes'`, [postId]);
    if (post.own) await askHim(postId); // brothers may still be asking
  }
  return { ok: true, asked: on ? 1 : 0, mine: on };
}

/** MJ-16: the author's yes or not now, until a moderator has decided; he may change his mind before that. */
export async function answerRally(accountId: string, postId: string, yes: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'decided' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.posts SET rally_answer = $3, rally_answered_at = now() WHERE id = $1 AND account_id = $2 AND parent_id IS NULL AND NOT hidden AND deleted_at IS NULL
        AND rally_opened_at IS NULL AND rally_declined_at IS NULL AND (rally_asked_at IS NOT NULL OR EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = posts.id))`, [postId, accountId, yes ? 'yes' : 'no']);
  if (r.rowCount && !yes) await op.query(`DELETE FROM operational.rally_requests WHERE post_id = $1 AND account_id = $2`, [postId, accountId]); // his own ask goes with his yes
  if (r.rowCount) { await auditEvent(accountId, 'rally.answered', { postId }); return { ok: true }; } // never which way
  const his = (await op.query(`SELECT 1 FROM operational.posts WHERE id = $1 AND account_id = $2 AND NOT hidden AND deleted_at IS NULL AND (rally_opened_at IS NOT NULL OR rally_declined_at IS NOT NULL)`, [postId, accountId])).rowCount;
  return { ok: false, reason: his ? 'decided' : 'not_found' };
}

/** For the moderator: posts men asked a rally on, undecided. The post body is shown — the moderator decides on it. */
export async function openRallyRequests() {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.body, r.name AS room, a.handle, p.account_id::text AS author, p.created_at AS "createdAt", count(q.account_id)::int AS asked,
            COALESCE(bool_or(q.account_id = p.account_id), false) AS "byAuthor", COALESCE(p.rally_answer = 'yes', false) AS "saidYes",
            (SELECT count(*)::int FROM operational.post_edits e WHERE e.post_id = p.id) AS edits
       FROM operational.posts p LEFT JOIN operational.rally_requests q ON q.post_id = p.id
       JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id
      WHERE (q.post_id IS NOT NULL OR p.rally_answer = 'yes') -- his yes stands even when the brother took his ask back
        AND p.rally_opened_at IS NULL AND p.rally_declined_at IS NULL AND p.rally_answer IS DISTINCT FROM 'no' AND NOT p.hidden AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL
      GROUP BY p.id, r.name, a.handle ORDER BY (p.rally_answer IS NOT DISTINCT FROM 'yes') DESC, COALESCE(min(q.created_at), p.rally_answered_at) LIMIT 50`);
  return rows; // `author` is for the access log (L350) only; the moderator page strips it
}

/** Lock the post first, then run the change as a second statement: its count of edits then includes one that was still saving (F6 review). */
async function onTheWordsHeRead(postId: string, sql: string, params: unknown[]): Promise<{ account_id: string } | null> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT 1 FROM operational.posts WHERE id = $1 FOR UPDATE', [postId]);
    const r = await client.query(sql, params);
    await client.query('COMMIT');
    return r.rows[0] ?? null;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}

export async function decideRally(mod: { accountId: string; role: string }, postId: string, decision: 'opened' | 'declined', editsSeen = 0): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!['moderator', 'admin'].includes(mod.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const col = decision === 'opened' ? 'rally_opened_at' : 'rally_declined_at';
  const done = await onTheWordsHeRead(postId,
    `UPDATE operational.posts SET ${col} = now(), rally_decided_by = $2 WHERE id = $1 AND NOT hidden AND deleted_at IS NULL AND rally_opened_at IS NULL AND rally_declined_at IS NULL${decision === 'opened' ? ` AND rally_answer = 'yes'` : ''}
        AND (SELECT count(*) FROM operational.post_edits e WHERE e.post_id = posts.id) = $3 RETURNING account_id`, [postId, mod.accountId, editsSeen]); // F1: only for the words he read
  if (!done) return { ok: false, reason: 'decided' };
  await auditEvent(mod.accountId, `rally.${decision}`, { postId });
  if (decision === 'opened') void notify(done.account_id, 'Rooms', lines.rallyOpened(), postId, 'your_rally');
  return { ok: true };
}

/** A12 — the rally for one opened post: the words with badges and review state. Nothing clinical. */
export async function rallyView(accountId: string, postId: string) {
  if (!(await visible(accountId, postId))) return null;
  const op = getPool('operational');
  const post = (await op.query(
    `SELECT p.id, p.body, p.created_at AS "createdAt", a.handle, r.name AS room, p.room_id AS "roomId", p.rally_opened_at AS "openedAt",
            (SELECT count(*)::int FROM operational.rally_requests q WHERE q.post_id = p.id) AS asked,
            EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id = p.account_id) AS "byAuthor",
            CASE WHEN ${countsSeen('$2')} THEN (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'solidarity') END AS "solidarityN",
            ARRAY(SELECT a2.handle FROM operational.reactions x JOIN operational.accounts a2 ON a2.id = x.account_id WHERE x.post_id = p.id AND x.kind = 'solidarity' AND ${countsSeen('$2')} AND ${notBlocked('$2', 'x.account_id')} AND ${notMuted('$2', 'x.account_id')} ORDER BY x.created_at DESC LIMIT 8) AS "solidarityBy",
            EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $2 AND x.kind = 'solidarity') AS stood, (p.account_id = $2) AS mine, (SELECT handle FROM operational.accounts WHERE id = $2) AS viewer
       FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id WHERE p.id = $1`, [postId, accountId])).rows[0];
  if (!post || !post.openedAt) return null;
  const t = timing();
  const { rows } = await op.query(
    `SELECT c.id, c.body, c.created_at AS "createdAt", a.handle, a.role, a.expert_status AS "expertStatus", c.reviewed_at AS "reviewedAt", (c.account_id = $2) AS mine
       FROM operational.posts c JOIN operational.accounts a ON a.id = c.account_id
      WHERE c.parent_id = $1 AND NOT c.hidden AND c.deleted_at IS NULL AND a.deletion_requested_at IS NULL AND ${notBlocked('$2', 'c.account_id')} AND ${notMuted('$2', 'c.account_id')} ORDER BY c.created_at DESC, c.id DESC LIMIT 200`, [postId, accountId]);
  rows.reverse(); // L811: the newest 200, oldest of them first; the oldest 200 hid every new comment in a busy rally (as F10)
  const words = rows.map((c) => {
    const staff = STAFF.has(c.role) && (c.role !== 'expert' || c.expertStatus === 'verified');
    const badge = staff ? (rallyCfg.staffBadges as Record<string, string>)[c.role === 'admin' ? 'moderator' : c.role] ?? '' : '';
    const pending = t === 'live' ? false : t === 'pre' ? !c.reviewedAt : (!staff && !c.reviewedAt);
    return { id: c.id, handle: c.handle, body: c.body, createdAt: c.createdAt, badge, pending, mine: c.mine };
  });
  return { post: { id: post.id, handle: post.handle, room: post.room, roomId: post.roomId, body: post.body, createdAt: post.createdAt, asked: post.asked, byAuthor: post.byAuthor, solidarityN: post.solidarityN, solidarityBy: post.solidarityBy, others: post.solidarityBy.filter((h: string) => h !== post.viewer), stood: post.stood, mine: post.mine }, timing: t, words };
}

/** F261 (PR-40) — for a verified professional: open rallies he may see that no professional has written on yet, longest open first. No words and no
 *  name: he opens the rally like every man does. His word there shows at once, with his badge. */
export async function ralliesWaiting(expertId: string): Promise<{ id: string; room: string; openedAt: Date; words: number }[]> {
  return (await getPool('operational').query(
    `SELECT p.id, r.name AS room, p.rally_opened_at AS "openedAt", (SELECT count(*)::int FROM operational.posts c WHERE c.parent_id = p.id AND NOT c.hidden AND c.deleted_at IS NULL) AS words
       FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id LEFT JOIN operational.room_members m ON m.room_id = p.room_id AND m.account_id = $1
      WHERE p.rally_opened_at IS NOT NULL AND p.parent_id IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.replies_closed AND NOT p.is_demo AND a.deletion_requested_at IS NULL AND p.account_id <> $1
        AND NOT r.wall AND r.tier <> 'crew' AND (NOT r.sensitive OR m.account_id IS NOT NULL) AND ${trustedSees('$1')} AND ${notBlocked('$1', 'p.account_id')} AND ${notMuted('$1', 'p.account_id')}
        AND NOT EXISTS (SELECT 1 FROM operational.posts c JOIN operational.accounts e ON e.id = c.account_id WHERE c.parent_id = p.id AND NOT c.hidden AND c.deleted_at IS NULL AND e.role = 'expert' AND e.expert_status = 'verified')
      ORDER BY p.rally_opened_at LIMIT 50`, [expertId])).rows;
}

/** For the moderator: peers' words on open rallies not yet seen. */
export async function wordsInReview() {
  const { rows } = await getPool('operational').query(
    `SELECT c.id, c.body, c.created_at AS "createdAt", a.handle, c.account_id::text AS author, p.account_id::text AS "postAuthor", p.id AS "postId", left(p.body, 80) AS "postExcerpt",
            (SELECT count(*)::int FROM operational.post_edits e WHERE e.post_id = c.id) AS edits
       FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id JOIN operational.accounts a ON a.id = c.account_id
      WHERE p.rally_opened_at IS NOT NULL AND c.reviewed_at IS NULL AND NOT c.hidden AND c.deleted_at IS NULL
        AND NOT (a.role IN ('moderator', 'admin') OR (a.role = 'expert' AND a.expert_status = 'verified'))
      ORDER BY c.created_at LIMIT 100`);
  return rows;
}

/** "Show" — the only thing a moderator can do to a word here. Hiding is a report's job (the enforcement queue). */
export async function reviewWord(mod: { accountId: string; role: string }, wordId: string, editsSeen = 0): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!['moderator', 'admin'].includes(mod.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(wordId)) return { ok: false, reason: 'not_found' };
  const done = await onTheWordsHeRead(wordId, `UPDATE operational.posts SET reviewed_at = now(), reviewed_by = $2 WHERE id = $1 AND parent_id IS NOT NULL AND reviewed_at IS NULL
        AND (SELECT count(*) FROM operational.post_edits e WHERE e.post_id = posts.id) = $3 RETURNING account_id`, [wordId, mod.accountId, editsSeen]);
  if (!done) return { ok: false, reason: 'not_found' };
  await auditEvent(mod.accountId, 'rally.word_reviewed', { postId: wordId });
  return { ok: true };
}
