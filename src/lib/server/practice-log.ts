import { getPool } from './db';

/** L971 (MD-20): his own practice log. OPERATIONAL store. Made-up reports only, so there is nothing of a man in it; no page shows it to anyone else. */
const MOST = 20;
export interface Run { at: string; same: number; of: number }
export async function keepRun(me: string, same: number, of: number): Promise<void> {
  await getPool('operational').query('INSERT INTO operational.practice_runs (account_id, same, of_all) VALUES ($1, $2, $3)', [me, same, of]);
}
export async function runs(me: string): Promise<Run[]> {
  return (await getPool('operational').query('SELECT captured_at, same, of_all FROM operational.practice_runs WHERE account_id = $1 ORDER BY captured_at DESC LIMIT $2', [me, MOST])).rows.map((r) => ({ at: r.captured_at.toISOString(), same: r.same, of: r.of_all }));
}
export const clearRuns = async (me: string): Promise<void> => { await getPool('operational').query('DELETE FROM operational.practice_runs WHERE account_id = $1', [me]); };
