import { getPool } from './db';
import { withReviewQueue } from './heavy-words';
import { MODERATORS, TIMES, type Decision, type TargetKind } from './reports';
import type { Notice } from './notices';
import { rulesAndPins } from './fireside-community';

/**
 * F169 (MD-08, MD-15) — one open report with only the thread it is in: the post it answers, and the replies around it. OPERATIONAL store.
 * Never anything else he wrote, never a private message, never who reported it, and nothing from the distress side (scripts/audit/two-queues.mjs).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const THREAD_MOST = 30;
export interface ThreadLine { handle: string; body: string; at: string; reported: boolean }
export interface ReportDetail {
  id: string; kind: TargetKind; filedAt: string; reason: string | null; isDemo: boolean; others: number; times: number;
  /** null: the post is gone, or the report is not about a post */
  post: { handle: string; body: string; at: string; editedAt: string | null; hidden: boolean; before: { body: string; at: string }[] } | null;
  gone: boolean;
  /** the post it answers. 'trusted': he shared that one only with men he trusts, so it is not shown here */
  answers: ThreadLine | 'trusted' | null;
  replies: ThreadLine[]; more: boolean;
  room: { name: string; rules: string[] } | null;
  /** F194 (MD-10): what the man was told before, newest first. Null: no such account */
  told: { kind: Notice['kind']; room: string | null; at: string; reason: string; undone: boolean }[] | null;
  /** the one reading it is the one it is about: he does not decide it */
  mine: boolean;
  /** L978: the review queue has this post, so nothing here may land on him: it can be covered. Null: that can't be seen right now, and then too nothing is offered */
  care: boolean | null;
  /** F200: a ban can be asked for: 'yes', or why not. Null: no such man, or a demo */
  canBan: 'yes' | 'asked' | 'banned' | 'staff' | null;
  /** he can be warned while it stays up: a post or shoutout that is still there. `room`: where he could be paused */
  canWarn: { what: 'post' | 'reply' | 'shoutout'; room: string | null } | null;
  /** F218 (PR-54): it is about a professional, so his side can be asked for; and what he said */
  pro: boolean;
  earlier: { decision: Decision; at: string; by: string | null; note: string }[];
}

/** F200: the man an open report is about, found again when a ban is asked for: never an id from the form */
export async function manOfReport(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  return (await getPool('operational').query(
    `SELECT COALESCE(p.account_id, s.from_id, h.id) AS man FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = lower(r.target_ref) AND p.deleted_at IS NULL
       LEFT JOIN operational.shoutouts s ON r.target_kind = 'shoutout' AND s.id::text = lower(r.target_ref) AND s.deleted_at IS NULL
       LEFT JOIN operational.accounts h ON r.target_kind IN ('member', 'dm') AND lower(h.handle) = lower(r.target_ref) AND h.created_at <= r.created_at
      WHERE r.id = $1 AND r.status = 'open' AND NOT r.is_demo_target`, [id])).rows[0]?.man ?? null;
}

/** `subjects` and `reporter` are for the men's own access logs; they never reach the page */
export async function reportDetail(me: { accountId: string; role: string }, id: string): Promise<{ report: ReportDetail; subjects: string[]; reporter: string | null } | null> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  if (!UUID.test(id)) return null;
  const op = getPool('operational');
  const r = (await op.query(`SELECT id, target_kind, target_ref, created_at, reason, is_demo_target, reporter_account_id::text AS reporter, ${TIMES} AS times FROM operational.reports r WHERE id = $1 AND status = 'open'`, [id])).rows[0];
  if (!r) return null;
  const same = [r.target_kind, r.target_ref];
  const [earlier, others, post] = await Promise.all([
    op.query(`SELECT r.status, r.decided_at, r.decision_note, a.handle FROM operational.reports r LEFT JOIN operational.accounts a ON a.id = r.decided_by
               WHERE r.status IN ('kept', 'removed') AND r.target_kind = $1 AND lower(r.target_ref) = lower($2) ORDER BY r.decided_at DESC LIMIT 20`, same),
    op.query(`SELECT count(*)::int AS n FROM operational.reports WHERE status = 'open' AND target_kind = $1 AND lower(target_ref) = lower($2) AND id <> $3`, [...same, id]),
    r.target_kind !== 'post' ? null : op.query(`SELECT p.*, a.handle FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE p.id::text = $1 AND p.deleted_at IS NULL`, [r.target_ref])
  ]);
  const p = post?.rows[0];
  const shout = r.target_kind === 'shoutout' ? (await op.query('SELECT from_id AS id, removed FROM operational.shoutouts WHERE id::text = $1 AND deleted_at IS NULL', [r.target_ref])).rows[0] : null;
  const man = (p?.account_id ?? shout?.id ?? (r.target_kind === 'member' || r.target_kind === 'dm' ? (await op.query('SELECT id FROM operational.accounts WHERE lower(handle) = lower($1) AND created_at <= $2', [r.target_ref, r.created_at])).rows[0]?.id : null) ?? null) as string | null;
  const subjects: string[] = man ? [man] : [];
  const told = man && (await op.query(`SELECT n.kind, n.created_at, n.reason, n.undone_at, o.name AS room FROM operational.staff_notices n LEFT JOIN operational.rooms o ON o.id = n.room_id WHERE n.account_id = $1 ORDER BY n.created_at DESC LIMIT 20`, [man])).rows
    .map((n) => ({ kind: n.kind, room: n.room, at: n.created_at.toISOString(), reason: n.reason, undone: !!n.undone_at }));
  const b = man && man !== me.accountId && !r.is_demo_target ? (await op.query(`SELECT a.role, (SELECT b.outcome IS NULL FROM operational.bans b WHERE b.account_id = a.id AND (b.outcome IS NULL OR (b.outcome = 'agreed' AND b.lifted_at IS NULL AND (b.until_at IS NULL OR b.until_at > now()))) LIMIT 1) AS waits FROM operational.accounts a WHERE a.id = $1 AND a.deletion_requested_at IS NULL`, [man])).rows[0] : null;
  const care = p ? await withReviewQueue([p.id]).then((has) => has.size > 0 || p.presort_due, () => null) : false;
  const base = {
    care,
    pro: b?.role === 'expert',
    canBan: (!b || care !== false ? null : b.role !== 'member' ? 'staff' : b.waits === null ? 'yes' : b.waits ? 'asked' : 'banned') as ReportDetail['canBan'], id: r.id, kind: r.target_kind, filedAt: r.created_at.toISOString(), reason: r.reason, isDemo: r.is_demo_target, others: others.rows[0].n, times: r.times, told: told || null, mine: man === me.accountId,
    canWarn: shout && !shout.removed ? { what: 'shoutout' as const, room: null } : null as ReportDetail['canWarn'],
    earlier: earlier.rows.map((e) => ({ decision: e.status, at: e.decided_at.toISOString(), by: e.handle, note: e.decision_note })) };
  if (!p) return { report: { ...base, post: null, gone: r.target_kind === 'post', answers: null, replies: [], more: false, room: null }, subjects, reporter: r.reporter };

  const top = p.parent_id ?? p.id;
  const SEEN = `p.deleted_at IS NULL AND NOT p.hidden AND a.deletion_requested_at IS NULL`;
  const [edits, parent, thread, room, rules] = await Promise.all([
    op.query('SELECT old_body, edited_at FROM operational.post_edits WHERE post_id = $1 ORDER BY edited_at', [p.id]),
    p.parent_id ? op.query(`SELECT p.account_id, p.body, p.created_at, p.visibility, a.handle FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE p.id = $1 AND ${SEEN}`, [p.parent_id]) : null,
    // the replies nearest to it: a long thread is cut around the reported one, never before it
    op.query(`SELECT * FROM (SELECT p.id, p.account_id, p.body, p.created_at, a.handle FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id
               WHERE p.parent_id = $1 AND (p.id = $2 OR (${SEEN})) ORDER BY (p.id = $2) DESC, abs(extract(epoch FROM p.created_at - $3::timestamptz)), p.id LIMIT ${THREAD_MOST + 1}) t`, [top, p.id, p.created_at]),
    op.query('SELECT name FROM operational.rooms WHERE id = $1', [p.room_id]),
    rulesAndPins(p.room_id)
  ]);
  const up = parent?.rows[0], hiddenUp = up?.visibility === 'trusted';
  const near = thread.rows.slice(0, THREAD_MOST).sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : 1));
  if (up && !hiddenUp) subjects.push(up.account_id);
  subjects.push(...near.map((t) => t.account_id as string));
  const line = (t: { handle: string; body: string; created_at: Date }, reported = false): ThreadLine => ({ handle: t.handle, body: t.body, at: t.created_at.toISOString(), reported });
  return {
    report: { ...base, gone: false, canWarn: p.hidden || p.is_demo || care !== false ? null : { what: p.parent_id ? 'reply' : 'post', room: room.rows[0]?.name ?? null },
      post: { handle: p.handle, body: p.body, at: p.created_at.toISOString(), editedAt: p.edited_at?.toISOString() ?? null, hidden: p.hidden, before: edits.rows.map((e) => ({ body: e.old_body, at: e.edited_at.toISOString() })) },
      answers: up ? (hiddenUp ? 'trusted' : line(up)) : null,
      replies: near.map((t) => line(t, t.id === p.id)), more: thread.rows.length > THREAD_MOST,
      room: room.rows[0] ? { name: room.rows[0].name, rules: rules.rules ?? [] } : null },
    subjects: [...new Set(subjects)], reporter: r.reporter
  };
}
