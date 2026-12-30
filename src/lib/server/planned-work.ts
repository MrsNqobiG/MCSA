import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * N84 (F444) — planned work on the app: an admin types it in, and every page that says so reads it here. It announces; it stops nothing.
 * What stops is what the admin really switches off. The help numbers are never part of it: they open from the phone (Data-Lifecycle type 6).
 */
type Me = { accountId: string; role: string };
export const WHAT = { all: 'Everything except Help', sending: 'Sending and saving', bookings: 'Bookings and sessions' } as const;
export type What = keyof typeof WHAT;
/** days ahead it may be typed in; hours it may last; hours ahead men read it; hours after it that "done" stays. STAND-INS. */
export const AHEAD = 30, LONG = 24, SOON = 48, DONE_FOR = 2;
export interface Work { id: string; what: What; from: string; to: string; state: 'planned' | 'running' | 'over' }
const HOUR = 3_600_000, admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
const COLS = `id, what, starts_at, ends_at, CASE WHEN starts_at > now() THEN 'planned' WHEN ends_at > now() THEN 'running' ELSE 'over' END AS state`;
const row = (r: { id: string; what: What; starts_at: Date; ends_at: Date; state: Work['state'] }): Work => ({ id: r.id, what: r.what, from: r.starts_at.toISOString(), to: r.ends_at.toISOString(), state: r.state });

/** what men may know: running first, then the next one within two days, then one that has just ended */
export async function workNow(): Promise<Work | null> {
  const r = (await getPool('operational').query(
    `SELECT ${COLS} FROM operational.planned_work WHERE taken_off_at IS NULL AND starts_at < now() + make_interval(hours => $1) AND ends_at > now() - make_interval(hours => $2)
      ORDER BY (ends_at <= now()), starts_at LIMIT 1`, [SOON, DONE_FOR])).rows[0];
  return r ? row(r) : null;
}
export async function work(me: Me): Promise<Work[]> {
  admin(me);
  return (await getPool('operational').query(`SELECT ${COLS} FROM operational.planned_work WHERE taken_off_at IS NULL AND ends_at > now() ORDER BY starts_at LIMIT 100`)).rows.map(row);
}
/** One at a time: two that overlap would tell a man two different ends. */
export async function planWork(me: Me, what: What, from: Date, hours: number): Promise<'ok' | 'bad_time' | 'there'> {
  admin(me);
  const t = from.getTime();
  if (Number.isNaN(t) || !(hours >= 0.25 && hours <= LONG) || t + hours * HOUR <= Date.now() || t > Date.now() + AHEAD * 24 * HOUR) return 'bad_time';
  const to = new Date(t + hours * HOUR), c = await getPool('operational').connect();
  let id: string | undefined;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('planned_work', 0))`);
    id = (await c.query(`INSERT INTO operational.planned_work (what, starts_at, ends_at, put_by) SELECT $1, $2::timestamptz, $3::timestamptz, $4
       WHERE NOT EXISTS (SELECT 1 FROM operational.planned_work WHERE taken_off_at IS NULL AND starts_at < $3 AND ends_at > $2) RETURNING id`, [what, from, to, me.accountId])).rows[0]?.id;
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (!id) return 'there';
  await auditEvent(me.accountId, 'planned_work.added', { work: id });
  return 'ok';
}
/** running: it ends now. Not started: it goes off the list, and nobody reads about it again. */
export async function endWork(me: Me, id: string): Promise<'ended' | 'off' | null> {
  admin(me);
  const r = (await getPool('operational').query(
    `UPDATE operational.planned_work SET ends_at = CASE WHEN starts_at < now() THEN now() ELSE ends_at END, taken_off_at = CASE WHEN starts_at < now() THEN NULL ELSE now() END
      WHERE id = $1 AND taken_off_at IS NULL AND ends_at > now() RETURNING taken_off_at`, [id])).rows[0];
  if (!r) return null;
  await auditEvent(me.accountId, r.taken_off_at ? 'planned_work.taken_off' : 'planned_work.ended', { work: id });
  return r.taken_off_at ? 'off' : 'ended';
}
