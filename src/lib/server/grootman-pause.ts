import { getPool } from './db';
import { lines, notify } from './notifications';
import { recordStaffRead } from './staff-read';

/**
 * F160 (GM-33; operator Q41: "Report about a grootman: pauses his whole role while it's reviewed, and the coordinator re-pairs his mentees").
 * OPERATIONAL store. Nothing is written: he is paused exactly while a report about him, or about his messages, is open, so it can't be
 * forgotten on or off. Who reported him is never told, to him or to his men; his men are told only that he can't walk with them right now.
 * A report about one of his posts is about the post and pauses nothing.
 */
const ABOUT = (id: string) => `SELECT r.created_at FROM operational.reports r JOIN operational.accounts h ON h.id = ${id}
  WHERE r.status = 'open' AND r.target_kind IN ('member', 'dm') AND NOT r.is_demo_target AND lower(r.target_ref) = lower(h.handle) AND h.created_at <= r.created_at AND r.reporter_account_id <> h.id
  UNION ALL SELECT b.decided_at FROM operational.bans b WHERE b.account_id = ${id} AND b.outcome = 'agreed' AND b.lifted_at IS NULL AND (b.until_at IS NULL OR b.until_at > now())`; // F200: a banned man walks with nobody
/** SQL: this account's grootman role is paused @param id an SQL expression, never a value */
export const paused = (id: string) => `EXISTS (${ABOUT(id)})`;

export const pausedNow = async (me: string): Promise<boolean> => (await getPool('operational').query(`SELECT ${paused('$1::uuid')} AS yes`, [me])).rows[0].yes;

/** After a report about a man is filed (`change: 'paused'`) or decided: he is told when it paused his role, or opened it again. Once per change. */
export async function tellPause(handle: string, change: 'paused' | 'open'): Promise<void> {
  const g = (await getPool('operational').query(
    `SELECT a.id, (SELECT count(*)::int FROM (${ABOUT('a.id')}) x) AS open FROM operational.accounts a
      WHERE lower(a.handle) = lower($1) AND a.deletion_requested_at IS NULL AND EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active')`, [handle])).rows[0];
  if (!g || g.open !== (change === 'paused' ? 1 : 0)) return; // a second report changes nothing for him; one of two decided neither
  await notify(g.id, 'System', change === 'paused' ? lines.grootPaused() : lines.grootOpenAgain(), null, change === 'paused' ? 'grootPaused' : 'grootOpenAgain');
}

/** GM-44 and GM-45, for an admin: who is paused, since when, and which men that leaves. Everyone named has the read in his own log, in words that don't say why. */
export async function pausedGrootmen(admin: { accountId: string; role: string }): Promise<{ grootman: string; since: string; men: string[] }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT g.id, g.handle, (SELECT min(x.created_at) FROM (${ABOUT('g.id')}) x) AS since, array_agg(a.handle ORDER BY a.handle) AS men, array_agg(a.id) AS ids
       FROM operational.accounts g JOIN operational.mentorship m ON m.grootman_id = g.id AND m.status = 'active' JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL
      WHERE ${paused('g.id')} GROUP BY g.id, g.handle ORDER BY since LIMIT 100`);
  await recordStaffRead(admin, rows.flatMap((r) => [r.id, ...r.ids]), 'grootman_away');
  return rows.map((r) => ({ grootman: r.handle, since: r.since.toISOString(), men: r.men }));
}
