import { getPool } from './db';
import { auditEvent } from './audit';

/** F166 (PR-45, the pause only) — OPERATIONAL store. See migration 0095. The on-call switch and his tickets are never touched from here. */
/** SQL: this professional is not paused @param id an SQL expression, never a value */
export const openToMen = (id: string) => `NOT EXISTS (SELECT 1 FROM operational.expert_pauses z WHERE z.account_id = ${id})`;
/** SQL: a colleague men can book now @param id an SQL expression, never a value */
export const bookable = (id: string) => `EXISTS (SELECT 1 FROM operational.accounts q WHERE q.id = ${id} AND q.role = 'expert' AND q.expert_status = 'verified' AND q.deletion_requested_at IS NULL AND ${openToMen('q.id')})`;

export async function pausedSince(expertId: string): Promise<string | null> {
  return (await getPool('operational').query('SELECT since FROM operational.expert_pauses WHERE account_id = $1', [expertId])).rows[0]?.since.toISOString() ?? null;
}
export async function pause(expertId: string): Promise<void> {
  const r = await getPool('operational').query('INSERT INTO operational.expert_pauses (account_id) VALUES ($1) ON CONFLICT DO NOTHING', [expertId]);
  if (r.rowCount) await auditEvent(expertId, 'expert.paused', {});
}
export async function comeBack(expertId: string): Promise<void> {
  const r = await getPool('operational').query('DELETE FROM operational.expert_pauses WHERE account_id = $1', [expertId]);
  if (r.rowCount) await auditEvent(expertId, 'expert.back', {});
}
