import { getPool } from './db';
import { finishing } from './shutdown';
import { log } from './log';
import { lines } from './notifications';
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

/** SQL: since when, null when he is not */
export const PAUSED_SINCE = (id: string) => `(SELECT min(x.created_at) FROM (${ABOUT(id)}) x)`;

export const pausedNow = async (me: string): Promise<boolean> => (await getPool('operational').query(`SELECT ${paused('$1::uuid')} AS yes`, [me])).rows[0].yes;

/**
 * After a report about a man is filed or decided: he is told when it paused his role, or opened it again. Once per change. F412: what is true now is held
 * against what he was last told, one look at a time for each man, so reports that come together can't tell him twice, or leave him paused without a word.
 * He starts to hear of it only while he walks with somebody; once told he is paused, he also hears when that is over, unless he has no role any more.
 */
export const tellPause = (handle: string): Promise<void> => finishing(lookAndTell(handle)); // F42: nobody waits for it, a stop does
async function lookAndTell(handle: string): Promise<void> {
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('grootman-pause:' || lower($1), 0))`, [handle]);
    const g = (await c.query(
      `SELECT a.id, ${paused('a.id')} AS paused, EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active') AS walks,
              EXISTS (SELECT 1 FROM operational.grootman_step_backs s WHERE s.grootman_id = a.id AND s.done_at IS NOT NULL) AS back,
              (SELECT n.why FROM operational.notifications n WHERE n.account_id = a.id AND n.why IN ('grootPaused', 'grootOpenAgain') ORDER BY n.created_at DESC LIMIT 1) = 'grootPaused' AS told
         FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND a.deletion_requested_at IS NULL`, [handle])).rows[0];
    const why = !g ? null : g.paused && !g.told && g.walks ? 'grootPaused' : !g.paused && g.told && !g.back ? 'grootOpenAgain' : null;
    if (why) await c.query(`INSERT INTO operational.notifications (account_id, kind, text, why, created_at) VALUES ($1, 'System', $2, $3, clock_timestamp())`, [g.id, lines[why](), why]);
    await c.query('COMMIT');
  } catch { await c.query('ROLLBACK').catch(() => {}); log.error('groot_pause_notice_failed', {}); } finally { c.release(); }
}

/** GM-44 and GM-45, for an admin: who is paused, since when, and which men that leaves. Everyone named has the read in his own log, in words that don't say why. */
export async function pausedGrootmen(admin: { accountId: string; role: string }): Promise<{ grootman: string; since: string; men: string[] }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT g.id, g.handle, ${PAUSED_SINCE('g.id')} AS since, array_agg(a.handle ORDER BY a.handle) AS men, array_agg(a.id) AS ids
       FROM operational.accounts g JOIN operational.mentorship m ON m.grootman_id = g.id AND m.status = 'active' JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL
      WHERE ${paused('g.id')} GROUP BY g.id, g.handle ORDER BY since LIMIT 100`);
  await recordStaffRead(admin, rows.flatMap((r) => [r.id, ...r.ids]), 'grootman_away');
  return rows.map((r) => ({ grootman: r.handle, since: r.since.toISOString(), men: r.men }));
}
