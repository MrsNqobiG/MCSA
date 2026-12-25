import cfg from '../../../config/worried.v0.json';
import { getPool } from './db';
import { lines, notify } from './notifications';
import { pushTo } from './staff-push';
import { log } from './log';

/** Who is on call, and the one fixed line that tells them something waits (config/worried.v0.json alertText: no names, no words). */
export async function roster(): Promise<{ id: string; backup: boolean }[]> {
  return (await getPool('operational').query(
    `SELECT o.account_id AS id, o.is_backup AS backup FROM operational.on_call o JOIN operational.accounts a ON a.id = o.account_id
      WHERE o.active AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL ORDER BY o.is_backup`)).rows;
}
export type Tell = (who: string, line: string) => Promise<unknown>;
export const tellStaff: Tell = async (who, line) => { await Promise.all([notify(who, 'System', lines.worryWaiting(), null), pushTo(who, line, 'worry')]); };

/** Tells these professionals; a failed alert never fails what caused it. */
export async function tellThem(who: string[], tell: Tell = tellStaff): Promise<void> {
  const told = await Promise.allSettled(who.map((x) => tell(x, cfg.alertText)));
  if (told.some((t) => t.status === 'rejected')) log.warn('worry_alert_failed', { count: told.length });
}
/** Everyone on call, the backups only when nobody else is; never the man it is about, if he is a professional himself.
 *  Never throws: the crisis sweep calls it, and a failed look-up must not take the queue page down. */
export async function tellOnCall(except: string | null, tell: Tell = tellStaff): Promise<void> {
  try {
    const on = (await roster()).filter((r) => r.id !== except), first = on.filter((r) => !r.backup);
    await tellThem((first.length ? first : on).map((r) => r.id), tell);
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}
