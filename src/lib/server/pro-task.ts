import { randomUUID } from 'node:crypto';
import cfg from '../../../config/pro-tasks.v0.json';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { getPool } from './db';
import { earn } from './man-power';
import type { MyTask } from './grootman-task';
import { lines, notify } from './notifications';

/**
 * F360 (PR-50) — a professional sets a man in his care one small task. The man takes it or not, and may drop it any time; no reason is asked or kept.
 *  - "In his care": a session of theirs is confirmed and still to come, or was in the last `careDays`. A man who blocked him gets nothing from him.
 *  - The professional hears a yes or a no, and that it is done only if the man says so himself. Only then can he confirm it (Man Power: at most once a day).
 *  - When the care ends the professional sees none of it any more, and an offer the man never answered is gone from his list too.
 * NOT built: a structured activity plan (regulatory adviser first), and somebody else who confirms after a wait (the wait is not decided).
 */
const WHAT = 'pro.task', UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PRO_TASKS = cfg;
const cl = () => getPool('clinical'), op = () => getPool('operational');
interface Row { id: string; man_ref: string; pro_ref: string; kind: string; line_enc: Buffer; on_day: string | null; accepted_at: Date | null; declined_at: Date | null; done_at: Date | null; told_at: Date | null; confirmed_at: Date | null }
const COLS = `id, man_ref::text, pro_ref::text, kind, line_enc, to_char(on_day, 'YYYY-MM-DD') AS on_day, accepted_at, declined_at, done_at, told_at, confirmed_at`;
const kindOf = (id: string) => cfg.kinds.find((k) => k.id === id);
const shown = (r: Row) => ({ id: r.id, kind: kindOf(r.kind)?.name ?? 'Task', line: open(WHAT, r.id, r.line_enc), day: r.on_day });

/** Pairs of a man and a checked professional who are in care now. `$1` is one side's account. */
export const inCare = async (side: 'member_account_id' | 'expert_account_id', id: string) => (await op().query(
  `SELECT m.id::text AS man, m.handle, p.id::text AS pro, p.handle AS by, max(b.starts_at) AS at FROM operational.bookings b
     JOIN operational.accounts m ON m.id = b.member_account_id AND m.deletion_requested_at IS NULL
     JOIN operational.accounts p ON p.id = b.expert_account_id AND p.role = 'expert' AND p.expert_status = 'verified' AND p.deletion_requested_at IS NULL
    WHERE b.${side} = $1 AND b.status = 'confirmed' AND b.not_met_at IS NULL AND b.starts_at > now() - make_interval(days => $2)
      AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks x WHERE (x.blocker_id = m.id AND x.blocked_id = p.id) OR (x.blocker_id = p.id AND x.blocked_id = m.id))
    GROUP BY m.id, p.id ORDER BY max(b.starts_at) DESC, m.id`, [id, cfg.careDays])).rows as { man: string; handle: string; pro: string; by: string; at: Date }[];

// ---- the professional ----
export type Stage = 'sent' | 'yes' | 'no' | 'told' | 'confirmed';
const stage = (r: Row): Stage => (r.confirmed_at ? 'confirmed' : r.told_at ? 'told' : r.accepted_at ? 'yes' : r.declined_at ? 'no' : 'sent');
/** The men in his care, and how many tasks each has from him. No line is opened. */
export async function taskDesk(pro: string): Promise<{ man: string; handle: string; tasks: number; waits: number }[]> {
  const men = await inCare('expert_account_id', pro); if (!men.length) return [];
  const n = new Map((await cl().query(`SELECT man_ref::text AS man, count(*)::int AS tasks, count(*) FILTER (WHERE told_at IS NOT NULL AND confirmed_at IS NULL)::int AS waits FROM clinical.pro_tasks WHERE pro_ref = $1 AND man_ref = ANY($2::uuid[]) GROUP BY man_ref`, [pro, men.map((m) => m.man)])).rows.map((r) => [r.man as string, r as { tasks: number; waits: number }]));
  return men.map((m) => ({ man: m.man, handle: m.handle, tasks: n.get(m.man)?.tasks ?? 0, waits: n.get(m.man)?.waits ?? 0 }));
}
/** One man. Null: he is not in this professional's care, or never was; the page says the same for both. A task he did without saying so still reads as "said yes". */
export async function tasksOf(pro: string, man: string): Promise<{ handle: string; full: boolean; tasks: { id: string; kind: string; line: string; day: string | null; stage: Stage }[] } | null> {
  const him = UUID.test(man) ? (await inCare('expert_account_id', pro)).find((m) => m.man === man.toLowerCase()) : undefined; if (!him) return null;
  const rows = (await cl().query(`SELECT ${COLS} FROM clinical.pro_tasks WHERE pro_ref = $1 AND man_ref = $2 ORDER BY captured_at DESC, id`, [pro, man])).rows as Row[];
  return { handle: him.handle, full: rows.length >= cfg.mostAtOnce, tasks: rows.map((r) => ({ ...shown(r), stage: stage(r) })) };
}
export type ProResult = { ok: true } | { ok: false; reason: 'none' | 'bad' | 'full' | 'changed' };
export async function setProTask(pro: string, man: string, input: { kind: string; line: string; day: string | null }): Promise<ProResult> {
  const line = input.line.replace(/\s+/g, ' ').trim(); if (!kindOf(input.kind) || !line || [...line].length > cfg.maxLetters) return { ok: false, reason: 'bad' };
  const him = UUID.test(man) ? (await inCare('expert_account_id', pro)).find((m) => m.man === man.toLowerCase()) : undefined; if (!him) return { ok: false, reason: 'none' };
  const id = randomUUID(), c = await cl().connect();
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtext('pro-task:' || $1 || $2))`, [pro, him.man]); // two presses at once can't pass the limit
    const had = (await c.query(`SELECT ${COLS} FROM clinical.pro_tasks WHERE pro_ref = $1 AND man_ref = $2`, [pro, him.man])).rows as Row[];
    // the same words again after a lost answer: the same task, not a second one
    const twice = had.some((r) => !r.accepted_at && !r.declined_at && r.kind === input.kind && r.on_day === input.day && open(WHAT, r.id, r.line_enc) === line);
    if (twice || had.length >= cfg.mostAtOnce) { await c.query('ROLLBACK'); return twice ? { ok: true } : { ok: false, reason: 'full' }; }
    await c.query(`INSERT INTO clinical.pro_tasks (id, man_ref, pro_ref, kind, line_enc, on_day) VALUES ($1, $2, $3, $4, $5, $6)`, [id, him.man, pro, input.kind, seal(WHAT, id, line), input.day]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(pro, 'pro_task.set', { taskId: id }); // never the line
  void notify(him.man, 'Mentions', lines.taskSet(him.by), null, 'proTaskSet', pro).catch(() => {}); return { ok: true };
}
const mine = async (pro: string, man: string) => UUID.test(man) && (await inCare('expert_account_id', pro)).find((m) => m.man === man.toLowerCase());
/** Off his list and the man's, whatever its stage. What the man put in his Plans is his and stays. */
export async function removeProTask(pro: string, man: string, id: string): Promise<ProResult> {
  if (!UUID.test(id) || !(await mine(pro, man)) || !(await cl().query('DELETE FROM clinical.pro_tasks WHERE id = $1 AND pro_ref = $2 AND man_ref = $3', [id, pro, man])).rowCount) return { ok: false, reason: 'changed' };
  await auditEvent(pro, 'pro_task.removed', { taskId: id }); return { ok: true };
}
export async function confirmProTask(pro: string, man: string, id: string): Promise<ProResult> {
  const him = UUID.test(id) && (await mine(pro, man));
  if (!him || !(await cl().query('UPDATE clinical.pro_tasks SET confirmed_at = now() WHERE id = $1 AND pro_ref = $2 AND man_ref = $3 AND told_at IS NOT NULL AND confirmed_at IS NULL', [id, pro, man])).rowCount) return { ok: false, reason: 'changed' };
  await auditEvent(pro, 'pro_task.confirmed', { taskId: id });
  await earn(him.man, 'action'); // once a day, only if his Man Power is on; what it did is never told to the professional
  void notify(him.man, 'Mentions', lines.taskConfirmed(him.by), null, 'proTaskConfirmed', pro).catch(() => {}); return { ok: true };
}

// ---- the man ----
/** What he said yes to stays his until he drops it, also after the care ended. An offer stands only while it lasts. */
export async function myProTasks(man: string): Promise<MyTask[]> {
  const rows = (await cl().query(`SELECT ${COLS} FROM clinical.pro_tasks WHERE man_ref = $1 AND declined_at IS NULL ORDER BY captured_at DESC, id`, [man])).rows as Row[]; if (!rows.length) return [];
  const care = new Set((await inCare('member_account_id', man)).map((p) => p.pro)), who = new Map((await op().query('SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[]) AND deletion_requested_at IS NULL', [rows.map((r) => r.pro_ref)])).rows.map((r) => [r.id as string, r.handle as string]));
  return rows.filter((r) => r.accepted_at || care.has(r.pro_ref)).map((r) => ({ ...shown(r), theme: kindOf(r.kind)?.theme ?? 'skills', by: who.get(r.pro_ref) ?? '', from: 'pro', stage: r.confirmed_at ? 'confirmed' : r.told_at ? 'told' : r.done_at ? 'done' : r.accepted_at ? 'yes' : 'offered' }));
}
const FROM = { yes: 'accepted_at IS NULL AND declined_at IS NULL', no: 'accepted_at IS NULL AND declined_at IS NULL', done: 'accepted_at IS NOT NULL AND done_at IS NULL', tell: 'done_at IS NOT NULL AND told_at IS NULL' };
const TO = { yes: 'accepted_at = now()', no: 'declined_at = now()', done: 'done_at = now(), told_at = CASE WHEN $3 THEN now() END', tell: 'told_at = CASE WHEN $3 THEN now() END' };
export async function answerProTask(man: string, id: string, as: keyof typeof TO, tell = false): Promise<ProResult> {
  if (!UUID.test(id) || !(await myProTasks(man)).some((t) => t.id === id)) return { ok: false, reason: 'changed' };
  const told = as === 'tell' || (as === 'done' && tell);
  const r = (await cl().query(`UPDATE clinical.pro_tasks SET ${TO[as]} WHERE id = $1 AND man_ref = $2 AND ${FROM[as]} RETURNING pro_ref::text AS pro`, as === 'done' || as === 'tell' ? [id, man, told] : [id, man])).rows[0];
  if (!r) return { ok: false, reason: 'changed' };
  await auditEvent(man, 'pro_task.answered', {});
  const him = as === 'done' && !told ? undefined : (await inCare('member_account_id', man)).find((p) => p.pro === r.pro); // care over: the professional hears nothing more
  if (him) void notify(him.pro, 'System', as === 'yes' ? lines.taskYes(him.handle) : as === 'no' ? lines.taskNo(him.handle) : lines.taskDone(him.handle), man, 'proTaskAnswer', man).catch(() => {});
  return { ok: true };
}
/** He drops one he had taken: it goes from both lists, and nobody is told. */
export async function dropProTask(man: string, id: string): Promise<ProResult> {
  if (!UUID.test(id) || !(await cl().query('DELETE FROM clinical.pro_tasks WHERE id = $1 AND man_ref = $2 AND accepted_at IS NOT NULL', [id, man])).rowCount) return { ok: false, reason: 'changed' };
  await auditEvent(man, 'pro_task.dropped', {}); return { ok: true };
}

/** s23: his own. A task a professional set never says in the professional's copy that it was done, if the man did not tell him. */
export async function proTasksExport(me: string) {
  const rows = (await cl().query(`SELECT ${COLS} FROM clinical.pro_tasks WHERE $1::uuid IN (man_ref, pro_ref) ORDER BY captured_at, id`, [me])).rows as Row[]; if (!rows.length) return [];
  const who = new Map((await op().query('SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[])', [rows.map((r) => r.pro_ref)])).rows.map((r) => [r.id as string, r.handle as string]));
  // a professional's own copy never names the man: who is in his care is that man's to tell
  return rows.map((r) => { const his = r.man_ref === me, { kind, line, day } = shown(r); return { setBy: his ? (who.get(r.pro_ref) ?? 'a professional who has left') : 'you', kind, line, day, accepted: Boolean(r.accepted_at), declined: Boolean(r.declined_at), done: Boolean(his ? r.done_at : r.told_at), toldHim: Boolean(r.told_at), confirmed: Boolean(r.confirmed_at) }; });
}
/** s24: they go with the man's account, and with the professional's. */
export const forgetProTasks = async (id: string): Promise<void> => { await cl().query('DELETE FROM clinical.pro_tasks WHERE $1::uuid IN (man_ref, pro_ref)', [id]); };
