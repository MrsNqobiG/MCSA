import { createHash } from 'node:crypto';
import staff from '../../../config/staff-notice.v0.json';
import pro from '../../../config/pro-notice.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { ABOUT_YOU } from './staff-watch';
import huddles from '../../../config/staff-huddles.v0.json';

/**
 * MD-01 (F180) and PR-01 (F232) — what MCSA writes down about a staff member, and about a professional who asks to join. Read once, and
 * again when the words change. A notice, never a yes: reading it agrees to nothing. The staff one closes nothing to him; the professional's
 * comes before his details and papers leave his phone (the two doors ask `noticeDue`). OPERATIONAL store, his own only.
 */
export type Which = 'staff' | 'pro';
const hash = (words: unknown) => createHash('sha256').update(JSON.stringify(words)).digest('hex');
const watch = ABOUT_YOU.map(({ name, reads, when, then }) => ({ name, reads, when, then }));
export const NOTICE = { version: staff.version, items: staff.items, rights: staff.rights };
/** `purpose`: the operator's own line (26 Oct), which heads the way in for all staff; it is not part of what is written down */
export const PRO_NOTICE = { version: pro.version, purpose: huddles.purpose, why: pro.why, items: pro.items, rights: pro.rights, watch };
/** the exact words he had in front of him */
export const WORDING = hash([staff.items, staff.rights]), PRO_WORDING = hash([pro.why, pro.items, pro.rights, watch]);
const SET: Record<Which, { version: number; wording: string; changed: Record<string, string>; event: string }> = {
  staff: { version: staff.version, wording: WORDING, changed: staff.changed, event: 'staff.notice_read' }, pro: { version: pro.version, wording: PRO_WORDING, changed: pro.changed, event: 'pro.notice_read' }
};

export interface NoticeRead { version: number; at: string; current: boolean; changed: string[] }
export async function noticeRead(me: string, which: Which = 'staff'): Promise<NoticeRead | null> {
  const r = (await getPool('operational').query('SELECT version, wording, read_at FROM operational.staff_notice_read WHERE account_id = $1 AND notice = $2', [me, which])).rows[0], now = SET[which];
  if (!r) return null;
  return { version: r.version, at: r.read_at.toISOString(), current: r.wording === now.wording, changed: Array.from({ length: Math.max(0, now.version - r.version) }, (_, i) => now.changed[String(r.version + 1 + i)]).filter(Boolean) };
}
/** true: a professional has not read the words as they are now, so nothing of his is taken yet */
export const noticeDue = async (me: string): Promise<boolean> => !(await noticeRead(me, 'pro'))?.current;
/** false: the words changed while his page was open, so nothing is written down */
export async function readNotice(me: string, wording: string, which: Which = 'staff'): Promise<boolean> {
  const now = SET[which]; if (wording !== now.wording) return false;
  const r = await getPool('operational').query(
    `INSERT INTO operational.staff_notice_read AS r (account_id, notice, version, wording) VALUES ($1, $2, $3, $4)
       ON CONFLICT (account_id, notice) DO UPDATE SET version = EXCLUDED.version, wording = EXCLUDED.wording, read_at = now(), captured_at = now() WHERE r.wording <> EXCLUDED.wording`, [me, which, now.version, now.wording]);
  if (r.rowCount) await auditEvent(me, now.event, { version: now.version, wording: now.wording });
  return true;
}
