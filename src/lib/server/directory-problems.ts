import type { What } from '$lib/directory-problem-says';
import { auditEvent } from './audit';
import { getPool } from './db';

/** L838 (HP-32) — "Report a problem with this entry". It never asks who he is and has no box to write in: nobody answers it. An admin checks each one; the directory only changes through tools/directory-verify.mjs. */
export const MOST_AN_HOUR = 10, MOST_HOW = 300; // stand-ins, for the operator
type Me = { accountId: string; role: string };
export type Outcome = 'right' | 'fix';
export interface Problem { id: string; entryId: string; entryName: string; what: What; times: number; first: string; last: string; outcome: Outcome | null; how: string }
const op = () => getPool('operational'), UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;

export async function reportProblem(entry: { id: string; organisation: string }, what: What): Promise<void> {
  await op().query(`INSERT INTO operational.directory_problems (entry_id, entry_name, what) VALUES ($1, $2, $3)
    ON CONFLICT (entry_id, what) WHERE outcome IS NULL DO UPDATE SET times = directory_problems.times + 1, last_at = now()`, [entry.id, entry.organisation.slice(0, 300), what]);
}
export const problemsWaiting = async (): Promise<number> => (await op().query('SELECT count(*)::int AS n FROM operational.directory_problems WHERE outcome IS NULL')).rows[0].n;
const TO_FIX = `outcome = 'fix' AND corrected_at IS NULL`;
/** checked and wrong, and nobody has said yet that the correction is in */
export const problemsToFix = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM operational.directory_problems WHERE ${TO_FIX}`)).rows[0].n;
export async function problemsFor(me: Me): Promise<{ open: Problem[]; toFix: Problem[]; done: Problem[] }> {
  if (!(await isAdmin(me))) throw new Error('forbidden');
  const COLS = 'id, entry_id, entry_name, what, times, captured_at, last_at, outcome, checked_how';
  const [open, toFix, done] = await Promise.all([op().query(`SELECT ${COLS} FROM operational.directory_problems WHERE outcome IS NULL ORDER BY captured_at LIMIT 200`), op().query(`SELECT ${COLS} FROM operational.directory_problems WHERE ${TO_FIX} ORDER BY checked_at LIMIT 200`), op().query(`SELECT ${COLS} FROM operational.directory_problems WHERE outcome IS NOT NULL AND NOT (${TO_FIX}) ORDER BY COALESCE(corrected_at, checked_at) DESC LIMIT 30`)]);
  type Row = { id: string; entry_id: string; entry_name: string; what: What; times: number; captured_at: Date; last_at: Date; outcome: Outcome | null; checked_how: string };
  const shape = (r: Row): Problem => ({ id: r.id, entryId: r.entry_id, entryName: r.entry_name, what: r.what, times: r.times, first: r.captured_at.toISOString(), last: r.last_at.toISOString(), outcome: r.outcome, how: r.checked_how });
  return { open: open.rows.map(shape), toFix: toFix.rows.map(shape), done: done.rows.map(shape) };
}
/** `times`: how many reports he saw. One that came in while he checked keeps it open. */
export async function closeProblem(me: Me, id: string, times: number, outcome: Outcome, how: string): Promise<'ok' | 'forbidden' | 'no_how' | 'too_long' | 'moved'> {
  const h = how.replace(/\s+/g, ' ').trim(); if (!(await isAdmin(me))) return 'forbidden'; if (!h) return 'no_how'; if (h.length > MOST_HOW) return 'too_long';
  if (!UUID.test(id) || !(await op().query('UPDATE operational.directory_problems SET outcome = $3, checked_how = $4, checked_by = $5, checked_at = now() WHERE id = $1 AND times = $2 AND outcome IS NULL', [id, times, outcome, h, me.accountId])).rowCount) return 'moved';
  await auditEvent(me.accountId, 'directory.problem_checked', { problem: id, outcome }); return 'ok';
}
/** The correction is in the directory. His word only: this changes no entry. */
export async function markCorrected(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id) || !(await op().query(`UPDATE operational.directory_problems SET corrected_at = now(), corrected_by = $2 WHERE id = $1 AND ${TO_FIX}`, [id, me.accountId])).rowCount) return false;
  await auditEvent(me.accountId, 'directory.corrected', { problem: id }); return true;
}
