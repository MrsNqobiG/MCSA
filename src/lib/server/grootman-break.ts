import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { recordStaffRead } from './staff-read';
import { paused, pausedNow } from './grootman-pause';

/**
 * F148 (GM-34, GM-45) — a grootman takes a break. OPERATIONAL store. Nobody asks him why. His men are told only that he is on
 * a break, and when he is back if he said; an admin sees which men have nobody walking with them. A break with a day ends by
 * itself on that day. It never touches the help route: a grootman is not on the crisis path.
 */
const TODAY = `(now() AT TIME ZONE 'Africa/Johannesburg')::date`;
/** a break that is running now, for the row `b` */
const ON = `b.ended_at IS NULL AND (b.back_on IS NULL OR b.back_on > ${TODAY})`;
/** SQL: this account is on a break @param id an SQL expression, never a value */
export const onBreak = (id: string) => `EXISTS (SELECT 1 FROM operational.grootman_breaks b WHERE b.grootman_id = ${id} AND ${ON})`;
export const MOST_DAYS = 180; // stand-in, for the operator: longer than this is a step back, which is its own page

export interface Break { since: string; backOn: string | null }
const breakOf = (r: { captured_at: Date; back_on: string | null }): Break => ({ since: r.captured_at.toISOString(), backOn: r.back_on });

export async function breakNow(grootmanId: string): Promise<Break | null> {
  const r = await getPool('operational').query(`SELECT b.captured_at, b.back_on::text FROM operational.grootman_breaks b WHERE b.grootman_id = $1 AND ${ON}`, [grootmanId]);
  return r.rows[0] ? breakOf(r.rows[0]) : null;
}

/** He can't act as a grootman now: his own break, or his role is paused (F160). */
export const restsNow = async (grootmanId: string): Promise<boolean> => (await Promise.all([breakNow(grootmanId), pausedNow(grootmanId)])).some(Boolean);

/** For the man: is the one who walks with him on a break, or away for a reason that is not told (F160)? */
export async function grootmanAway(memberId: string): Promise<{ backOn: string | null; untold?: true } | null> {
  const p = await getPool('operational').query(`SELECT 1 FROM operational.mentorship m WHERE m.id = (SELECT id FROM operational.mentorship WHERE member_id = $1 AND status = 'active' ORDER BY created LIMIT 1) AND ${paused('m.grootman_id')}`, [memberId]);
  if (p.rowCount) return { backOn: null, untold: true };
  const r = await getPool('operational').query(
    `SELECT b.back_on::text FROM operational.mentorship m JOIN operational.grootman_breaks b ON b.grootman_id = m.grootman_id AND ${ON}
      WHERE m.member_id = $1 AND m.status = 'active' AND m.id = (SELECT id FROM operational.mentorship WHERE member_id = $1 AND status = 'active' ORDER BY created LIMIT 1)`, [memberId]);
  return r.rows[0] ? { backOn: r.rows[0].back_on } : null;
}

const myMenIds = async (grootmanId: string) => (await getPool('operational').query<{ member_id: string }>(
  `SELECT member_id FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active'`, [grootmanId])).rows.map((x) => x.member_id);
async function tellHisMen(grootmanId: string, why: 'grootAway' | 'grootBack'): Promise<void> {
  const me = (await getPool('operational').query('SELECT handle FROM operational.accounts WHERE id = $1', [grootmanId])).rows[0]?.handle as string | undefined;
  if (!me) return;
  for (const man of await myMenIds(grootmanId)) void notify(man, 'Mentions', lines[why](me), null, why, grootmanId).catch(() => {});
}

/** Start one, or change the day of the one that is running. `backOn` is YYYY-MM-DD, or null for "until I come back". */
export async function takeBreak(grootmanId: string, backOn: string | null): Promise<{ ok: true } | { ok: false; reason: 'not_grootman' | 'bad_day' }> {
  if (!(await myMenIds(grootmanId)).length) return { ok: false, reason: 'not_grootman' };
  const client = await getPool('operational').connect();
  let started = false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['groot-break:' + grootmanId]);
    if (backOn !== null && !(await client.query(`SELECT 1 WHERE $1::date > ${TODAY} AND $1::date <= ${TODAY} + $2::int`, [backOn, MOST_DAYS])).rowCount) {
      await client.query('ROLLBACK');
      return { ok: false, reason: 'bad_day' };
    }
    // one whose day has come is over: it is closed on that day, and a new one starts
    await client.query(`UPDATE operational.grootman_breaks b SET ended_at = b.back_on::timestamp AT TIME ZONE 'Africa/Johannesburg' WHERE b.grootman_id = $1 AND b.ended_at IS NULL AND NOT (${ON})`, [grootmanId]);
    const changed = await client.query('UPDATE operational.grootman_breaks SET back_on = $2 WHERE grootman_id = $1 AND ended_at IS NULL', [grootmanId, backOn]);
    if (!changed.rowCount) {
      await client.query('INSERT INTO operational.grootman_breaks (grootman_id, back_on) VALUES ($1, $2)', [grootmanId, backOn]);
      started = true;
      await client.query('DELETE FROM operational.grootman_check_ins c USING operational.mentorship m WHERE m.id = c.mentorship_id AND m.grootman_id = $1', [grootmanId]); // F153: his rest is his; his men are told of the break
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (started) { // a changed day is on his page; it is not told to them again
    await auditEvent(grootmanId, 'grootman.break_started', {});
    await tellHisMen(grootmanId, 'grootAway');
  }
  return { ok: true };
}

/** "I'm back". False: he was not on a break. */
export async function comeBack(grootmanId: string): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.grootman_breaks b SET ended_at = now() WHERE b.grootman_id = $1 AND ${ON}`, [grootmanId]);
  if (!r.rowCount) return false;
  await auditEvent(grootmanId, 'grootman.break_ended', {});
  await tellHisMen(grootmanId, 'grootBack');
  return true;
}

const RESTING = `FROM operational.grootman_breaks b JOIN operational.accounts g ON g.id = b.grootman_id
   JOIN operational.mentorship m ON m.grootman_id = b.grootman_id AND m.status = 'active' JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL WHERE ${ON}`;
/** how many men have a grootman who is on a break */
export const menWithoutGrootman = async (): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n ${RESTING}`)).rows[0].n;
/** GM-45, for an admin: who is resting and which men that leaves, the longest first. Everyone named sees the read in his own log. */
export async function restingGrootmen(admin: { accountId: string; role: string }): Promise<{ grootman: string; since: string; backOn: string | null; men: string[] }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT b.grootman_id, g.handle, b.captured_at, b.back_on::text, array_agg(a.handle ORDER BY a.handle) AS men, array_agg(a.id) AS ids ${RESTING} GROUP BY b.id, g.handle ORDER BY b.captured_at LIMIT 100`);
  await recordStaffRead(admin, rows.flatMap((r) => [r.grootman_id, ...r.ids]), 'grootman_break');
  return rows.map((r) => ({ grootman: r.handle, ...breakOf(r), men: r.men }));
}

/** his own breaks, for his copy of his data (s23) */
export async function breaksExport(accountId: string): Promise<{ from: string; backOn: string | null; endedAt: string | null }[]> {
  const { rows } = await getPool('operational').query('SELECT captured_at, back_on::text, ended_at FROM operational.grootman_breaks WHERE grootman_id = $1 ORDER BY captured_at', [accountId]);
  return rows.map((r) => ({ from: r.captured_at.toISOString(), backOn: r.back_on, endedAt: r.ended_at?.toISOString() ?? null }));
}
