/** PR-19 — the record of practice shifts (operator, 25 Dec: "keep records"): when, how far, finished or not. Never what he typed. */
import { getPool } from './db';
import { STEPS } from '../../routes/expert/practice/steps';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type Run = { id: string; startedAt: Date; reached: number; finishedAt: Date | null };
const COLS = `r.id, r.started_at AS "startedAt", r.reached, r.finished_at AS "finishedAt"`;

export const startPractice = async (who: string): Promise<string> => (await getPool('operational').query(`INSERT INTO operational.practice_runs (account_id) VALUES ($1) RETURNING id`, [who])).rows[0].id;
/** Only the next step counts, and only on his own record. */
export async function reachPractice(who: string, run: string, step: number): Promise<void> {
  if (UUID.test(run)) await getPool('operational').query(`UPDATE operational.practice_runs SET reached = $3, finished_at = CASE WHEN $3 = $4 THEN now() END WHERE id = $1 AND account_id = $2 AND reached = $3 - 1 AND finished_at IS NULL`, [run, who, step, STEPS.length]);
}
export const practiceOf = async (who: string): Promise<Run[]> => (await getPool('operational').query(`SELECT ${COLS} FROM operational.practice_runs r WHERE r.account_id = $1 ORDER BY r.started_at DESC LIMIT 1000`, [who])).rows;
// ponytail: the newest 500, no paging. Page it when there are more professionals than that
export const practiceLog = async (): Promise<(Run & { by: string })[]> => (await getPool('operational').query(`SELECT ${COLS}, a.handle AS by FROM operational.practice_runs r JOIN operational.accounts a ON a.id = r.account_id ORDER BY r.started_at DESC LIMIT 500`)).rows;
