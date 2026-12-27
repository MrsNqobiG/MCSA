import type { PoolClient } from 'pg';
import { getPool } from './db';
import { decryptField } from './crypto';

/**
 * L835: what a man shared that ended because the other man is leaving (0182). It holds his own title and never the other man, why or when.
 * plan-backers.ts and grootman.ts show it exactly as they show a share that a block or a crew ended.
 */
export type Ended = { id: string; ref: string | null; title: string; at: Date };

export async function endedOf(ownerId: string, kind: 'plan' | 'goal'): Promise<Ended[]> {
  const { rows } = await getPool('operational').query(`SELECT id, plan_ref, title_enc, captured_at FROM operational.ended_shares WHERE owner_id = $1 AND kind = $2`, [ownerId, kind]);
  return rows.map((r) => ({ id: r.id, ref: r.plan_ref, title: decryptField(r.title_enc), at: r.captured_at }));
}
/** He clears the line, or deletes the Plan. */
export async function clearEnded(ownerId: string, id: string): Promise<boolean> {
  return !!(await getPool('operational').query(`DELETE FROM operational.ended_shares WHERE id = $2 AND owner_id = $1`, [ownerId, id])).rowCount;
}
/** He shares the same goal again, inside that share's transaction (titles are encrypted, so they are compared here). */
export async function clearEndedGoal(client: PoolClient, ownerId: string, title: string): Promise<void> {
  const { rows } = await client.query(`SELECT id, title_enc FROM operational.ended_shares WHERE owner_id = $1 AND kind = 'goal'`, [ownerId]);
  await client.query(`DELETE FROM operational.ended_shares WHERE id = ANY($1)`, [rows.filter((r) => decryptField(r.title_enc) === title).map((r) => r.id)]);
}
