import core from '../../../config/better-man-core.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * F55 — course awards (BM-27, BM-28). An admin opens a voting period and names the courses. A member has one vote in it and
 * may change it until it closes. A vote is secret: no man is shown a count or who voted, and the audit log does not say
 * that he voted at all (F154); and after the close only the course with the most votes is named (all of them when it is a tie). No Man Power.
 * OPERATIONAL store. ⟦OPEN-OPERATOR⟧ who may vote and the period's dates; ⟦COPY-UNREVIEWED⟧.
 */
const TITLES = new Map(core.courses.map((c) => [c.id, c.title]));
export const COURSES = [...TITLES].map(([id, title]) => ({ id, title })).sort((a, b) => a.title.localeCompare(b.title));
export const MAX_DAYS = 60;
/** Below this many voters no course is named and the desk shows no number: with a handful of votes the result would say who voted for what. ⟦OPEN-OPERATOR⟧ stand-in. */
const MIN_VOTERS = 5;
type Course = { id: string; title: string };
export type AwardsNow =
  | { state: 'none' }
  | { state: 'open'; periodId: string; closesAt: string; courses: Course[]; mine: string | null }
  | { state: 'closed'; closedAt: string; winners: string[]; tooFew: boolean; voted: boolean };
/** alphabetical, never by popularity; a course no longer in the catalogue is left out */
const named = (ids: string[]): Course[] => ids.filter((id) => TITLES.has(id)).map((id) => ({ id, title: TITLES.get(id)! })).sort((a, b) => a.title.localeCompare(b.title));
const latest = async () => (await getPool('operational').query('SELECT id, closes_at, courses, closes_at > now() AS open FROM operational.award_periods ORDER BY opens_at DESC LIMIT 1')).rows[0] as { id: string; closes_at: Date; courses: string[]; open: boolean } | undefined;
/** After the close: the most-voted course, or all that tie. Never a number. */
async function winners(periodId: string, courses: string[]): Promise<{ winners: string[]; tooFew: boolean; voters: number }> {
  const { rows } = await getPool('operational').query('SELECT course_id, count(*)::int AS n FROM operational.course_votes WHERE period_id = $1 AND course_id = ANY($2) GROUP BY course_id', [periodId, named(courses).map((c) => c.id)]);
  const voters = rows.reduce((sum, r) => sum + (r.n as number), 0), top = Math.max(0, ...rows.map((r) => r.n as number));
  if (voters < MIN_VOTERS) return { winners: [], tooFew: voters > 0, voters };
  return { winners: named(rows.filter((r) => r.n === top).map((r) => r.course_id as string)).map((c) => c.title), tooFew: false, voters };
}

export async function awardsNow(me: string): Promise<AwardsNow> {
  const p = await latest();
  if (!p) return { state: 'none' };
  const mine = (await getPool('operational').query('SELECT course_id FROM operational.course_votes WHERE period_id = $1 AND account_id = $2', [p.id, me])).rows[0]?.course_id as string | undefined;
  if (p.open) return { state: 'open', periodId: p.id, closesAt: p.closes_at.toISOString(), courses: named(p.courses), mine: mine && p.courses.includes(mine) ? mine : null };
  const w = await winners(p.id, p.courses);
  return { state: 'closed', closedAt: p.closes_at.toISOString(), winners: w.winners, tooFew: w.tooFew, voted: !!mine };
}

/** One vote a period; sending again changes it. Refused once the period has closed, in the same statement that saves it. */
export async function castVote(me: string, periodId: string, courseId: string): Promise<{ ok: true } | { ok: false; reason: 'closed' | 'not_a_nominee' }> {
  if (!TITLES.has(courseId)) courseId = ''; // a course taken out of the catalogue is no longer a nominee
  const { rowCount } = await getPool('operational').query(
    `INSERT INTO operational.course_votes (period_id, account_id, course_id)
       SELECT p.id, $2, $3 FROM operational.award_periods p WHERE p.id = $1 AND p.closes_at > now() AND p.opens_at <= now() AND $3 = ANY(p.courses)
     ON CONFLICT (period_id, account_id) DO UPDATE SET course_id = EXCLUDED.course_id, captured_at = now()`, [periodId, me, courseId]);
  if (rowCount) return { ok: true }; // not in the audit log: staff read that by name, and his vote is his own
  const p = (await getPool('operational').query('SELECT closes_at > now() AS open FROM operational.award_periods WHERE id = $1', [periodId])).rows[0];
  return { ok: false, reason: p?.open ? 'not_a_nominee' : 'closed' };
}

/** F154: he takes his vote back, until the close. Taking back a vote that is not there is already done. */
export async function takeBackVote(me: string, periodId: string): Promise<{ ok: true } | { ok: false; reason: 'closed' }> {
  const r = await getPool('operational').query(
    `WITH p AS (SELECT id FROM operational.award_periods WHERE id = $1 AND closes_at > now()),
          gone AS (DELETE FROM operational.course_votes v USING p WHERE v.period_id = p.id AND v.account_id = $2)
     SELECT 1 FROM p`, [periodId, me]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'closed' };
}

/** AD: what the desk shows. How many voted, never who or for what while it is open. */
export async function awardsDesk() {
  const p = await latest();
  if (!p) return { state: 'none' as const, catalogue: COURSES };
  const w = await winners(p.id, p.courses);
  // under the floor the desk gets no number either: "1 voted", then a close, would name one man's vote
  return { state: p.open ? 'open' as const : 'closed' as const, catalogue: COURSES, periodId: p.id, closesAt: p.closes_at.toISOString(), courses: named(p.courses), minVoters: MIN_VOTERS, voted: w.voters < MIN_VOTERS ? null : w.voters, winners: p.open ? [] : w.winners };
}
/** One period at a time. */
export async function openPeriod(admin: string, days: number, courses: string[]): Promise<{ ok: true } | { ok: false; reason: 'already_open' | 'bad_courses' }> {
  const ids = [...new Set(courses)].filter((id) => TITLES.has(id));
  if (ids.length < 2 || ids.length !== courses.length) return { ok: false, reason: 'bad_courses' };
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended('award-periods', 0))");
    if ((await c.query('SELECT 1 FROM operational.award_periods WHERE closes_at > now()')).rowCount) { await c.query('ROLLBACK'); return { ok: false, reason: 'already_open' }; }
    const id = (await c.query('INSERT INTO operational.award_periods (closes_at, courses, opened_by) VALUES (now() + make_interval(days => $1), $2, $3) RETURNING id', [days, ids, admin])).rows[0].id as string;
    await c.query('COMMIT');
    await auditEvent(admin, 'award.period_opened', { periodId: id, days });
    return { ok: true };
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
export async function closePeriod(admin: string, periodId: string): Promise<boolean> {
  const r = await getPool('operational').query('UPDATE operational.award_periods SET closes_at = now() WHERE id = $1 AND closes_at > now()', [periodId]);
  if (r.rowCount) await auditEvent(admin, 'award.period_closed', { periodId });
  return !!r.rowCount;
}

/** s23: what he voted for, and when. His own only. */
export async function votesExport(me: string) {
  const { rows } = await getPool('operational').query('SELECT v.course_id, v.captured_at, p.closes_at FROM operational.course_votes v JOIN operational.award_periods p ON p.id = v.period_id WHERE v.account_id = $1 ORDER BY v.captured_at', [me]);
  return rows.map((r) => ({ course: TITLES.get(r.course_id as string) ?? (r.course_id as string), votedAt: (r.captured_at as Date).toISOString(), votingClosed: (r.closes_at as Date).toISOString() }));
}
