import { getPool } from './db';
import { notify, type Why } from './notifications';

/**
 * F478 — somebody answered what the team asked him. The one who asked is told, while that person still has the role; if not (the role ended,
 * is leaving, or the account is gone), everybody who has the role now is told, so an answer is never left unread because one person left.
 */
export async function tellAsker(asker: string | null, team: 'admin' | 'moderator', line: string, ref: string | null, why: 'quality_answered' | 'side_given'): Promise<void> {
  // an admin may do a moderator's work too, so an admin who asked is still told
  const now = (await getPool('operational').query(`SELECT id, role FROM operational.accounts WHERE role IN ($1, 'admin') AND deletion_requested_at IS NULL`, [team])).rows as { id: string; role: string }[];
  const there = asker !== null && now.some((a) => a.id === asker);
  for (const id of there ? [asker] : now.filter((a) => a.role === team).map((a) => a.id)) void notify(id, 'System', line, ref, there ? why : (`${why}_team` satisfies Why)).catch(() => {});
}
