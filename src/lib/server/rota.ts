import cfg from '../../../config/rota.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';

/**
 * N66 (F238) — the plan of who is on duty when. An admin puts somebody on it; he says yes or no himself. It changes nothing about who is
 * alerted: that is still each professional's own "on call". Staff names and times only.
 */
export type Duty = 'first' | 'backup' | 'moderator';
type Me = { accountId: string; role: string };
export const DUTIES: Duty[] = ['first', 'backup', 'moderator'], NEEDS = cfg.needs as Record<Duty, number>, LONGEST = cfg.longestHours, AHEAD_DAYS = 60;
const HOUR = 3_600_000, SAST = 2 * HOUR; // South Africa keeps one time all year
export interface Shift { id: string; who: string; duty: Duty; from: string; to: string; answer: 'yes' | 'no' | null }
export interface Gap { from: string; to: string; short: number }
const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
/** may he do this duty today? */
export const FIT = `a.deletion_requested_at IS NULL AND CASE WHEN $2 = 'moderator' THEN a.role IN ('moderator', 'admin') ELSE a.role = 'expert' AND a.expert_status = 'verified' END`;
const row = (r: Record<string, any>): Shift => ({ id: r.id, who: r.handle, duty: r.duty, from: r.starts_at.toISOString(), to: r.ends_at.toISOString(), answer: r.answer });

/** the Monday (00:00 in South Africa) of the week `day` (YYYY-MM-DD) falls in; this week when it is not a day */
export function mondayOf(day: string | null, now = new Date()): Date {
  const t = /^\d{4}-\d\d-\d\d$/.test(day ?? '') ? Date.parse(day + 'T00:00:00Z') : NaN, d = new Date(Number.isNaN(t) ? Math.floor((now.getTime() + SAST) / (24 * HOUR)) * 24 * HOUR : t);
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 24 * HOUR - SAST);
}
/** The hours with fewer people than needed. A "no" does not count; somebody who has not answered yet does, and the page says how many those are. */
export function gaps(shifts: { from: string; to: string; answer: 'yes' | 'no' | null }[], need: number, from: Date, to: Date): Gap[] {
  const on = shifts.filter((s) => s.answer !== 'no').map((s) => [Date.parse(s.from), Date.parse(s.to)]), a = from.getTime(), z = to.getTime();
  const cuts = [...new Set([a, z, ...on.flat().filter((t) => t > a && t < z)])].sort((x, y) => x - y), out: { a: number; z: number; short: number }[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const short = need - on.filter(([f, t]) => f <= cuts[i] && t >= cuts[i + 1]).length, last = out[out.length - 1];
    if (short <= 0) continue;
    if (last && last.z === cuts[i] && last.short === short) last.z = cuts[i + 1]; else out.push({ a: cuts[i], z: cuts[i + 1], short });
  }
  return out.map((g) => ({ from: new Date(g.a).toISOString(), to: new Date(g.z).toISOString(), short: g.short }));
}

export async function week(me: Me, start: Date): Promise<{ shifts: Shift[]; gaps: Record<Duty, Gap[]> }> {
  admin(me); const end = new Date(start.getTime() + 7 * 24 * HOUR), now = new Date(Math.floor(Date.now() / HOUR) * HOUR), from = now > start ? now : start; // hours that are over can't be filled
  const shifts = (await getPool('operational').query(`SELECT s.*, a.handle FROM operational.rota_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.taken_off_at IS NULL AND a.deletion_requested_at IS NULL AND s.starts_at < $2 AND s.ends_at > $1 ORDER BY s.starts_at, s.duty, lower(a.handle)`, [start, end])).rows.map(row);
  return { shifts, gaps: Object.fromEntries(DUTIES.map((d) => [d, from < end ? gaps(shifts.filter((s) => s.duty === d), NEEDS[d], from, end) : []])) as Record<Duty, Gap[]> };
}
/** who can be put on it: professionals who are checked, and moderators and admins */
export async function whoCan(): Promise<{ handle: string; expert: boolean }[]> {
  return (await getPool('operational').query(`SELECT handle, role = 'expert' AS expert FROM operational.accounts WHERE deletion_requested_at IS NULL AND ((role = 'expert' AND expert_status = 'verified') OR role IN ('moderator', 'admin')) ORDER BY role = 'expert' DESC, lower(handle) LIMIT 300`)).rows;
}
export type Put = 'ok' | 'not_fit' | 'bad_time' | 'busy';
export async function putOn(me: Me, handle: string, duty: Duty, from: Date, hours: number): Promise<Put> {
  admin(me); const t = from.getTime();
  if (Number.isNaN(t) || !Number.isInteger(hours) || hours < 1 || hours > LONGEST || t + hours * HOUR <= Date.now() || t > Date.now() + AHEAD_DAYS * 24 * HOUR) return 'bad_time';
  const to = new Date(t + hours * HOUR), c = await getPool('operational').connect(); let id = '', who = '';
  try {
    await c.query('BEGIN');
    who = (await c.query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND ${FIT} FOR UPDATE`, [handle, duty])).rows[0]?.id; // one plan for him at a time
    if (!who) { await c.query('ROLLBACK'); return 'not_fit'; }
    if ((await c.query(`SELECT 1 FROM operational.rota_shifts WHERE account_id = $1 AND taken_off_at IS NULL AND answer IS DISTINCT FROM 'no' AND starts_at < $3 AND ends_at > $2`, [who, from, to])).rowCount) { await c.query('ROLLBACK'); return 'busy'; }
    id = (await c.query('INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, put_by) VALUES ($1, $2, $3, $4, $5) RETURNING id', [who, duty, from, to, me.accountId])).rows[0].id; await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'rota.put_on', { shift: id, duty }); if (who !== me.accountId) void notify(who, 'System', lines.rotaAsked(), null, 'rotaAsked').catch(() => {});
  return 'ok';
}
export async function takeOff(me: Me, id: string): Promise<boolean> {
  admin(me); const r = (await getPool('operational').query('UPDATE operational.rota_shifts SET taken_off_at = now() WHERE id = $1 AND taken_off_at IS NULL AND ends_at > now() RETURNING account_id, answer, (SELECT w.taken_by FROM operational.rota_swaps w WHERE w.shift_id = rota_shifts.id AND w.ended_at IS NULL) AS taker', [id])).rows[0]; if (!r) return false;
  await auditEvent(me.accountId, 'rota.taken_off', { shift: id }); if (r.account_id !== me.accountId && r.answer !== 'no') void notify(r.account_id, 'System', lines.rotaOff(), null, 'rotaOff').catch(() => {}); // he said no himself: nothing new to him
  if (r.taker && r.taker !== me.accountId) void notify(r.taker, 'System', lines.rotaSwapGone(), null, 'rotaSwapGone').catch(() => {}); // F473: the colleague who would take it
  return true;
}
/** his own shifts that are not over */
export async function myRota(me: string): Promise<Shift[]> { return (await getPool('operational').query(`SELECT s.*, a.handle FROM operational.rota_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.account_id = $1 AND s.taken_off_at IS NULL AND s.ends_at > now() ORDER BY s.starts_at LIMIT 100`, [me])).rows.map(row); }
/** He may change his mind until it starts. A "yes" that would put him in two places is refused. */
export async function answerRota(me: string, id: string, yes: boolean): Promise<'ok' | 'gone' | 'busy'> {
  const c = await getPool('operational').connect(); let by: string | null = null;
  try {
    await c.query('BEGIN'); await c.query('SELECT 1 FROM operational.accounts WHERE id = $1 FOR UPDATE', [me]);
    const s = (await c.query('SELECT * FROM operational.rota_shifts WHERE id = $1 AND account_id = $2 AND taken_off_at IS NULL AND starts_at > now()', [id, me])).rows[0]; if (!s) { await c.query('ROLLBACK'); return 'gone'; }
    if (s.answer === (yes ? 'yes' : 'no')) { await c.query('ROLLBACK'); return 'ok'; }
    if (yes && (await c.query(`SELECT 1 FROM operational.rota_shifts WHERE account_id = $1 AND id <> $2 AND taken_off_at IS NULL AND answer IS DISTINCT FROM 'no' AND starts_at < $4 AND ends_at > $3`, [me, id, s.starts_at, s.ends_at])).rowCount) { await c.query('ROLLBACK'); return 'busy'; }
    await c.query('UPDATE operational.rota_shifts SET answer = $2, answered_at = now() WHERE id = $1', [id, yes ? 'yes' : 'no']); by = s.put_by; await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me, 'rota.answered', { shift: id, answer: yes ? 'yes' : 'no' }); if (!yes && by && by !== me) void notify(by, 'System', lines.rotaNo(), null, 'rotaNo').catch(() => {});
  return 'ok';
}
/** shifts somebody said no to, still on the plan: an admin finds somebody else and takes them off */
export const rotaNos = async (): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.rota_shifts WHERE taken_off_at IS NULL AND answer = 'no' AND ends_at > now()`)).rows[0].n;
export const rotaExport = async (me: string) => (await getPool('operational').query('SELECT duty, starts_at AS "from", ends_at AS "to", answer, answered_at AS "answeredAt", taken_off_at AS "takenOffAt" FROM operational.rota_shifts WHERE account_id = $1 ORDER BY starts_at', [me])).rows;
