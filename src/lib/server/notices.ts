import type { PoolClient } from 'pg';
import cfg from '../../../config/moderation.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { restoreAfterSecondLook, MODERATORS } from './reports';

/**
 * F5 — what a moderator's decision means for the man it is about: a notice with the reason (MS-18, MS-19), a pause from posting
 * in ONE room (MJ-06), and "Ask for a second look", answered by a moderator who did not make the call (MS-20, MS-21, N56).
 * OPERATIONAL store only, like reports.ts. He is never shown who decided. A pause never touches Help.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NOTE_MAX = 300, LOOK_NOTE_MAX = 400;

export type Ruling = { rule: string; toHim?: string; timeoutHours?: number };
/** the words he reads, or null when the moderator's choice does not hold up */
export function readRuling(r: Ruling): { reason: string; note: string | null; hours: number | null } | null {
  const rule = cfg.rules.find((x) => x.id === r.rule), note = r.toHim?.trim() || null, hours = r.timeoutHours || null;
  if (!rule || (note?.length ?? 0) > NOTE_MAX || (rule.id === 'other' && !note) || (hours && !cfg.timeoutHours.includes(hours))) return null;
  return { reason: rule.words, note, hours };
}

/** Written in the same transaction as the decision, so he can't lose a post without being told why. */
export async function writeNotices(client: PoolClient, d: {
  moderatorId: string; reportId: string; accountId: string; targetKind: 'post' | 'shoutout'; targetRef: string; roomId: string | null;
  removed: boolean; warned?: boolean; ruling: NonNullable<ReturnType<typeof readRuling>>;
}): Promise<boolean> {
  const { reason, note, hours } = d.ruling;
  const put = (kind: Notice['kind'], h: number | null) => client.query(
    `INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, room_id, reason, note, until_at, decided_by, derived_from)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(hours => $8), $9, $10)`,
    [d.accountId, kind, d.targetKind, d.targetRef, d.roomId, reason, note, h, d.moderatorId, d.reportId]);
  if (d.warned) { await put('warning', null); return true; } // MD-10: his post stays up
  if (d.removed) await put('removal', null);
  if (hours && d.roomId) await put('timeout', hours);
  return d.removed || !!(hours && d.roomId);
}

/** He can't post in this room for now. A second look that changed it, or the time running out, ends it. */
export async function pausedIn(accountId: string, roomId: string): Promise<boolean> {
  return !!(await getPool('operational').query(
    `SELECT 1 FROM operational.staff_notices WHERE account_id = $1 AND room_id = $2 AND kind = 'timeout' AND until_at > now() AND undone_at IS NULL LIMIT 1`, [accountId, roomId])).rowCount;
}

export interface Notice {
  id: string; kind: 'removal' | 'timeout' | 'warning'; at: string; unread: boolean;
  what: 'post' | 'reply' | 'shoutout'; roomId: string | null; room: string | null;
  /** his own words, while they still exist */
  words: string | null;
  reason: string; note: string | null; until: string | null;
  state: 'active' | 'ended' | 'undone';
  secondLook: { at: string; state: 'waiting' | 'kept' | 'changed'; reason: string | null } | null;
}
/** MD-10: what was decided about one man before, for a moderator reading a report about him. Never his words, never who decided. */
export type Before = { id: string; kind: Notice['kind']; what: string; room: string | null; reason: string; at: string; state: Notice['state']; secondLook: 'waiting' | 'kept' | 'changed' | null };
export async function decidedBefore(accountId: string): Promise<Before[]> {
  return (await myNotices(accountId)).map((n) => ({ id: n.id, kind: n.kind, what: n.what, room: n.room, reason: n.reason, at: n.at, state: n.state, secondLook: n.secondLook?.state ?? null }));
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export async function myNotices(accountId: string, id: string | null = null): Promise<Notice[]> {
  if (id !== null && !UUID.test(id)) return [];
  const { rows } = await getPool('operational').query(
    `SELECT n.*, r.name AS room, p.parent_id, COALESCE(p.body, s.line) AS words, l.created_at AS asked_at, l.outcome, l.outcome_reason, (n.until_at <= now()) AS over
       FROM operational.staff_notices n LEFT JOIN operational.rooms r ON r.id = n.room_id
       LEFT JOIN operational.posts p ON n.target_kind = 'post' AND p.id = n.target_ref AND p.deleted_at IS NULL
       LEFT JOIN operational.shoutouts s ON n.target_kind = 'shoutout' AND s.id = n.target_ref AND s.deleted_at IS NULL
       LEFT JOIN operational.second_looks l ON l.notice_id = n.id
      WHERE n.account_id = $1 AND ($2::uuid IS NULL OR n.id = $2) ORDER BY n.created_at DESC, n.kind LIMIT 100`, [accountId, id]);
  return rows.map((n) => ({
    id: n.id, kind: n.kind, at: n.created_at.toISOString(), unread: !n.read_at, what: n.target_kind === 'shoutout' ? 'shoutout' : n.parent_id ? 'reply' : 'post',
    roomId: n.room_id, room: n.room, words: n.words, reason: n.reason, note: n.note, until: iso(n.until_at),
    state: n.undone_at ? 'undone' : n.over ? 'ended' : 'active',
    secondLook: n.asked_at ? { at: n.asked_at.toISOString(), state: n.outcome ?? 'waiting', reason: n.outcome_reason } : null
  }));
}

export async function openNotice(accountId: string, id: string): Promise<Notice | null> {
  const [n] = await myNotices(accountId, id);
  if (n?.unread) await getPool('operational').query(`UPDATE operational.staff_notices SET read_at = now() WHERE id = $1 AND account_id = $2`, [id, accountId]);
  return n ?? null;
}

/** MS-20: once per decision; asking again changes nothing and says so. */
export async function askSecondLook(accountId: string, noticeId: string, input: { answers: string[]; note?: string }): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'already_asked' | 'over' | 'bad_request' }> {
  const [n] = await myNotices(accountId, noticeId);
  if (!n) return { ok: false, reason: 'not_found' };
  const note = input.note?.trim() || null;
  if (input.answers.some((a) => !cfg.secondLookAnswers.includes(a)) || (note?.length ?? 0) > LOOK_NOTE_MAX) return { ok: false, reason: 'bad_request' };
  if (n.secondLook) return { ok: false, reason: 'already_asked' };
  if (n.state !== 'active') return { ok: false, reason: 'over' };
  const r = await getPool('operational').query(
    `INSERT INTO operational.second_looks (notice_id, account_id, answers, note) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [noticeId, accountId, [...new Set(input.answers)], note]);
  if (!r.rowCount) return { ok: false, reason: 'already_asked' };
  await auditEvent(accountId, 'second_look.asked', { noticeId }); // never his words
  return { ok: true };
}

/** Someone who ruled "remove" on the same post (another report counts too), and the man himself, never answer it. $1 = the moderator. */
const NOT_HIS = `(n.account_id = $1 OR n.decided_by IS NOT DISTINCT FROM $1 OR EXISTS (SELECT 1 FROM operational.reports x WHERE x.target_kind = n.target_kind AND x.target_ref = n.target_ref::text AND x.status = 'removed' AND x.decided_by = $1))`;
/** every staff note that removed it, oldest first: two moderators can remove one post on two reports */
const RULINGS = `ARRAY(SELECT x.decision_note FROM operational.reports x WHERE x.target_kind = n.target_kind AND x.target_ref = n.target_ref::text AND (x.status = 'removed' OR (n.kind = 'warning' AND x.id::text = n.derived_from)) ORDER BY x.decided_at)`;

export interface OpenLook { id: string; author: string; handle: string; kind: Notice['kind']; what: 'post' | 'shoutout'; room: string | null; until: string | null; words: string | null; before: string[]; reason: string; note: string | null; staffNotes: string[]; answers: string[]; hisNote: string | null; askedAt: string }

/** N56: the ones this moderator may answer (never his own call, never about himself), and how many wait for somebody else. */
export async function openSecondLooks(mod: { accountId: string; role: string }): Promise<{ items: OpenLook[]; waitingForAnother: number }> {
  if (!MODERATORS.has(mod.role)) return { items: [], waitingForAnother: 0 };
  const { rows } = await getPool('operational').query(
    `SELECT n.id, n.account_id AS author, a.handle, n.kind, n.target_kind AS what, r.name AS room, n.until_at, COALESCE(p.body, s.line) AS words, n.reason, n.note,
            ARRAY(SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id ORDER BY e.edited_at) AS before,
            ${RULINGS} AS staff_notes, l.answers, l.note AS his_note, l.created_at
       FROM operational.second_looks l JOIN operational.staff_notices n ON n.id = l.notice_id JOIN operational.accounts a ON a.id = n.account_id
       LEFT JOIN operational.rooms r ON r.id = n.room_id
       LEFT JOIN operational.posts p ON n.target_kind = 'post' AND p.id = n.target_ref AND p.deleted_at IS NULL
       LEFT JOIN operational.shoutouts s ON n.target_kind = 'shoutout' AND s.id = n.target_ref AND s.deleted_at IS NULL
      WHERE l.outcome IS NULL AND a.deletion_requested_at IS NULL AND NOT ${NOT_HIS} ORDER BY l.created_at LIMIT 100`, [mod.accountId]);
  const other = await getPool('operational').query(
    `SELECT count(*)::int AS n FROM operational.second_looks l JOIN operational.staff_notices n ON n.id = l.notice_id JOIN operational.accounts a ON a.id = n.account_id
      WHERE l.outcome IS NULL AND a.deletion_requested_at IS NULL AND ${NOT_HIS}`, [mod.accountId]);
  return {
    items: rows.map((r) => ({ id: r.id, author: r.author, handle: r.handle, kind: r.kind, what: r.what, room: r.room, until: iso(r.until_at), words: r.words, before: r.before, reason: r.reason, note: r.note, staffNotes: r.staff_notes, answers: r.answers, hisNote: r.his_note, askedAt: r.created_at.toISOString() })),
    waitingForAnother: other.rows[0].n
  };
}

export async function decideSecondLook(mod: { accountId: string; role: string }, noticeId: string, outcome: 'kept' | 'changed', reason: string, rulingsSeen: number): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'bad_request' | 'own_decision' | 'new_ruling' }> {
  if (!MODERATORS.has(mod.role)) return { ok: false, reason: 'forbidden' };
  const words = reason.trim();
  if (!UUID.test(noticeId) || !words || words.length > NOTE_MAX || !['kept', 'changed'].includes(outcome)) return { ok: false, reason: 'bad_request' };
  const client = await getPool('operational').connect();
  let man = '';
  try {
    await client.query('BEGIN');
    const n = (await client.query(
      `SELECT n.id, n.account_id, n.kind, n.target_kind, n.target_ref FROM operational.second_looks l JOIN operational.staff_notices n ON n.id = l.notice_id
        WHERE l.notice_id = $1 AND l.outcome IS NULL FOR UPDATE`, [noticeId])).rows[0];
    // hold the post itself, as decideReport does, so a removal on another report is either already counted below or waits for this one
    if (n) await client.query(n.target_kind === 'post' ? 'SELECT 1 FROM operational.posts WHERE id = $1 FOR UPDATE' : 'SELECT 1 FROM operational.shoutouts WHERE id = $1 FOR UPDATE', [n.target_ref]);
    const now = n && (await client.query(`SELECT ${NOT_HIS} AS not_his, ${RULINGS} AS rulings FROM operational.staff_notices n WHERE n.id = $2`, [mod.accountId, noticeId])).rows[0];
    if (!n || now.not_his || now.rulings.length !== rulingsSeen) {
      await client.query('ROLLBACK');
      return { ok: false, reason: !n ? 'not_found' : now.not_his ? 'own_decision' : 'new_ruling' };
    }
    man = n.account_id;
    await client.query(`UPDATE operational.second_looks SET outcome = $2, outcome_reason = $3, decided_by = $4, decided_at = now() WHERE notice_id = $1`, [noticeId, outcome, words, mod.accountId]);
    await client.query(`UPDATE operational.staff_notices SET read_at = NULL, undone_at = CASE WHEN $2 THEN now() END WHERE id = $1`, [noticeId, outcome === 'changed']);
    if (outcome === 'changed' && n.kind === 'removal') await restoreAfterSecondLook(client, n.target_kind, n.target_ref);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
  await auditEvent(mod.accountId, 'second_look.decided', { noticeId, outcome }); // never the reason
  void notify(man, 'System', lines.secondLook(), noticeId, 'second_look');
  return { ok: true };
}
