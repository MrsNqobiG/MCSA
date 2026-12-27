import { z } from 'zod';
import cfg from '../../../config/alerting.v0.json';
import { getPool } from './db';
import { canOpen, open, seal, wouldOpen } from './crypto';

/**
 * SG4 — the SMS step's carrier (WinSMS), built and SWITCHED OFF (operator, 23 Dec 2026: nothing paid). It runs only with
 * SMS_SENDER=winsms AND a key; otherwise the step stays waiting and counted, and the ladder still escalates on time.
 * The address, header and request come from WinSMS's published examples. Its reply was only partly confirmed, so a message
 * counts as sent ONLY on an explicit "accepted": true. Never tried against the real service. ⟦NEEDS-SOURCE: WinSMS reply format⟧
 */
export const smsOn = () => process.env.SMS_SENDER === 'winsms' && !!process.env.WINSMS_API_KEY;
const Reply = z.object({ recipients: z.array(z.object({ accepted: z.literal(true) })).length(1) });

export async function smsTo(accountId: string, text: string): Promise<boolean> {
  if (!smsOn()) return false;
  const { rows } = await getPool('operational').query(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId]);
  if (!rows.length || !canOpen('staff.alert.phone', accountId.toLowerCase(), rows[0].phone_enc)) return false;
  const res = await fetch(cfg.smsUrl, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(cfg.sendTimeoutMs),
    headers: { 'content-type': 'application/json', AUTHORIZATION: process.env.WINSMS_API_KEY! },
    body: JSON.stringify({ message: text, recipients: [{ mobileNumber: open('staff.alert.phone', accountId.toLowerCase(), rows[0].phone_enc) }] })
  });
  return res.ok && Reply.safeParse(await res.json().catch(() => null)).success;
}

/** A South African mobile number as WinSMS takes it (27 and nine digits); null when it is not one. */
export function mobile(given: string): string | null {
  const m = /^(?:\+?27|0)([678]\d{8})$/.exec(given.replace(/[\s()-]/g, ''));
  return m ? '27' + m[1] : null;
}

/** Only asked for while SMS is switched on. An empty number removes it. */
export async function savePhone(accountId: string, given: string): Promise<boolean> {
  const op = getPool('operational');
  if (!given.trim()) { await op.query(`DELETE FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId]); return true; }
  const n = mobile(given);
  if (!n || !smsOn()) return false;
  await op.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET phone_enc = EXCLUDED.phone_enc, captured_at = now()`, [accountId, seal('staff.alert.phone', accountId.toLowerCase(), n)]);
  return true;
}
/** L942: a number that does not open can't be sent to, so it is never called saved. */
export async function phoneState(accountId: string): Promise<'none' | 'saved' | 'lost'> {
  const { rows } = await getPool('operational').query(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId]);
  return !rows.length ? 'none' : wouldOpen('staff.alert.phone', accountId.toLowerCase(), rows[0].phone_enc) ? 'saved' : 'lost';
}
