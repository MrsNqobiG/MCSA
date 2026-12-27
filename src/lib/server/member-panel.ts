import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptRate } from './decrypt-guard';
import { limited } from './ratelimit';
import { recordStaffRead } from './staff-read';
import type { Notice } from './notices';
import type { TargetKind } from './reports';

/**
 * MD-10 (L981) — one man, opened by his name: what the team told him before, and the open reports about him. OPERATIONAL store. Never his words, never
 * who reported, never why, and nothing that hints that a person looks after him. Nothing is done to him from here: every action starts from a report.
 */
const MOST = 50;
export interface MemberPanel {
  handle: string; self: boolean; staff: boolean; ban: 'asked' | 'banned' | null;
  told: { kind: Notice['kind']; room: string | null; at: string; reason: string; undone: boolean }[]; more: boolean;
  open: { id: string; kind: TargetKind; at: string }[];
}
export async function memberPanel(me: { accountId: string; role: string }, name: string, reason: string): Promise<MemberPanel | 'too_many' | null> {
  const op = getPool('operational'), why = reason.trim().slice(0, 200);
  if (!(await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role IN ('moderator', 'admin') AND deletion_requested_at IS NULL`, [me.accountId])).rowCount) throw new Error('forbidden'); // the role he has now, not the one his page opened with
  if (!why) throw new Error('a reason is needed');
  // every name he tries counts, also one nobody has: the same number as for other private things (config/monitor.v0.json), counted apart
  const rate = decryptRate(); if (await limited(`lookup:${me.accountId}`, rate.perWindow, rate.windowSeconds * 1000)) { await auditEvent(me.accountId, 'moderate.member_refused', { reason: why }); return 'too_many'; }
  const man = (await op.query('SELECT id, handle, role FROM operational.accounts WHERE lower(handle) = lower($1) AND deletion_requested_at IS NULL', [name.trim()])).rows[0];
  if (!man) { await auditEvent(me.accountId, 'moderate.member_none', { reason: why }); return null; } // that he tried, never the name he typed
  const base = { handle: man.handle as string, self: man.id === me.accountId, staff: man.role !== 'member' };
  if (base.self) return { ...base, ban: null, told: [], more: false, open: [] }; // about himself he reads what every man reads, on his own pages
  // written down first: no record, no page. The man finds the read in his own log
  await auditEvent(me.accountId, 'moderate.member_opened', { reason: why }); await recordStaffRead(me, [man.id], 'report_review');
  const [told, open, ban] = await Promise.all([
    op.query('SELECT n.kind, n.created_at, n.reason, n.undone_at, r.name AS room FROM operational.staff_notices n LEFT JOIN operational.rooms r ON r.id = n.room_id WHERE n.account_id = $1 ORDER BY n.created_at DESC, n.id LIMIT $2', [man.id, MOST + 1]),
    op.query(`SELECT r.id, r.target_kind, r.created_at FROM operational.reports r WHERE r.status = 'open' AND NOT r.is_demo_target AND (
        (r.target_kind = 'post' AND EXISTS (SELECT 1 FROM operational.posts p WHERE p.id::text = lower(r.target_ref) AND p.account_id = $1 AND p.deleted_at IS NULL))
        OR (r.target_kind = 'shoutout' AND EXISTS (SELECT 1 FROM operational.shoutouts s WHERE s.id::text = lower(r.target_ref) AND s.from_id = $1 AND s.deleted_at IS NULL))
        OR (r.target_kind IN ('member', 'dm') AND lower(r.target_ref) = lower($2) AND r.created_at >= (SELECT created_at FROM operational.accounts WHERE id = $1)))
      ORDER BY r.created_at LIMIT $3`, [man.id, man.handle, MOST]),
    op.query(`SELECT outcome IS NULL AS waits FROM operational.bans WHERE account_id = $1 AND (outcome IS NULL OR (outcome = 'agreed' AND lifted_at IS NULL AND (until_at IS NULL OR until_at > now()))) LIMIT 1`, [man.id])
  ]);
  return { ...base, ban: !ban.rowCount ? null : ban.rows[0].waits ? 'asked' : 'banned', more: told.rows.length > MOST,
    told: told.rows.slice(0, MOST).map((n) => ({ kind: n.kind, room: n.room, at: n.created_at.toISOString(), reason: n.reason, undone: !!n.undone_at })),
    open: open.rows.map((r) => ({ id: r.id, kind: r.target_kind, at: r.created_at.toISOString() })) };
}
