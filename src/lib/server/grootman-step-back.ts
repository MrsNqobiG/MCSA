import cfg from '../../../config/grootman.v0.json';
import { eachInTurn } from './run-once';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { recordStaffRead } from './staff-read';
import { decryptField, encryptField } from './crypto';
import { paused } from './grootman-pause';

/**
 * F151 (GM-35, GM-32) — a grootman steps back for good. OPERATIONAL store. One tap, then an undo window. Until it ends his men
 * see nothing; the team does, so nobody is left without someone to ask. From the first tap no new man is suggested to him. When
 * the window ends the pairings end, each man is told and can ask for another. A row that is there means he has stepped back;
 * undoing, or coming back later, takes the row away (the audit log keeps the event).
 */
export const UNDO_HOURS = cfg.stepBackUndoHours;
/** SQL: this account has stepped back, or is about to @param id an SQL expression, never a value */
export const stepsBack = (id: string) => `EXISTS (SELECT 1 FROM operational.grootman_step_backs s WHERE s.grootman_id = ${id})`;

export interface StepBack { on: string; done: boolean; ended: boolean }
export async function steppingBack(grootmanId: string): Promise<StepBack | null> {
  const r = (await getPool('operational').query('SELECT takes_effect_at, done_at, ended_at FROM operational.grootman_step_backs WHERE grootman_id = $1', [grootmanId])).rows[0];
  return r ? { on: r.takes_effect_at.toISOString(), done: !!r.done_at, ended: !!r.ended_at } : null;
}
/** has he ever walked with a man here? */
export const wasGrootman = async (id: string): Promise<boolean> => !!(await getPool('operational').query('SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 LIMIT 1', [id])).rowCount;

/** One tap. The men he was only asked about go back in the line at once. False: he is no grootman, or has stepped back already. */
export async function stepBack(grootmanId: string, source: 'app' | 'deletion' = 'app'): Promise<boolean> {
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('grootman-match'))`); // the same turn as matching: nobody is given to him while he goes
    const r = await c.query(
      `INSERT INTO operational.grootman_step_backs (grootman_id, takes_effect_at, source) SELECT $1, now() + make_interval(hours => $2), $3
        WHERE EXISTS (SELECT 1 FROM operational.mentorship WHERE grootman_id = $1) ON CONFLICT DO NOTHING`, [grootmanId, UNDO_HOURS, source]);
    const men = r.rowCount ? (await c.query(
      `UPDATE operational.grootman_matches x SET closed_at = now() FROM operational.grootman_asks k WHERE k.id = x.ask_id AND x.grootman_id = $1 AND x.closed_at IS NULL RETURNING k.member_id`, [grootmanId])).rows : [];
    await c.query('COMMIT');
    if (!r.rowCount) return false;
    await auditEvent(grootmanId, 'grootman.step_back', {});
    for (const m of men) void notify(m.member_id, 'Mentions', lines.grootStillLooking(), null, 'grootStillLooking').catch(() => {});
    return true;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

/** Undo (his men stay his), or come back after it was done (he starts with nobody). False: he had not stepped back, or a person ended his role. */
export async function stepIn(grootmanId: string): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.grootman_step_backs WHERE grootman_id = $1 AND ended_at IS NULL', [grootmanId]);
  if (r.rowCount) await auditEvent(grootmanId, 'grootman.step_back_undone', {});
  return !!r.rowCount;
}

/** F462: he kept his account, and stepping back came only from asking to delete it. In time, it is undone; after the window it is not. */
export async function stayAfterAll(grootmanId: string): Promise<void> {
  const r = await getPool('operational').query(`DELETE FROM operational.grootman_step_backs WHERE grootman_id = $1 AND source = 'deletion' AND done_at IS NULL AND ended_at IS NULL`, [grootmanId]);
  if (r.rowCount) await auditEvent(grootmanId, 'grootman.step_back_undone', {});
}

/** Every few minutes (hooks.server.ts): the ones whose window has ended. Each once, however many servers run it. */
export async function finishStepBacks(): Promise<number> {
  const op = getPool('operational');
  // F462: he asked for his account to be deleted and the second step never came through
  const leaving = (await op.query(`SELECT a.id FROM operational.accounts a WHERE a.deletion_requested_at IS NOT NULL AND NOT ${stepsBack('a.id')}
    AND EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active') LIMIT 100`)).rows as { id: string }[];
  let done = 0;
  const due = (await op.query('SELECT grootman_id FROM operational.grootman_step_backs WHERE done_at IS NULL AND takes_effect_at <= now() LIMIT 100')).rows as { grootman_id: string }[];
  const finish = async ({ grootman_id: g }: { grootman_id: string }) => {
    // one statement: an undo that lands first leaves no row to finish, so nothing ends
    const r = await op.query(
      `WITH now_done AS (UPDATE operational.grootman_step_backs SET done_at = now() WHERE grootman_id = $1 AND done_at IS NULL AND takes_effect_at <= now() RETURNING grootman_id),
            over AS (UPDATE operational.mentorship m SET status = 'ended' FROM now_done d WHERE m.grootman_id = d.grootman_id AND m.status = 'active' RETURNING m.member_id),
            rest AS (UPDATE operational.grootman_breaks b SET ended_at = now() FROM now_done d WHERE b.grootman_id = d.grootman_id AND b.ended_at IS NULL)
       SELECT a.handle, (SELECT array_agg(member_id) FROM over) AS men FROM now_done d JOIN operational.accounts a ON a.id = d.grootman_id`, [g]);
    if (!r.rowCount) return;
    done++;
    // from nobody: a mute must not hide that it is over
    for (const m of (r.rows[0].men ?? []) as string[]) void notify(m, 'Mentions', lines.grootStepped(r.rows[0].handle), null, 'grootStepped').catch(() => {});
  };
  await eachInTurn([() => eachInTurn(leaving, (x) => stepBack(x.id, 'deletion')), () => eachInTurn(due, finish)], (part) => part());
  return done;
}

/** For an admin: who is stepping back, when, and which men that leaves, so they can be looked after first. */
export async function leavingGrootmen(admin: { accountId: string; role: string }): Promise<{ grootman: string; on: string; men: string[] }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.grootman_id, g.handle, s.takes_effect_at, array_agg(a.handle ORDER BY a.handle) AS men, array_agg(a.id) AS ids
       FROM operational.grootman_step_backs s JOIN operational.accounts g ON g.id = s.grootman_id
       JOIN operational.mentorship m ON m.grootman_id = s.grootman_id AND m.status = 'active' JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL
      WHERE s.done_at IS NULL GROUP BY s.grootman_id, g.handle, s.takes_effect_at ORDER BY s.takes_effect_at LIMIT 100`);
  await recordStaffRead(admin, rows.flatMap((r) => [r.grootman_id, ...r.ids]), 'grootman_leaving');
  return rows.map((r) => ({ grootman: r.handle, on: r.takes_effect_at.toISOString(), men: r.men }));
}

/**
 * GM-44 (F162): after a report, a person ends his whole role, with a note. Only while a report about him is open, and never by the man it is
 * about. At once, with no window: his pairings end, his men are told it is not about them and never why, and the offers with him in them close.
 */
export async function endRole(admin: { accountId: string }, handle: string, note: string): Promise<boolean> {
  if (!note.trim()) return false;
  const c = await getPool('operational').connect();
  let g: string, men: string[], looking: string[];
  try {
    await c.query('BEGIN');
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('grootman-match'))`);
    const r = await c.query(
      `INSERT INTO operational.grootman_step_backs (grootman_id, takes_effect_at, done_at, ended_at, ended_by, ended_note_enc, source)
       SELECT a.id, now(), now(), now(), $2, $3, 'staff' FROM operational.accounts a
        WHERE a.handle = $1 AND a.id <> $2 AND ${paused('a.id')} AND EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id)
       ON CONFLICT (grootman_id) DO UPDATE SET done_at = COALESCE(grootman_step_backs.done_at, now()), ended_at = now(), ended_by = $2, ended_note_enc = $3
        WHERE grootman_step_backs.ended_at IS NULL
       RETURNING grootman_id`, [handle, admin.accountId, encryptField(note.trim())]);
    if (!r.rowCount) { await c.query('ROLLBACK'); return false; }
    g = r.rows[0].grootman_id;
    men = (await c.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1 AND status = 'active' RETURNING member_id`, [g])).rows.map((x) => x.member_id);
    await c.query('UPDATE operational.grootman_breaks SET ended_at = now() WHERE grootman_id = $1 AND ended_at IS NULL', [g]);
    looking = (await c.query(`UPDATE operational.grootman_matches x SET closed_at = now() FROM operational.grootman_asks k WHERE k.id = x.ask_id AND x.grootman_id = $1 AND x.closed_at IS NULL RETURNING k.member_id`, [g])).rows.map((x) => x.member_id);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(admin.accountId, 'grootman.role_ended', { grootmanId: g }); // never the note
  void notify(g, 'System', lines.grootRoleEnded(), null, 'grootRoleEnded').catch(() => {});
  for (const m of men) void notify(m, 'System', lines.grootOver(handle), null, 'grootOver').catch(() => {});
  for (const m of looking) void notify(m, 'Mentions', lines.grootStillLooking(), null, 'grootStillLooking').catch(() => {});
  return true;
}
/** An admin gives the role back: he starts with nobody. Never the man himself. */
export async function giveRoleBack(admin: { accountId: string }, handle: string): Promise<boolean> {
  const r = await getPool('operational').query(
    'DELETE FROM operational.grootman_step_backs s USING operational.accounts a WHERE a.id = s.grootman_id AND a.handle = $1 AND a.id <> $2 AND s.ended_at IS NOT NULL RETURNING s.grootman_id', [handle, admin.accountId]);
  if (!r.rowCount) return false;
  await auditEvent(admin.accountId, 'grootman.role_given_back', { grootmanId: r.rows[0].grootman_id });
  void notify(r.rows[0].grootman_id, 'System', lines.grootOpenAgain(), null, 'grootOpenAgain').catch(() => {});
  return true;
}
/** Those who wait for a second look first, so newer endings never push one off the page. */
export const ENDED_PAGE = 20;
export async function endedRoles(admin: { accountId: string; role: string }, most = ENDED_PAGE): Promise<{ grootman: string; on: string; by: string | null; note: string }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.grootman_id, g.handle, s.ended_at, s.ended_note_enc, b.handle AS by FROM operational.grootman_step_backs s JOIN operational.accounts g ON g.id = s.grootman_id AND g.deletion_requested_at IS NULL
       LEFT JOIN operational.accounts b ON b.id = s.ended_by WHERE s.ended_at IS NOT NULL
      ORDER BY EXISTS (SELECT 1 FROM operational.grootman_looks l WHERE l.grootman_id = s.grootman_id AND l.ended_at = s.ended_at AND l.outcome IS NULL) DESC, s.ended_at DESC, s.grootman_id LIMIT $1`, [most]);
  await recordStaffRead(admin, rows.map((r) => r.grootman_id), 'grootman_away');
  return rows.map((r) => ({ grootman: r.handle, on: r.ended_at.toISOString(), by: r.by, note: decryptField(r.ended_note_enc) }));
}
/** his own data copy: that it ended, when, and what was written about it */
export async function roleEndedExport(me: string): Promise<{ on: string; note: string } | null> {
  const r = (await getPool('operational').query('SELECT ended_at, ended_note_enc FROM operational.grootman_step_backs WHERE grootman_id = $1 AND ended_at IS NOT NULL', [me])).rows[0];
  return r ? { on: r.ended_at.toISOString(), note: decryptField(r.ended_note_enc) } : null;
}
