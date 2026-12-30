import { getPool } from './db';
import { auditEvent } from './audit';
import { CARD, card, isCrewId, type CrewCard } from './crews';
import { huddle } from './crew-huddles';
import { STANDS } from './crew-standing';

/**
 * F201 (GM-15; Δ085, Δ086) — the crews a grootman is in, and his offer to be a crew's backup. OPERATIONAL store. He is an ordinary man in that
 * crew: being its backup shows him nothing more than any other man in it. It counts only while he walks with a man, on no break and not paused.
 */
export const standsNow = async (me: string): Promise<boolean> => (await getPool('operational').query(`SELECT ${STANDS('$1::uuid')} AS yes`, [me])).rows[0].yes;

/** F469. SQL over the crew member `o`: he is the backup, and he counts as one now. One who doesn't, leaves the place open to another */
const COUNTS = `o.backup_since IS NOT NULL AND ${STANDS('o.account_id')} AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = o.account_id AND a.deletion_requested_at IS NULL)`;

export interface GuidedCrew extends CrewCard { backup: 'me' | 'other' | 'none'; next: { state: 'upcoming' | 'live' | 'ended'; startsAt: string; opener: { handle: string | null; me: boolean } | null } | null }
export async function crewsIGuide(me: string): Promise<GuidedCrew[]> {
  const { rows } = await getPool('operational').query(
    `SELECT ${CARD}, (m.backup_since IS NOT NULL) AS mine, EXISTS (SELECT 1 FROM operational.crew_members o WHERE o.crew_id = w.id AND o.account_id <> $1 AND ${COUNTS}) AS taken
       FROM operational.crews w JOIN operational.crew_members m ON m.crew_id = w.id AND m.account_id = $1 WHERE w.status = 'open' ORDER BY m.agreed_at`, [me]);
  return Promise.all(rows.map(async (r) => { const h = await huddle(me, r.id); return { ...card(r as Parameters<typeof card>[0]), backup: r.mine ? 'me' as const : r.taken ? 'other' as const : 'none' as const, next: h && { state: h.state, startsAt: h.startsAt, opener: h.opener } }; }));
}
/** One backup a crew. The database keeps it to one when two offer at the same moment. */
export async function setBackup(me: string, crewId: string, on: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'not_grootman' | 'taken' }> {
  if (!isCrewId(crewId)) return { ok: false, reason: 'not_found' };
  if (on && !(await standsNow(me))) return { ok: false, reason: 'not_grootman' };
  const c = await getPool('operational').connect(); let r;
  try {
    await c.query('BEGIN');
    // F469: one whose place it was and who doesn't count any more gives it up now, not before: until somebody offers, it is still his when he is back
    if (on) await c.query(`UPDATE operational.crew_members o SET backup_since = NULL WHERE o.crew_id = $1 AND o.account_id <> $2 AND o.backup_since IS NOT NULL AND NOT (${COUNTS})
      AND EXISTS (SELECT 1 FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id AND w.status = 'open' WHERE m.crew_id = $1 AND m.account_id = $2)`, [crewId, me]);
    r = await c.query(`UPDATE operational.crew_members m SET backup_since = CASE WHEN $3 THEN COALESCE(m.backup_since, now()) END FROM operational.crews w WHERE w.id = m.crew_id AND w.status = 'open' AND m.crew_id = $1 AND m.account_id = $2 RETURNING 1`, [crewId, me, on]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); if ((e as { code?: string }).code === '23505') return { ok: false, reason: 'taken' }; throw e; } finally { c.release(); }
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await auditEvent(me, on ? 'grootman.crew_backup_on' : 'grootman.crew_backup_off', { crewId });
  return { ok: true };
}
