import { getPool } from './db';
import { withReviewQueue } from './heavy-words';
import { decideReport, fileReport, MODERATORS } from './reports';
import { reviewWord } from './rally';
import { LONGEST_HOURS } from './shifts';

/**
 * L975 (MD-13) — men's words on an open rally that everybody could read while no moderator was on shift, and that nobody has checked since.
 * OPERATIONAL store, enforcement. To remove one is a moderator's own report, decided by him at once with a rule: the man is told, may ask for a
 * second look, and it stands in the list of decisions like any other. Words the review queue has are left out, and refused if pressed anyway.
 */
type Staff = { accountId: string; role: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST = 50;
const EDITS = `(SELECT count(*)::int FROM operational.post_edits e WHERE e.post_id = c.id)`;
/** when he last wrote it: changed words are unchecked again */
const WROTE = 'COALESCE(c.edited_at, c.created_at)';
const FROM = `operational.posts c JOIN operational.posts p ON p.id = c.parent_id JOIN operational.accounts a ON a.id = c.account_id JOIN operational.rooms r ON r.id = p.room_id
  WHERE p.rally_opened_at IS NOT NULL AND NOT p.hidden AND p.deleted_at IS NULL AND c.reviewed_at IS NULL AND NOT c.presort_due AND NOT c.hidden AND c.deleted_at IS NULL AND a.deletion_requested_at IS NULL AND c.account_id <> $1
    AND NOT (a.role IN ('moderator', 'admin') OR (a.role = 'expert' AND a.expert_status = 'verified'))
    AND NOT EXISTS (SELECT 1 FROM operational.staff_shifts s WHERE s.started_at <= ${WROTE} AND ${WROTE} < LEAST(COALESCE(s.ended_at, 'infinity'), s.started_at + interval '${LONGEST_HOURS} hours'))`;

export interface Unchecked { id: string; author: string; handle: string; room: string; rally: string; about: string; words: string; at: string; openedAt: string; closed: boolean; seen: number }
export async function uncheckedWords(me: Staff): Promise<{ items: Unchecked[]; more: number; withReview: number }> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const { rows } = await getPool('operational').query(
    `SELECT c.id, c.account_id::text AS author, a.handle, r.name AS room, p.id AS rally, left(p.body, 120) AS about, c.body, ${WROTE} AS created_at, p.rally_opened_at, p.replies_closed, ${EDITS} AS seen FROM ${FROM} ORDER BY ${WROTE} LIMIT 500`, [me.accountId]);
  const left = await withReviewQueue(rows.map((r) => r.id)), mine = rows.filter((r) => !left.has(r.id));
  return { more: Math.max(0, mine.length - MOST), withReview: left.size, items: mine.slice(0, MOST).map((r) => ({ id: r.id, author: r.author, handle: r.handle, room: r.room, rally: r.rally, about: r.about, words: r.body, at: r.created_at.toISOString(), openedAt: r.rally_opened_at.toISOString(), closed: r.replies_closed, seen: r.seen })) };
}

export type No = 'forbidden' | 'gone' | 'own' | 'changed' | 'review' | 'sorting' | 'bad_request';
/** `seen`: how many times he had changed his words when the moderator read them */
export async function decideWord(me: Staff, id: string, decision: 'keep' | 'remove', seen: number, ruling: { rule: string; toHim?: string }): Promise<{ ok: true } | { ok: false; reason: No }> {
  if (!MODERATORS.has(me.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(id)) return { ok: false, reason: 'gone' };
  const w = (await getPool('operational').query(`SELECT c.account_id = $2 AS own, c.room_id, c.presort_due, ${EDITS} AS edits FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id
      WHERE c.id = $1 AND p.rally_opened_at IS NOT NULL AND c.reviewed_at IS NULL AND NOT c.hidden AND c.deleted_at IS NULL`, [id, me.accountId])).rows[0];
  if (!w) return { ok: false, reason: 'gone' };
  if (w.own) return { ok: false, reason: 'own' };
  if (w.presort_due) return { ok: false, reason: 'sorting' }; // it is not known yet if the review queue gets it
  if ((await withReviewQueue([id])).size) return { ok: false, reason: 'review' };
  if (w.edits !== seen) return { ok: false, reason: 'changed' };
  if (decision === 'keep') return (await reviewWord(me, id, seen)).ok ? { ok: true } : { ok: false, reason: 'gone' };
  if (!ruling.rule) return { ok: false, reason: 'bad_request' };
  const reason = 'Found while checking words nobody had checked yet.';
  if (!(await fileReport(me.accountId, { kind: 'post', ref: id, roomId: w.room_id, reason })).ok) return { ok: false, reason: 'gone' };
  const mine = (await getPool('operational').query(`SELECT id FROM operational.reports WHERE reporter_account_id = $1 AND target_kind = 'post' AND target_ref = $2 AND status = 'open' ORDER BY created_at DESC LIMIT 1`, [me.accountId, id])).rows[0];
  const r = mine ? await decideReport(me, mine.id, 'removed', reason, ruling) : { ok: false as const, reason: 'not_found' as const };
  if (!r.ok && r.reason === 'review_queue') return { ok: false, reason: 'review' }; // L978: flagged between the two questions
  if (!r.ok && r.reason === 'cannot_check') throw new Error('review queue away');
  return r.ok ? r : { ok: false, reason: r.reason === 'bad_request' || r.reason === 'own' || r.reason === 'forbidden' ? r.reason : 'gone' }; // his report stays in the queue for the others
}
