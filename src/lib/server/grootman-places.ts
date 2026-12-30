import cfg from '../../../config/grootman.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { onBreak } from './grootman-break';
import { paused } from './grootman-pause';
import { recordStaffRead } from './staff-read';

/**
 * GM-41 (F382) — each grootman's men against his places, and the men who wait. OPERATIONAL store. The operator: 3 to start, and an admin can change it
 * for one grootman. 3 is also the most: more than that waits for the operator. Fewer places never take a man away from him; he gets no new one.
 */
export const CEILING: number = cfg.startsWithAtMost;
/** SQL: how many men this grootman may walk with. Never more than the ceiling, whatever the row says. */
export const room = (g: string) => `least(${CEILING}, coalesce((SELECT r.places FROM operational.grootman_places r WHERE r.grootman_id = ${g}), ${CEILING}))`;
export const placesOf = async (id: string): Promise<number> => (await getPool('operational').query(`SELECT ${room('$1::uuid')} AS n`, [id])).rows[0].n;

export type Standing = 'paused' | 'leaving' | 'break' | 'full' | 'free' | 'staff';
export interface Load { grootman: string; men: number; asked: number; places: number; state: Standing }
/** every man who is a grootman now, by name: never by how he does. F467: one who was given a staff role is on it for as long as he walks with somebody; he gets nobody new */
export async function caseloads(admin: { accountId: string; role: string }): Promise<Load[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  const { rows } = await getPool('operational').query(
    `SELECT g.id, g.handle, g.role, ${room('g.id')} AS places, ${paused('g.id')} AS paused, ${onBreak('g.id')} AS resting, s.grootman_id IS NOT NULL AS leaving,
            (SELECT count(*)::int FROM operational.mentorship x WHERE x.grootman_id = g.id AND x.status = 'active') AS men,
            (SELECT count(*)::int FROM operational.grootman_matches y WHERE y.grootman_id = g.id AND y.closed_at IS NULL) AS asked
       FROM operational.accounts g LEFT JOIN operational.grootman_step_backs s ON s.grootman_id = g.id
      WHERE g.deletion_requested_at IS NULL AND s.done_at IS NULL AND EXISTS (SELECT 1 FROM operational.mentorship h WHERE h.grootman_id = g.id AND (g.role = 'member' OR h.status = 'active')) ORDER BY lower(g.handle)`);
  await recordStaffRead(admin, rows.map((r) => r.id), 'grootman_match');
  return rows.map((r) => ({ grootman: r.handle, men: r.men, asked: r.asked, places: r.places, state: r.paused ? 'paused' : r.leaving ? 'leaving' : r.resting ? 'break' : r.role !== 'member' ? 'staff' : r.men + r.asked >= r.places ? 'full' : 'free' }));
}
/** how many men wait for a suggestion, and since when */
export async function waitingSince(): Promise<{ men: number; since: string | null }> {
  const r = (await getPool('operational').query(
    `SELECT count(*)::int AS n, min(k.captured_at) AS since FROM operational.grootman_asks k JOIN operational.accounts a ON a.id = k.member_id AND a.deletion_requested_at IS NULL
      WHERE k.closed_at IS NULL AND NOT EXISTS (SELECT 1 FROM operational.grootman_matches x WHERE x.ask_id = k.id AND x.closed_at IS NULL)`)).rows[0];
  return { men: r.n, since: r.since?.toISOString() ?? null };
}
export async function setPlaces(admin: { accountId: string; role: string }, handle: string, places: number): Promise<'ok' | 'same' | 'gone' | 'bad_number'> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  if (!Number.isInteger(places) || places < 1 || places > CEILING) return 'bad_number';
  const op = getPool('operational'), who = (await op.query(
    `SELECT g.id, ${room('g.id')} AS places FROM operational.accounts g WHERE g.handle = $1 AND g.role = 'member' AND g.deletion_requested_at IS NULL AND EXISTS (SELECT 1 FROM operational.mentorship h WHERE h.grootman_id = g.id)
        AND NOT EXISTS (SELECT 1 FROM operational.grootman_step_backs s WHERE s.grootman_id = g.id AND s.done_at IS NOT NULL)`, [handle])).rows[0];
  if (!who) return 'gone'; if (who.places === places) return 'same';
  if (places === CEILING) await op.query('DELETE FROM operational.grootman_places WHERE grootman_id = $1', [who.id]);
  else await op.query(`INSERT INTO operational.grootman_places (grootman_id, places, set_by) VALUES ($1, $2, $3) ON CONFLICT (grootman_id) DO UPDATE SET places = EXCLUDED.places, set_by = EXCLUDED.set_by, set_at = now()`, [who.id, places, admin.accountId]);
  await auditEvent(admin.accountId, 'grootman.places_set', { accountId: who.id, from: who.places, to: places }); return 'ok';
}
/** his own data copy: the number an admin set for him, and when; who set it is not named */
export async function placesExport(me: string): Promise<{ places: number; setAt: string } | null> {
  const r = (await getPool('operational').query('SELECT places, set_at FROM operational.grootman_places WHERE grootman_id = $1', [me])).rows[0]; return r ? { places: r.places, setAt: r.set_at.toISOString() } : null;
}
