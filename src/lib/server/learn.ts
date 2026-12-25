import { getPool } from './db';

/** M5.2 — Learn progress (L1/L2): a count per track, his own only. The content is the design's. */
export async function lessonProgress(accountId: string): Promise<Record<string, number>> {
  const { rows } = await getPool('operational').query(`SELECT track_id, done FROM operational.lesson_progress WHERE account_id = $1`, [accountId]);
  return Object.fromEntries(rows.map((r) => [r.track_id, r.done]));
}

/** true when he got further than he ever had */
export async function saveLessonProgress(accountId: string, trackId: string, done: number): Promise<boolean> {
  const r = await getPool('operational').query(
    `INSERT INTO operational.lesson_progress (account_id, track_id, done) VALUES ($1, $2, $3)
     ON CONFLICT (account_id, track_id) DO UPDATE SET done = EXCLUDED.done, updated_at = now() WHERE operational.lesson_progress.done < EXCLUDED.done RETURNING done`,
    [accountId, trackId.slice(0, 24), Math.max(0, Math.min(50, Math.floor(done)))]);
  return (r.rows[0]?.done ?? 0) > 0;
}
