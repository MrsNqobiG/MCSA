import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { lines, notify } from './notifications';
import { MODERATORS, type Decision } from './reports';

/**
 * N57 (F228) — would a second moderator decide the same? He reads the post as it was when it was decided, with the room's rules, and answers before he
 * is told what the first one did, or that it was him. The first one reads the answer alone. For learning: nothing about the man, the post or the report
 * changes, nobody gets a score, and no page counts one moderator's answers (Δ020, Δ028). OPERATIONAL store, migration 0145.
 */
export const A_WEEK = 3, DAYS_BACK = 30, REASON = 300, TEAM_LEAST = 10; // stand-ins: the sample size is the operator's
const op = () => getPool('operational');
type Staff = { accountId: string; role: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A real post that is still there, decided lately by another, about neither of them, and not looked at again yet. $1: the one who would read it. */
const FIT = `FROM operational.reports r JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref AND p.deleted_at IS NULL AND NOT p.is_demo JOIN operational.accounts a ON a.id = p.account_id AND a.deletion_requested_at IS NULL
  JOIN operational.rooms o ON o.id = p.room_id
  WHERE r.status IN ('kept', 'removed') AND r.decided_at > now() - make_interval(days => ${DAYS_BACK}) AND r.decided_by <> $1 AND p.account_id <> $1 AND r.reporter_account_id <> $1 AND p.visibility <> 'trusted'
    AND NOT EXISTS (SELECT 1 FROM operational.look_agains l WHERE l.report_id = r.id)`;
/** the words as they stood when it was decided, not as he changed them after */
const THEN = `COALESCE((SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id AND e.edited_at > r.decided_at ORDER BY e.edited_at, e.id LIMIT 1), p.body)`;
const doneThisWeek = async (me: string) => (await op().query(`SELECT count(*)::int AS n FROM operational.look_agains WHERE account_id = $1 AND said_at > now() - interval '7 days'`, [me])).rows[0].n as number;

export interface Again { id: string; body: string; reply: boolean; said: string | null; room: string; rules: string[] }
/** the newest one nobody read again yet, so the first one still remembers it; `enough` once he did his few for the week */
export async function nextAgain(me: Staff): Promise<{ enough: boolean; one: Again | null; men: string[] }> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  if ((await doneThisWeek(me.accountId)) >= A_WEEK) return { enough: true, one: null, men: [] };
  const r = (await op().query(`SELECT r.id, ${THEN} AS body, p.parent_id IS NOT NULL AS reply, r.reason, o.id AS room_id, o.name, p.account_id, r.reporter_account_id ${FIT} ORDER BY r.decided_at DESC, r.id LIMIT 1`, [me.accountId])).rows[0];
  if (!r) return { enough: false, one: null, men: [] };
  const { rulesAndPins } = await import('./fireside-community');
  return { enough: false, one: { id: r.id, body: r.body, reply: r.reply, said: r.reason, room: r.name, rules: (await rulesAndPins(r.room_id)).rules ?? [] }, men: [r.account_id, r.reporter_account_id] };
}
export async function sayAgain(me: Staff, id: string, would: Decision, reason: string): Promise<{ ok: true; same: boolean; was: Decision; note: string } | { ok: false; reason: 'forbidden' | 'bad_request' | 'gone' }> {
  if (!MODERATORS.has(me.role)) return { ok: false, reason: 'forbidden' };
  const why = reason.trim(); if (!UUID.test(id) || !why || why.length > REASON) return { ok: false, reason: 'bad_request' };
  if ((await doneThisWeek(me.accountId)) >= A_WEEK) return { ok: false, reason: 'gone' };
  const r = (await op().query(`WITH fit AS (SELECT r.id, r.status, r.decided_by, r.decision_note ${FIT} AND r.id = $2), said AS (INSERT INTO operational.look_agains (report_id, account_id, would, was, reason_enc) SELECT id, $1, $3, status, $4 FROM fit ON CONFLICT DO NOTHING RETURNING same)
    SELECT said.same, fit.status, fit.decided_by, fit.decision_note FROM said, fit`, [me.accountId, id, would, encryptField(why)])).rows[0];
  if (!r) return { ok: false, reason: 'gone' };
  await auditEvent(me.accountId, 'decision.looked_again', { reportId: id }); // not what he said, nor whose it was
  void notify(r.decided_by, 'System', lines.lookedAgain(), id, 'looked_again');
  return { ok: true, same: r.same, was: r.status, note: r.decision_note };
}
/** What was said about his own decisions, newest first. Not who said it. The man's words are not shown again: the note is his own. */
export async function aboutMine(me: string): Promise<{ decidedAt: string; was: Decision; note: string; would: Decision; same: boolean; reason: string }[]> {
  return (await op().query(`SELECT r.decided_at, r.decision_note, l.was, l.would, l.same, l.reason_enc FROM operational.look_agains l JOIN operational.reports r ON r.id = l.report_id WHERE r.decided_by = $1 ORDER BY l.said_at DESC LIMIT 30`, [me])).rows
    .map((r) => ({ decidedAt: r.decided_at.toISOString(), was: r.was, note: r.decision_note, would: r.would, same: r.same, reason: decryptField(r.reason_enc) }));
}
/** the whole team together, and only once there are enough that it points at nobody */
export async function teamAgain(): Promise<{ same: number; of: number } | null> {
  const r = (await op().query('SELECT count(*)::int AS of, (count(*) FILTER (WHERE same))::int AS same, count(DISTINCT r.decided_by)::int AS men FROM operational.look_agains l JOIN operational.reports r ON r.id = l.report_id')).rows[0];
  return r.of >= TEAM_LEAST && r.men >= 3 ? { same: r.same, of: r.of } : null;
}
export async function againExport(me: string) {
  const mine = (await op().query('SELECT would, was, reason_enc, said_at FROM operational.look_agains WHERE account_id = $1 ORDER BY said_at', [me])).rows;
  return { youSaid: mine.map((r) => ({ would: r.would, was: r.was, reason: decryptField(r.reason_enc), at: r.said_at })), aboutYourDecisions: await aboutMine(me) };
}
