import { getPool } from './db';

/**
 * F351 (N51) — what a professional did that will be paid for, counted by month in South African time, for him alone. Nothing is stored: it is
 * counted from his shifts and sessions (OPERATIONAL) and his own answers in the AUDIT log. No man, no name, no rate and no amount: no pay runs yet.
 */
export interface PayMonth { month: string; hours: number; answers: number; sessions: number }
export const PAY_MONTHS = 12;
const M = (at: string) => `to_char(${at} AT TIME ZONE 'Africa/Johannesburg', 'YYYY-MM')`, SINCE = `(date_trunc('month', now() AT TIME ZONE 'Africa/Johannesburg') - interval '${PAY_MONTHS - 1} months') AT TIME ZONE 'Africa/Johannesburg'`;
export async function myTallies(me: string): Promise<PayMonth[]> {
  const op = getPool('operational');
  const [shifts, sessions, answers] = await Promise.all([
    // a shift belongs to the month it began in; only one he said yes to, that is over and was not taken off
    op.query(`SELECT ${M('starts_at')} AS month, (sum(extract(epoch FROM ends_at - starts_at)) / 3600)::float8 AS n FROM operational.rota_shifts WHERE account_id = $1 AND duty IN ('first', 'backup') AND answer = 'yes' AND taken_off_at IS NULL AND ends_at <= now() AND starts_at >= ${SINCE} GROUP BY 1`, [me]),
    op.query(`SELECT ${M('starts_at')} AS month, count(*)::int AS n FROM operational.bookings WHERE expert_account_id = $1 AND status = 'confirmed' AND not_met_at IS NULL AND starts_at <= now() AND starts_at >= ${SINCE} GROUP BY 1`, [me]),
    getPool('audit').query(`SELECT ${M('at')} AS month, count(DISTINCT meta->>'questionId')::int AS n FROM audit.log WHERE actor = $1 AND event_type = 'question.answered' AND at >= ${SINCE} GROUP BY 1`, [me])]);
  const all = new Map<string, PayMonth>();
  for (const [key, r] of [['hours', shifts], ['sessions', sessions], ['answers', answers]] as const) for (const { month, n } of r.rows) all.set(month, { ...(all.get(month) ?? { month, hours: 0, answers: 0, sessions: 0 }), [key]: Math.round(n * 10) / 10 });
  return [...all.values()].sort((a, b) => b.month.localeCompare(a.month));
}
