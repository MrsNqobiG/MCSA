import { createHash } from 'node:crypto';
import cfg from '../../../config/staff-notice.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * MD-01 (F180) — what MCSA writes down about a staff member, read once and again when the words change. A notice, never a yes: reading it
 * agrees to nothing, and nothing is closed to him until he does. OPERATIONAL store, his own only.
 */
export const NOTICE = { version: cfg.version, items: cfg.items, rights: cfg.rights };
/** the exact words he had in front of him */
export const WORDING = createHash('sha256').update(JSON.stringify([cfg.items, cfg.rights])).digest('hex');
const CHANGED = cfg.changed as Record<string, string>;

export interface NoticeRead { version: number; at: string; current: boolean; changed: string[] }
export async function noticeRead(me: string): Promise<NoticeRead | null> {
  const r = (await getPool('operational').query('SELECT version, wording, read_at FROM operational.staff_notice_read WHERE account_id = $1', [me])).rows[0];
  if (!r) return null;
  return { version: r.version, at: r.read_at.toISOString(), current: r.wording === WORDING, changed: Array.from({ length: Math.max(0, cfg.version - r.version) }, (_, i) => CHANGED[String(r.version + 1 + i)]).filter(Boolean) };
}
/** false: the words changed while his page was open, so nothing is written down */
export async function readNotice(me: string, wording: string): Promise<boolean> {
  if (wording !== WORDING) return false;
  const r = await getPool('operational').query(
    `INSERT INTO operational.staff_notice_read AS r (account_id, version, wording) VALUES ($1, $2, $3)
       ON CONFLICT (account_id) DO UPDATE SET version = EXCLUDED.version, wording = EXCLUDED.wording, read_at = now(), captured_at = now() WHERE r.wording <> EXCLUDED.wording`, [me, cfg.version, WORDING]);
  if (r.rowCount) await auditEvent(me, 'staff.notice_read', { version: cfg.version, wording: WORDING });
  return true;
}
