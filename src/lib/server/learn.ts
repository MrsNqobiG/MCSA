import { getPool } from './db';

/** M5.2 — Learn progress (L1/L2): a count per track, his own only. The content is the design's. */
export async function lessonProgress(accountId: string): Promise<Record<string, number>> {
  const { rows } = await getPool('operational').query(`SELECT track_id, done FROM operational.lesson_progress WHERE account_id = $1`, [accountId]);
  return Object.fromEntries(rows.map((r) => [r.track_id, r.done]));
}

export async function saveLessonProgress(accountId: string, trackId: string, done: number): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.lesson_progress (account_id, track_id, done) VALUES ($1, $2, $3)
     ON CONFLICT (account_id, track_id) DO UPDATE SET done = GREATEST(operational.lesson_progress.done, EXCLUDED.done), updated_at = now()`,
    [accountId, trackId.slice(0, 24), Math.max(0, Math.min(50, Math.floor(done)))]);
}
