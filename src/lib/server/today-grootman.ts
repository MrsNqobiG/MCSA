import { getPool } from './db';
import { MINE } from './grootman-task';
import { onBreak } from './grootman-break';
import { paused } from './grootman-pause';
import { notBlocked } from './post-access';

/**
 * F403 (N52, C33) — what being a grootman, or having one, puts on his own Today card. OPERATIONAL store. Handles leave this file only so
 * that a muted man's are left out: Home names nobody. Nothing while the grootman is on a break or his role is paused.
 */
export interface Pair { kind: 'talk' | 'time' | 'task' | 'ask'; handle: string; pair: string | null; at: Date | null }
export async function pairToday(me: string, now: Date, until: Date): Promise<Pair[]> {
  const rests = `(${onBreak('m.grootman_id')} OR ${paused('m.grootman_id')})`, open = `m.status = 'active' AND a.deletion_requested_at IS NULL AND NOT ${rests} AND ${notBlocked('$1', 'a.id')}`;
  return (await getPool('operational').query<Pair>(
    `SELECT CASE WHEN c.accepted_at IS NULL THEN 'time' ELSE 'talk' END AS kind, a.handle, m.id::text AS pair, c.starts_at AS at
       FROM operational.grootman_check_ins c JOIN operational.mentorship m ON m.id = c.mentorship_id JOIN operational.accounts a ON a.id = CASE WHEN m.grootman_id = $1 THEN m.member_id ELSE m.grootman_id END
      WHERE $1::uuid IN (m.member_id, m.grootman_id) AND ${open} AND c.starts_at > $2 AND (c.starts_at < $3 AND c.accepted_at IS NOT NULL OR c.accepted_at IS NULL AND c.proposed_by <> $1)
     UNION ALL SELECT 'task', a.handle, NULL, NULL FROM operational.grootman_tasks t JOIN operational.mentorship m ON ${MINE} JOIN operational.accounts a ON a.id = m.member_id
      WHERE m.grootman_id = $1 AND t.told_at IS NOT NULL AND t.confirmed_at IS NULL AND ${open}
     UNION ALL SELECT 'ask', a.handle, NULL, NULL FROM operational.grootman_matches m JOIN operational.grootman_asks k ON k.id = m.ask_id JOIN operational.accounts a ON a.id = k.member_id
      WHERE m.grootman_id = $1 AND m.closed_at IS NULL AND m.grootman_yes_at IS NULL AND a.deletion_requested_at IS NULL AND NOT ${rests} AND ${notBlocked('$1', 'a.id')}
     ORDER BY at, handle`, [me, now, until])).rows;
}
