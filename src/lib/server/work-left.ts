import { getPool } from './db';
import { FIRESIDE_ALONE } from './fireside-community';
import { CREW_ALONE } from './crews';
import { lines, notify } from './notifications';

/** F492 (MD-25, N62): what nobody has now because somebody left the team. Counts only: the name of a private Fireside says something about the men in it. */
const n = async (sql: string, args: unknown[] = []): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n ${sql}`, args)).rows[0].n;
export const roomsAlone = async (): Promise<number> => (await n(`FROM operational.rooms r WHERE ${FIRESIDE_ALONE}`)) + (await n(`FROM operational.crews w WHERE ${CREW_ALONE}`));

/** Tells the admins once, when his role or his account goes. `shifts`: the planned ones that came off with him. */
export async function tellWorkLeft(who: string, shifts: number): Promise<void> {
  const [incidents, requests, firesides, crews] = await Promise.all([
    n('FROM operational.incidents WHERE closed_at IS NULL AND $1::uuid IN (lead_id, ops_id)', [who]), n('FROM operational.rights_requests WHERE closed_at IS NULL AND taken_by = $1', [who]),
    n(`FROM operational.rooms r WHERE r.held_by = $1 AND ${FIRESIDE_ALONE}`, [who]), n(`FROM operational.crews w WHERE w.held_by = $1 AND ${CREW_ALONE}`, [who])]);
  const what = ([[incidents, 'open incident'], [requests, 'data request'], [shifts, 'planned shift'], [firesides, 'Fireside'], [crews, 'crew']] as const).filter(([k]) => k > 0).map(([k, w]) => `${k} ${w}${k === 1 ? '' : 's'}`);
  if (!what.length) return;
  for (const a of (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [who])).rows) void notify(a.id, 'System', lines.workLeft(what.join(', ')), null, 'workLeft').catch(() => {});
}
