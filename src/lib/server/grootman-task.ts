import { randomUUID } from 'node:crypto';
import cfg from '../../../config/grootman.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { account, openTo } from './dm';
import { restsNow } from './grootman-break';
import { paused } from './grootman-pause';
import { earn } from './man-power';
import { lines, notify } from './notifications';

/**
 * F157 (GM-47, BM-31) — a grootman sets one of his men a real-life task; the man takes it or not. OPERATIONAL store.
 * The line is free text from one man to another, so it opens nothing the messages keep shut: he must be allowed to write to
 * that man (the earned inbox, blocks). It is only active once the man says yes, and he can drop it any time; no reason is
 * asked or kept. That he finished it reaches his grootman only if he ticks that himself.
 */
export const TASKS = cfg.tasks;
const WHAT = 'grootman.task';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MINE = `t.mentorship_id = m.id AND m.status = 'active'`;
type Row = { id: string; kind: string; line_enc: Buffer; on_day: string | null; accepted: boolean; declined: boolean; done: boolean; told: boolean; confirmed: boolean; by: string; m: string };
const COLS = `t.id, t.kind, t.line_enc, to_char(t.on_day, 'YYYY-MM-DD') AS on_day, t.accepted_at IS NOT NULL AS accepted, t.declined_at IS NOT NULL AS declined,
  t.done_at IS NOT NULL AS done, t.told_at IS NOT NULL AS told, t.confirmed_at IS NOT NULL AS confirmed`;
const kindOf = (id: string) => TASKS.kinds.find((k) => k.id === id);
const shown = (r: Row) => ({ id: r.id, kind: kindOf(r.kind)?.name ?? 'Task', line: open(WHAT, r.id, r.line_enc), day: r.on_day });

export interface SetTask { id: string; kind: string; line: string; day: string | null; stage: 'sent' | 'yes' | 'no' | 'told' | 'confirmed' }
/** `open`: may he set one now? It never says which of them can't write, or why. */
export interface TaskView { handle: string; open: 'yes' | 'break' | 'no_messages' | 'full'; tasks: SetTask[] }
const manOf = async (grootman: string, mentorshipId: string): Promise<{ id: string; handle: string } | null> => (UUID.test(mentorshipId) ? (await getPool('operational').query(
  `SELECT a.id, a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id
    WHERE m.id = $1 AND m.grootman_id = $2 AND m.status = 'active' AND a.deletion_requested_at IS NULL AND NOT ${paused('m.grootman_id')}`, [mentorshipId, grootman])).rows[0] ?? null : null);
async function gate(grootman: string, man: string): Promise<'yes' | 'break' | 'no_messages'> {
  const him = await account('id', man);
  if (!him || !(await openTo(grootman, him)).ok) return 'no_messages';
  return (await restsNow(grootman)) ? 'break' : 'yes';
}

/** The grootman's page: what he set this man. A task the man finished without telling him still reads as "said yes". */
export async function tasksFor(grootman: string, mentorshipId: string): Promise<TaskView | null> {
  const man = await manOf(grootman, mentorshipId);
  if (!man) return null;
  const { rows } = await getPool('operational').query<Row>(`SELECT ${COLS} FROM operational.grootman_tasks t JOIN operational.mentorship m ON ${MINE} WHERE m.id = $1 AND m.grootman_id = $2 ORDER BY t.captured_at DESC`, [mentorshipId, grootman]);
  const can = await gate(grootman, man.id);
  return { handle: man.handle, open: can === 'yes' && rows.length >= TASKS.mostAtOnce ? 'full' : can,
    tasks: rows.map((r) => ({ ...shown(r), stage: r.confirmed ? 'confirmed' : r.told ? 'told' : r.accepted ? 'yes' : r.declined ? 'no' : 'sent' })) };
}

export type Result = { ok: true } | { ok: false; reason: 'not_yours' | 'closed' | 'full' | 'bad' | 'changed' };
/** `ref`: the page's own number for this press (F500). The same press again is the same task, and he is told of it once. */
export async function setTask(grootman: string, mentorshipId: string, input: { kind: string; line: string; day: string | null }, ref: string = randomUUID()): Promise<Result> {
  const line = input.line.replace(/\s+/g, ' ').trim();
  if (!kindOf(input.kind) || !line || [...line].length > TASKS.mostLetters) return { ok: false, reason: 'bad' };
  const man = await manOf(grootman, mentorshipId);
  if (!man) return { ok: false, reason: 'not_yours' };
  if ((await gate(grootman, man.id)) !== 'yes') return { ok: false, reason: 'closed' };
  const id = ref, client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    // the pair is held, so two taps at once can't pass the limit and a pair that ends meanwhile gets no task
    const still = await client.query(`SELECT 1 FROM operational.mentorship WHERE id = $1 AND grootman_id = $2 AND status = 'active' FOR UPDATE`, [mentorshipId, grootman]);
    const there = still.rowCount ? (await client.query<Row & { m: string }>(`SELECT ${COLS}, t.mentorship_id AS m FROM operational.grootman_tasks t WHERE t.id = $1`, [id])).rows[0] : undefined;
    if (there) { await client.query('ROLLBACK'); return there.m === mentorshipId && there.kind === input.kind && open(WHAT, id, there.line_enc) === line ? { ok: true } : { ok: false, reason: 'changed' }; }
    const has = still.rowCount ? (await client.query('SELECT count(*)::int AS n FROM operational.grootman_tasks WHERE mentorship_id = $1', [mentorshipId])).rows[0].n as number : 0;
    if (!still.rowCount || has >= TASKS.mostAtOnce) { await client.query('ROLLBACK'); return { ok: false, reason: still.rowCount ? 'full' : 'not_yours' }; }
    await client.query('INSERT INTO operational.grootman_tasks (id, mentorship_id, kind, line_enc, on_day) VALUES ($1, $2, $3, $4, $5)', [id, mentorshipId, input.kind, seal(WHAT, id, line), input.day]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(grootman, 'grootman.task_set', {});
  const me = await account('id', grootman);
  if (me) void notify(man.id, 'Mentions', lines.taskSet(me.handle), null, 'taskSet', grootman).catch(() => {});
  return { ok: true };
}
/** F500: the same press again, its first answer lost, is not a change: it is as he asked, and nobody is told twice. */
const already = async (where: string, values: unknown[]): Promise<Result> => ((await getPool('operational').query(`SELECT 1 FROM operational.grootman_tasks t JOIN operational.mentorship m ON ${MINE} WHERE t.id = $1 AND ${where}`, values)).rowCount ? { ok: true } : { ok: false, reason: 'changed' });
/** Off his list and the man's, whatever its stage. What the man put in his Plans is his and stays. */
export async function removeTask(grootman: string, mentorshipId: string, id: string): Promise<Result> {
  const r = await getPool('operational').query(`DELETE FROM operational.grootman_tasks t USING operational.mentorship m WHERE ${MINE} AND t.id = $1 AND m.id = $2 AND m.grootman_id = $3 AND NOT ${paused('$3::uuid')}`, [id, mentorshipId, grootman]);
  if (r.rowCount) await auditEvent(grootman, 'grootman.task_removed', {});
  return r.rowCount ? { ok: true } : { ok: false, reason: 'changed' };
}
/** BM-32, his part: only a task the man chose to tell him about can be confirmed. */
export async function confirmTask(grootman: string, mentorshipId: string, id: string): Promise<Result> {
  const r = await getPool('operational').query(`UPDATE operational.grootman_tasks t SET confirmed_at = now() FROM operational.mentorship m
    WHERE ${MINE} AND t.id = $1 AND m.id = $2 AND m.grootman_id = $3 AND t.told_at IS NOT NULL AND t.confirmed_at IS NULL AND NOT ${paused('$3::uuid')} RETURNING m.member_id`, [id, mentorshipId, grootman]);
  if (!r.rowCount) return already(`m.id = $2 AND m.grootman_id = $3 AND t.confirmed_at IS NOT NULL AND NOT ${paused('$3::uuid')}`, [id, mentorshipId, grootman]);
  await auditEvent(grootman, 'grootman.task_confirmed', {});
  await earn(r.rows[0].member_id, 'action'); // F256 (operator, 25 Oct): once a day, only if his is on; what it did is never told to his grootman
  const me = await account('id', grootman);
  if (me) void notify(r.rows[0].member_id, 'Mentions', lines.taskConfirmed(me.handle), null, 'taskConfirmed', grootman).catch(() => {});
  return { ok: true };
}

/** BM-32: what his men told him is done and he has not confirmed, the oldest first. A paused role sees none. */
export async function toConfirm(grootman: string): Promise<{ id: string; mentorshipId: string; handle: string; kind: string; line: string }[]> {
  const { rows } = await getPool('operational').query<Row>(`SELECT ${COLS}, a.handle AS by, m.id AS m FROM operational.grootman_tasks t JOIN operational.mentorship m ON ${MINE} JOIN operational.accounts a ON a.id = m.member_id
    WHERE m.grootman_id = $1 AND t.told_at IS NOT NULL AND t.confirmed_at IS NULL AND a.deletion_requested_at IS NULL AND NOT ${paused('m.grootman_id')} ORDER BY t.told_at LIMIT 50`, [grootman]);
  return rows.map((r) => { const { id, kind, line } = shown(r); return { id, mentorshipId: r.m, handle: r.by, kind, line }; });
}

export interface MyTask { id: string; kind: string; theme: string; line: string; day: string | null; by: string; /** F360: a professional of his set it, not his grootman */ from?: 'pro'; stage: 'offered' | 'yes' | 'done' | 'told' | 'confirmed' }
/** The man's page. What he passed on is not shown to him again. */
export async function myTasks(man: string): Promise<MyTask[]> {
  const { rows } = await getPool('operational').query<Row>(`SELECT ${COLS}, g.handle AS by FROM operational.grootman_tasks t JOIN operational.mentorship m ON ${MINE} JOIN operational.accounts g ON g.id = m.grootman_id
    WHERE m.member_id = $1 AND t.declined_at IS NULL ORDER BY t.captured_at DESC`, [man]);
  return rows.map((r) => ({ ...shown(r), theme: kindOf(r.kind)?.theme ?? 'skills', by: r.by, stage: r.confirmed ? 'confirmed' : r.told ? 'told' : r.done ? 'done' : r.accepted ? 'yes' : 'offered' }));
}
const FROM = { yes: `t.accepted_at IS NULL AND t.declined_at IS NULL`, no: `t.accepted_at IS NULL AND t.declined_at IS NULL`, done: `t.accepted_at IS NOT NULL AND t.done_at IS NULL`, tell: `t.done_at IS NOT NULL AND t.told_at IS NULL` };
const IS = { yes: 't.accepted_at IS NOT NULL AND t.done_at IS NULL', no: 't.declined_at IS NOT NULL', done: 't.done_at IS NOT NULL AND (t.told_at IS NOT NULL OR NOT $3::boolean)', tell: 't.told_at IS NOT NULL' };
const TO = { yes: 'accepted_at = now()', no: 'declined_at = now()', done: 'done_at = now(), told_at = CASE WHEN $3 THEN now() END', tell: 'told_at = CASE WHEN $3 THEN now() END' };
/** His answer. His grootman hears a yes or a no without a reason, and that it is done only if he says so (`tell`). */
export async function answerTask(man: string, id: string, as: keyof typeof TO, tell = false): Promise<Result> {
  if (!UUID.test(id)) return { ok: false, reason: 'changed' };
  const told = as === 'tell' || (as === 'done' && tell);
  const r = await getPool('operational').query(`UPDATE operational.grootman_tasks t SET ${TO[as]} FROM operational.mentorship m
    WHERE ${MINE} AND t.id = $1 AND m.member_id = $2 AND ${FROM[as]} RETURNING m.grootman_id, m.id`, as === 'done' || as === 'tell' ? [id, man, told] : [id, man]);
  if (!r.rowCount) return already(`m.member_id = $2 AND ${IS[as]}`, as === 'done' ? [id, man, told] : [id, man]);
  await auditEvent(man, 'grootman.task_answered', {});
  const me = as === 'done' && !told ? null : await account('id', man);
  if (me) void notify(r.rows[0].grootman_id, 'Mentions', as === 'yes' ? lines.taskYes(me.handle) : as === 'no' ? lines.taskNo(me.handle) : lines.taskDone(me.handle), r.rows[0].id, 'taskAnswer', man).catch(() => {});
  return { ok: true };
}
/** He drops one he had taken: it goes from both lists, and nobody is told. */
export async function dropTask(man: string, id: string): Promise<Result> {
  const r = UUID.test(id) ? await getPool('operational').query(`DELETE FROM operational.grootman_tasks t USING operational.mentorship m WHERE ${MINE} AND t.id = $1 AND m.member_id = $2 AND t.accepted_at IS NOT NULL`, [id, man]) : null;
  if (r?.rowCount) await auditEvent(man, 'grootman.task_dropped', {});
  return r?.rowCount ? { ok: true } : { ok: false, reason: 'changed' };
}

/** Every few minutes (hooks.server.ts): the tasks of a pair that has ended go. Until then no page shows them. */
export const sweepTasks = async (): Promise<number> => (await getPool('operational').query(`DELETE FROM operational.grootman_tasks t USING operational.mentorship m WHERE m.id = t.mentorship_id AND m.status <> 'active'`)).rowCount ?? 0;

/** for his copy of his data (s23). A task he set never says there that the man finished it, if the man did not tell him. */
export async function tasksExport(me: string) {
  const { rows } = await getPool('operational').query<Row & { mine: boolean }>(`SELECT ${COLS}, a.handle AS by, m.grootman_id = $1 AS mine FROM operational.grootman_tasks t JOIN operational.mentorship m ON m.id = t.mentorship_id
    JOIN operational.accounts a ON a.id = CASE WHEN m.grootman_id = $1 THEN m.member_id ELSE m.grootman_id END WHERE $1::uuid IN (m.member_id, m.grootman_id) ORDER BY t.captured_at`, [me]);
  return rows.map((r) => { const { kind, line, day } = shown(r); return { setBy: r.mine ? 'you' : r.by, with: r.by, kind, line, day, accepted: r.accepted, declined: r.declined, done: r.mine ? r.told : r.done, toldGrootman: r.told, confirmed: r.confirmed }; });
}
