import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * F340 (N45, his week). OPERATIONAL store. The page shows what is OPEN; the table keeps what he closed, so a time added to the
 * app later is open until he says otherwise. Sessions already agreed or asked for stay: only new ones follow this.
 */
export const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
/** how one weekly time is written, from its start: 'mon 08:00' in South African time @param at SQL, never a value */
const cell = (at: string) => `lower(to_char(${at} AT TIME ZONE 'Africa/Johannesburg', 'Dy HH24:MI'))`;
/** SQL: he holds sessions at this moment of the week @param id an SQL expression @param at an SQL expression, never values */
export const openThen = (id: string, at: string) => `NOT EXISTS (SELECT 1 FROM operational.expert_profiles h WHERE h.account_id = ${id} AND ${cell(at)} = ANY(h.closed_times))`;

export async function closedTimes(expertId: string): Promise<string[] | null> {
  return (await getPool('operational').query('SELECT closed_times FROM operational.expert_profiles WHERE account_id = $1', [expertId])).rows[0]?.closed_times ?? null;
}
/** `open`: the ticks on his page; anything that is not a time the app offers is left out by `all`. */
export async function saveHours(expertId: string, open: string[], all: readonly string[]): Promise<{ ok: true; open: number } | { ok: false; reason: 'not_verified' }> {
  const every = WEEK.flatMap((d) => all.map((t) => `${d} ${t}`)), closed = every.filter((c) => !open.includes(c));
  const r = await getPool('operational').query(
    `UPDATE operational.expert_profiles p SET closed_times = $2, updated_at = now()
       FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND a.role = 'expert' AND a.expert_status = 'verified'`, [expertId, closed]);
  if (!r.rowCount) return { ok: false, reason: 'not_verified' };
  await auditEvent(expertId, 'expert.hours_saved', {});
  return { ok: true, open: every.length - closed.length };
}
