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
/** false = no phone of his took it. `again`: a new try of an alert he already has in the app, so his phones only. */
export type Tell = (who: string, line: string, again?: boolean) => Promise<unknown>;
export const tellStaff: Tell = async (who, line, again = false) => {
  const [took] = await Promise.all([pushTo(who, line, 'worry').catch(() => false), again ? null : notify(who, 'System', lines.worryWaiting(), null)]);
  return took;
};

/** Tells these professionals. told: the alert went through for him, at least in the app; phones: a phone of his took it. A failed alert never fails what caused it. */
export async function tellThem(who: string[], tell: Tell = tellStaff, again = false): Promise<{ told: string[]; phones: string[] }> {
  const told = await Promise.allSettled(who.map((x) => tell(x, cfg.alertText, again)));
  if (told.some((t) => t.status === 'rejected')) log.warn('worry_alert_failed', { count: told.length });
  const ok = (i: number) => told[i].status === 'fulfilled';
  return { told: who.filter((_, i) => ok(i)), phones: who.filter((_, i) => ok(i) && (told[i] as PromiseFulfilledResult<unknown>).value !== false) };
}
/** Who hears of it: everyone on call but these, the backups only when nobody else is. */
export function whoHears(on: { id: string; backup: boolean }[], except: (string | null)[]): string[] {
  const left = on.filter((r) => !except.includes(r.id)), first = left.filter((r) => !r.backup);
  return (first.length ? first : left).map((r) => r.id);
}
/** Everyone on call, the backups only when nobody else is; never the man it is about, if he is a professional himself.
 *  Never throws: the crisis sweep calls it, and a failed look-up must not take the queue page down. */
export async function tellOnCall(except: string | null, tell: Tell = tellStaff): Promise<void> {
  try {
    await tellThem(whoHears(await roster(), [except]), tell);
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}
