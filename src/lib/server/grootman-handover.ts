import { auditEvent } from './audit';
import { getPool } from './db';
import { grootmanAway } from './grootman-break';
import { PAUSED_SINCE } from './grootman-pause';
import { lines, notify } from './notifications';

/**
 * F441 (GM-45) — "Let him choose". A grootman is on a break or can't walk right now: an admin asks each of his men what he wants, and sees who has
 * answered. OPERATIONAL store. He waits, or he asks for somebody else (which ends the pairing: askForGrootman). He is never told why a man is away,
 * and an answer is never needed. A grootman who is stepping back is not here: until his undo window ends his men are told nothing (F151).
 */
/** SQL: since when this grootman is away; null when he is not. The pause comes first, as it does for his men @param g an SQL expression, never a value */
const AWAY_SINCE = (g: string) => `coalesce(${PAUSED_SINCE(g)}, (SELECT b.captured_at FROM operational.grootman_breaks b WHERE b.grootman_id = ${g} AND b.ended_at IS NULL AND (b.back_on IS NULL OR b.back_on > (now() AT TIME ZONE 'Africa/Johannesburg')::date)))`;

/** False: he is back, they no longer walk together, or this man was asked already. */
export async function letHimChoose(admin: { accountId: string }, grootman: string, man: string): Promise<boolean> {
  const r = (await getPool('operational').query(
    `INSERT INTO operational.grootman_handovers AS h (mentorship_id, away_since, offered_by, offered_at)
     SELECT m.id, ${AWAY_SINCE('m.grootman_id')}, $3, now() FROM operational.mentorship m JOIN operational.accounts g ON g.id = m.grootman_id JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL
      WHERE g.handle = $1 AND a.handle = $2 AND m.status = 'active' AND ${AWAY_SINCE('m.grootman_id')} IS NOT NULL AND $3 NOT IN (m.member_id, m.grootman_id)
     ON CONFLICT DO NOTHING RETURNING (SELECT member_id FROM operational.mentorship x WHERE x.id = h.mentorship_id) AS man_id`, [grootman, man, admin.accountId])).rows[0];
  if (!r) return false;
  await auditEvent(admin.accountId, 'grootman.choice_offered', {});
  void notify(r.man_id, 'Mentions', lines.grootChoice(grootman), null, 'grootChoice').catch(() => {}); // from nobody: a mute must not hide it
  return true;
}

export interface Handover { asked: string | null; waits: boolean }
/** for the admin's list, by "grootman/man". The page logs that these men were read (restingGrootmen, pausedGrootmen). */
export async function handovers(): Promise<Record<string, Handover>> {
  const { rows } = await getPool('operational').query(
    `SELECT g.handle AS g, a.handle AS a, h.offered_at, h.waits_at FROM operational.grootman_handovers h JOIN operational.mentorship m ON m.id = h.mentorship_id AND m.status = 'active'
       JOIN operational.accounts g ON g.id = m.grootman_id JOIN operational.accounts a ON a.id = m.member_id WHERE h.away_since = ${AWAY_SINCE('m.grootman_id')}`);
  return Object.fromEntries(rows.map((r) => [`${r.g}/${r.a}`, { asked: r.offered_at?.toISOString() ?? null, waits: !!r.waits_at }]));
}

const MINE = `m.id = (SELECT id FROM operational.mentorship WHERE member_id = $1 AND status = 'active' ORDER BY created LIMIT 1)`;
/** For the man. Null: he has no grootman, or his grootman is not away. */
export async function myChoice(me: string): Promise<{ handle: string; backOn: string | null; waits: boolean } | null> {
  const [away, r] = await Promise.all([grootmanAway(me), getPool('operational').query(
    `SELECT g.handle, EXISTS (SELECT 1 FROM operational.grootman_handovers h WHERE h.mentorship_id = m.id AND h.away_since = ${AWAY_SINCE('m.grootman_id')} AND h.waits_at IS NOT NULL) AS waits
       FROM operational.mentorship m JOIN operational.accounts g ON g.id = m.grootman_id WHERE ${MINE}`, [me])]);
  return away && r.rows[0] ? { handle: r.rows[0].handle, backOn: away.backOn, waits: r.rows[0].waits } : null;
}
/** "I'll wait for him". False: he is back already, or they no longer walk together. */
export async function waitForHim(me: string): Promise<boolean> {
  const r = await getPool('operational').query(
    `INSERT INTO operational.grootman_handovers AS h (mentorship_id, away_since, waits_at) SELECT m.id, ${AWAY_SINCE('m.grootman_id')}, now() FROM operational.mentorship m WHERE ${MINE} AND ${AWAY_SINCE('m.grootman_id')} IS NOT NULL
     ON CONFLICT (mentorship_id, away_since) DO UPDATE SET waits_at = coalesce(h.waits_at, now())`, [me]);
  return !!r.rowCount;
}

/** his own data copy: when he was asked, and when he said he waits */
export async function handoverExport(me: string): Promise<{ asked: string | null; saidHeWaits: string | null }[]> {
  const { rows } = await getPool('operational').query('SELECT h.offered_at, h.waits_at FROM operational.grootman_handovers h JOIN operational.mentorship m ON m.id = h.mentorship_id WHERE m.member_id = $1 ORDER BY h.captured_at', [me]);
  return rows.map((r) => ({ asked: r.offered_at?.toISOString() ?? null, saidHeWaits: r.waits_at?.toISOString() ?? null }));
}
