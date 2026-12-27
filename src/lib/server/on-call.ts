import cfg from '../../../config/worried.v0.json';
import { getPool } from './db';
import { lines, notify } from './notifications';
import { pushTo } from './staff-push';
import { log } from './log';
import { CHECK_IN } from './triage';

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
/**
 * Requests for help below Tier 1 that wait: everyone on call is told, never the man whose request it is, nor `not` (who has just given it
 * back). When no phone took it, the phones are tried again after alertRetryMinutes (hooks.server.ts).
 * His yes to a check-in is told again every yesAgainMinutes until somebody claims it (operator, 26 Dec). When he deleted his
 * account it stops once a phone has taken it (supervisor, 26 Dec). Never throws: the crisis sweep
 * calls it, and a failed look-up must not take the queue page down. Call it after the commit.
 */
export async function tellOfRequests(ids: string[], tell: Tell = tellStaff, opts: { not?: string; again?: boolean } = {}): Promise<void> {
  try {
    if (!ids.length) return;
    const cl = getPool('clinical'), on = await roster();
    const asks = (await cl.query(`SELECT id, raised_by AS him FROM clinical.crisis_tickets WHERE id = ANY($1::uuid[]) AND status = 'open' AND (owner_gone_at IS NULL OR phones_took_at IS NULL)`, [ids])).rows.map((r) => ({ id: r.id as string, who: whoHears(on, [r.him, opts.not ?? null]) }));
    if (!asks.length) return;
    const { phones } = await tellThem([...new Set(asks.flatMap((a) => a.who))], tell, opts.again);
    const heard = asks.filter((a) => a.who.some((x) => phones.includes(x))).map((a) => a.id);
    await cl.query(`UPDATE clinical.crisis_tickets SET phones_took_at = CASE WHEN id = ANY($2::uuid[]) THEN now() ELSE phones_took_at END,
      phones_again_at = CASE WHEN id <> ALL($2::uuid[]) THEN now() + make_interval(mins => $3) WHEN derived_from = $4 AND owner_gone_at IS NULL THEN now() + make_interval(mins => $5) END WHERE id = ANY($1::uuid[])`, [asks.map((a) => a.id), heard, cfg.alertRetryMinutes, CHECK_IN, cfg.yesAgainMinutes]);
    if (heard.length < asks.length) log.warn('request_alert_no_phone', { count: asks.length - heard.length });
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}
/** Every 30 seconds: those whose time has come, taken in one step so two servers never both try. */
export async function retryPhones(tell: Tell = tellStaff): Promise<void> {
  try {
    const { rows } = await getPool('clinical').query(
      `UPDATE clinical.crisis_tickets SET phones_again_at = CASE WHEN status = 'open' THEN now() + make_interval(mins => $1) END WHERE phones_again_at <= now() RETURNING id`, [cfg.alertRetryMinutes]);
    await tellOfRequests(rows.map((r) => r.id), tell, { again: true });
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}
