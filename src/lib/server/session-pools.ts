import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import course from '../../../config/session-course.v0.json';

/**
 * F384 (HP-24, HP-25, SP-04; operator 19 Oct: sessions are free to the man, a set number a year, a sponsor's code first and a general
 * pool for men with none). A booking takes one session from his sponsor's pool, or else from the general one. The count is worked out
 * from the bookings themselves, so a session that is cancelled, declined or never answered goes back by itself.
 * No general pool set up: nothing is refused and nothing is said to be paid for, as before.
 * Who pays is shown to the man only: never to the professional, the sponsor or the desk. The desk sees what is left in tens, so that one
 * booking does not show. OPERATIONAL store. ⟦OPEN-OPERATOR⟧ how long a place on the list is held (7 days), a session he missed counts
 * as used, what happens to the course of a man who drops out (it is let go after holdDays). ⟦COPY-UNREVIEWED⟧
 */
export const HOLD_DAYS = 7;
const TENS = 10;
const used = (b: string) => `(${b}.status = 'confirmed' OR (${b}.status = 'requested' AND ${b}.starts_at > now()))`;
const YEAR = (at: string) => `extract(year FROM ${at} AT TIME ZONE 'Africa/Johannesburg')`;
type Db = Pick<PoolClient, 'query'>;

type Pool = { left: number; /** kept for men who have started */ kept: number; /** of those, his */ mine: number };
/**
 * What a pool has left: what the admin last set, less every session taken since. `null`: there is no general pool.
 * F385: a man with a confirmed session has the rest of his course kept for him (config/session-course.v0.json, never more than his number
 * for the year), until holdDays after his last one.
 */
export async function poolNow(db: Db, sponsorId: string | null, me: string | null = null): Promise<Pool | null> {
  const r = (await db.query(
    `SELECT greatest(0, p.n - (SELECT count(*)::int FROM operational.booking_funding f LEFT JOIN operational.bookings b ON b.id = f.booking_id
        WHERE f.sponsor_id IS NOT DISTINCT FROM $1::uuid AND f.captured_at >= p.since AND (f.booking_id IS NULL OR ${used('b')})))::int AS left,
        COALESCE(sum(h.n), 0)::int AS kept, COALESCE(sum(h.n) FILTER (WHERE h.id = $4::uuid), 0)::int AS mine
       FROM ${sponsorId ? '(SELECT sessions_left AS n, sessions_per_year AS per, pool_set_at AS since FROM operational.sponsors WHERE id = $1::uuid)' : '(SELECT sessions AS n, per_man AS per, pool_set_at AS since FROM operational.general_pool)'} p
       LEFT JOIN LATERAL (SELECT b.member_account_id AS id, greatest(0, least($2::int, p.per) - count(*)) AS n FROM operational.booking_funding f JOIN operational.bookings b ON b.id = f.booking_id
          WHERE f.sponsor_id IS NOT DISTINCT FROM $1::uuid AND ${used('b')} AND b.starts_at > now() - interval '1 year' GROUP BY 1
          HAVING max(b.starts_at) FILTER (WHERE b.status = 'confirmed') > now() - make_interval(days => $3)) h ON true
      GROUP BY p.n, p.since`, [sponsorId, course.sessions, course.holdDays, me])).rows[0] as Pool | undefined;
  return r ? { left: r.left, kept: Math.min(r.kept, r.left), mine: Math.min(r.mine, r.left) } : null;
}
/** one he has kept, or one that is kept for nobody */
const open = (p: Pool | null): boolean => !!p && p.left > 0 && (p.mine > 0 || p.left > p.kept);
/** his own sessions from one pool, in the year (South Africa) of that day */
const his = async (db: Db, me: string, sponsorId: string | null, on: Date): Promise<number> => (await db.query(
  `SELECT count(*)::int AS n FROM operational.booking_funding f JOIN operational.bookings b ON b.id = f.booking_id
    WHERE b.member_account_id = $1 AND f.sponsor_id IS NOT DISTINCT FROM $2::uuid AND ${used('b')} AND ${YEAR('b.starts_at')} = ${YEAR('$3::timestamptz')}`, [me, sponsorId, on])).rows[0].n;
const SPONSOR = `SELECT s.id, s.name, s.sessions_per_year AS per FROM operational.sponsor_members m JOIN operational.sponsors s ON s.id = m.sponsor_id
  WHERE m.account_id = $1 AND ($2::timestamptz AT TIME ZONE 'Africa/Johannesburg')::date BETWEEN s.starts_on AND s.ends_on`;

export type Payer = { from: 'sponsor'; sponsorId: string } | { from: 'general' } | { from: 'nobody' } | { from: 'refused'; why: 'year_used' | 'empty' };
/** Who pays for a session on that day. Inside the booking's own transaction: the pool stays locked until it is saved, so its last session goes once. */
export async function payerFor(db: Db, me: string, on: Date): Promise<Payer> {
  const lock = (k: string) => db.query(`SELECT pg_advisory_xact_lock(hashtext('session-pool:' || $1::text))`, [k]);
  const s = (await db.query(SPONSOR, [me, on])).rows[0] as { id: string; per: number } | undefined;
  if (s) { await lock(s.id); if ((await his(db, me, s.id, on)) < s.per && open(await poolNow(db, s.id, me))) return { from: 'sponsor', sponsorId: s.id }; }
  const g = (await db.query('SELECT per_man AS per FROM operational.general_pool')).rows[0] as { per: number } | undefined;
  if (!g) return { from: 'nobody' };
  await lock('general');
  if ((await his(db, me, null, on)) >= g.per) return { from: 'refused', why: 'year_used' };
  return open(await poolNow(db, null, me)) ? { from: 'general' } : { from: 'refused', why: 'empty' };
}
/** the booking is saved with who pays, and he leaves the list */
export async function takeSession(db: Db, me: string, bookingId: string, p: Payer): Promise<void> {
  if (p.from === 'sponsor' || p.from === 'general') await db.query('INSERT INTO operational.booking_funding (booking_id, sponsor_id) VALUES ($1, $2)', [bookingId, p.from === 'sponsor' ? p.sponsorId : null]);
  await db.query('DELETE FROM operational.session_waits WHERE account_id = $1', [me]);
}

export type MySessions = {
  /** `out`: that pool has none for him now. `kept`: how many are kept for him */
  sponsor: { name: string; per: number; used: number; kept: number; out: boolean } | null;
  general: { per: number; used: number; kept: number; out: boolean } | null;
  waiting: { since: Date; told: Date | null } | null;
  /** can he book a session now that somebody pays for, or that nothing holds up? */
  canBook: boolean; canWait: boolean;
};
/** a year (South Africa) he asked about, or this one: a day in it, today when it is this year */
export const yearOf = (d: Date): number => new Date(d.getTime() + 2 * 3_600_000).getUTCFullYear();
export const dayIn = (year: string | null): Date => { const now = new Date(); return year === String(yearOf(now) + 1) ? new Date(`${year}-01-01T12:00:00+02:00`) : now; };
export async function mySessions(me: string, on = new Date()): Promise<MySessions> {
  const op = getPool('operational');
  const s = (await op.query(SPONSOR, [me, on])).rows[0], g = (await op.query('SELECT per_man AS per FROM operational.general_pool')).rows[0], w = (await op.query('SELECT captured_at AS since, told_at AS told FROM operational.session_waits WHERE account_id = $1', [me])).rows[0];
  const one = async (id: string | null, per: number) => { const n = await his(op, me, id, on), p = await poolNow(op, id, me); return { per, used: Math.min(n, per), kept: Math.max(0, Math.min(p!.mine, per - n)), out: !open(p) }; };
  const sponsor = s ? { name: s.name as string, ...(await one(s.id, s.per)) } : null, general = g ? await one(null, g.per) : null;
  const has = (p: { per: number; used: number; out: boolean } | null) => !!p && p.used < p.per && !p.out;
  const canBook = has(sponsor) || has(general) || !general;
  return { sponsor, general, waiting: w ?? null, canBook, canWait: !canBook && general!.used < general!.per };
}

/** On the list only while the free sessions are really used up. Joining twice keeps his first place. */
export async function joinWait(me: string, on = new Date()): Promise<boolean> {
  if (!(await mySessions(me, on)).canWait) return false;
  const r = await getPool('operational').query('INSERT INTO operational.session_waits (account_id) VALUES ($1) ON CONFLICT DO NOTHING', [me]);
  if (r.rowCount) await auditEvent('system', 'session.wait_joined', {}); // never who
  return true;
}
export async function leaveWait(me: string): Promise<void> {
  const r = await getPool('operational').query('DELETE FROM operational.session_waits WHERE account_id = $1', [me]);
  if (r.rowCount) await auditEvent('system', 'session.wait_left', {});
}
/** F467: a man who asked for his account to be deleted keeps his spot in case he stays, but no session is held or told for him */
const STAYS = 'account_id IN (SELECT id FROM operational.accounts WHERE deletion_requested_at IS NULL)';
/** As many men are told as there are sessions free and not already told about, the longest wait first. After HOLD_DAYS he leaves the list. */
export async function sweepWaits(): Promise<number> {
  const c = await getPool('operational').connect();
  let told: string[] = [];
  try {
    await c.query('BEGIN');
    await c.query(`SELECT pg_advisory_xact_lock(hashtext('session-waits'))`);
    await c.query('DELETE FROM operational.session_waits WHERE told_at < now() - make_interval(days => $1)', [HOLD_DAYS]);
    const p = await poolNow(c, null), free = (p ? p.left - p.kept : 0) - (await c.query('SELECT count(*)::int AS n FROM operational.session_waits WHERE told_at IS NOT NULL AND ' + STAYS)).rows[0].n;
    if (free > 0) told = (await c.query(`UPDATE operational.session_waits SET told_at = now() WHERE account_id IN (SELECT account_id FROM operational.session_waits WHERE told_at IS NULL AND ${STAYS} ORDER BY captured_at LIMIT $1) RETURNING account_id AS id`, [free])).rows.map((r) => r.id as string);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  for (const id of told) void notify(id, 'Mentions', lines.freeSession(), null, 'free_session');
  return told.length;
}

/** In tens, so that one booking does not show: none, fewer than ten, or about how many. */
export const about = (n: number): string => n === 0 ? 'None left.' : n < TENS ? `Fewer than ${TENS} left.` : `At least ${Math.floor(n / TENS) * TENS} left.`;
export const leftWords = (p: Pool): { left: string; kept: string } => ({ left: about(p.left), kept: p.kept === 0 ? '' : `${p.kept < TENS ? `Fewer than ${TENS}` : `At least ${Math.floor(p.kept / TENS) * TENS}`} of them are kept for men who have started.` });
export async function generalDesk(): Promise<{ set: number; per: number; since: Date; left: string; kept: string; waiting: string | null } | null> {
  const op = getPool('operational'), g = (await op.query('SELECT sessions AS set, per_man AS per, pool_set_at AS since FROM operational.general_pool')).rows[0];
  if (!g) return null;
  const w = (await op.query('SELECT count(*)::int AS n FROM operational.session_waits WHERE ' + STAYS)).rows[0].n as number;
  return { set: g.set, per: g.per, since: g.since, ...leftWords((await poolNow(op, null))!), waiting: w === 0 ? null : w < TENS ? `Fewer than ${TENS} men are` : `At least ${Math.floor(w / TENS) * TENS} men are` };
}
export async function setGeneral(admin: string, sessions: number, per: number): Promise<void> {
  await getPool('operational').query('INSERT INTO operational.general_pool (sessions, per_man) VALUES ($1, $2) ON CONFLICT (one) DO UPDATE SET sessions = EXCLUDED.sessions, per_man = EXCLUDED.per_man, pool_set_at = now()', [sessions, per]);
  await auditEvent(admin, 'pool.general_set', { sessions, per });
}
/** s23 */
export const waitExport = async (me: string) => (await getPool('operational').query('SELECT captured_at AS "since", told_at AS "toldAt" FROM operational.session_waits WHERE account_id = $1', [me])).rows[0] ?? null;
