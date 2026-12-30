import cfg from '../../../config/grootman.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { account, openTo } from './dm';
import { restsNow } from './grootman-break';
import { lines, notify, type Why } from './notifications';

/**
 * F153 (GM-13) — a grootman and his man plan a time to talk. OPERATIONAL store. One suggests a time, the other says yes or
 * suggests another; either can call it off. They talk in their messages, so a plan needs a pair that may write to each other
 * (the earned inbox, blocks and mutes keep all their rules: this opens nothing). Nobody else sees the plan. A missed one is
 * not counted, told or kept.
 */
export const RULES = cfg.checkIn;
export const TIMES = Array.from({ length: (RULES.toHour - RULES.fromHour) * 2 + 1 }, (_, i) => `${String(RULES.fromHour + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

export interface Plan { id: string; at: string; mine: boolean; accepted: boolean; past: boolean; remindMe: boolean }
type Row = { mentorship_id: string; id: string; starts_at: Date; mine: boolean; accepted: boolean; past: boolean; remind_me: boolean };
const PLAN = (me: string) => `c.id, c.starts_at, c.proposed_by = ${me} AS mine, c.accepted_at IS NOT NULL AS accepted, c.starts_at <= now() AS past,
  CASE WHEN c.proposed_by = ${me} THEN c.remind_proposer ELSE c.remind_other END AS remind_me`;
const planOf = (r: Row | undefined): Plan | null => (r?.id ? { id: r.id, at: r.starts_at.toISOString(), mine: r.mine, accepted: r.accepted, past: r.past, remindMe: r.remind_me } : null);

type Pair = { me: string; other: string; handle: string; iWalk: boolean; active: boolean; grootman: string; plan: Plan | null };
/** the pair, only if he is one of the two */
async function pairOf(me: string, mentorshipId: string): Promise<Pair | null> {
  const r = (await getPool('operational').query(
    `SELECT m.member_id, m.grootman_id, m.status, a.handle, ${PLAN('$2::uuid')} FROM operational.mentorship m
       JOIN operational.accounts a ON a.id = CASE WHEN m.grootman_id = $2 THEN m.member_id ELSE m.grootman_id END
       LEFT JOIN operational.grootman_check_ins c ON c.mentorship_id = m.id
      WHERE m.id = $1 AND $2::uuid IN (m.member_id, m.grootman_id)`, [mentorshipId, me])).rows[0];
  if (!r) return null;
  const iWalk = r.grootman_id === me, active = r.status === 'active';
  return { me, other: iWalk ? r.member_id : r.grootman_id, handle: r.handle, iWalk, active, grootman: r.grootman_id, plan: active ? planOf(r) : null };
}
/** may either of them write to the other? It never says which one can't, or why */
async function canTalk(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([account('id', a), account('id', b)]);
  return !!x && !!y && ((await openTo(a, y)).ok || (await openTo(b, x)).ok);
}

export interface View { handle: string; iWalk: boolean; active: boolean; open: 'yes' | 'break' | 'no_messages'; plan: Plan | null }
export async function checkInView(me: string, mentorshipId: string): Promise<View | null> {
  const p = await pairOf(me, mentorshipId);
  if (!p) return null;
  const open = !p.active || !(await canTalk(p.me, p.other)) ? 'no_messages' : (await restsNow(p.grootman)) ? 'break' : 'yes';
  return { handle: p.handle, iWalk: p.iWalk, active: p.active, open, plan: p.plan };
}

export type Result = { ok: true } | { ok: false; reason: 'not_yours' | 'closed' | 'bad_time' | 'changed' };
const ready = async (me: string, mentorshipId: string): Promise<Pair | Extract<Result, { ok: false }>> => {
  const p = await pairOf(me, mentorshipId);
  if (!p) return { ok: false, reason: 'not_yours' };
  return p.active && (await canTalk(p.me, p.other)) && !(await restsNow(p.grootman)) ? p : { ok: false, reason: 'closed' };
};
async function tell(p: Pair, mentorshipId: string, why: Extract<Why, 'checkInAsked' | 'checkInYes' | 'checkInOff'>): Promise<void> {
  const mine = await account('id', p.me);
  if (mine) void notify(p.other, 'Mentions', lines[why](mine.handle), mentorshipId, why, p.me).catch(() => {});
}

/**
 * Suggest a time, or another one: it takes the place of what was there, and the other's yes is asked again.
 * F500: `seen` is the plan he had in front of him ('' for none), so a time that waited on his phone never takes the place of one he
 * has not seen. The same time from him again is the same press: it asks nobody twice and a yes to it stands.
 */
export async function suggest(me: string, mentorshipId: string, day: string, time: string, remind: boolean, seen?: string): Promise<Result> {
  const p = await ready(me, mentorshipId);
  if ('ok' in p) return p;
  const at = new Date(`${day}T${time}:00+02:00`); // South Africa has one clock, all year
  if (!TIMES.includes(time) || Number.isNaN(at.getTime()) || at.getTime() <= Date.now() || at.getTime() > Date.now() + (RULES.mostDaysAhead + 1) * 86_400_000) return { ok: false, reason: 'bad_time' };
  const r = await getPool('operational').query(
    `INSERT INTO operational.grootman_check_ins (mentorship_id, proposed_by, starts_at, remind_proposer) SELECT id, $2, $3, $4 FROM operational.mentorship WHERE id = $1 AND status = 'active'
     ON CONFLICT (mentorship_id) DO UPDATE SET id = gen_random_uuid(), proposed_by = $2, starts_at = $3, remind_proposer = $4, remind_other = false, accepted_at = NULL, reminded_at = NULL, captured_at = now()
       WHERE NOT (operational.grootman_check_ins.proposed_by = $2 AND operational.grootman_check_ins.starts_at = $3) AND ($5::text IS NULL OR operational.grootman_check_ins.id::text = $5)`,
    [mentorshipId, me, at, remind, seen ?? null]);
  if (!r.rowCount) {
    const now = (await getPool('operational').query('UPDATE operational.grootman_check_ins SET remind_proposer = CASE WHEN proposed_by = $2 AND starts_at = $3 THEN $4 ELSE remind_proposer END WHERE mentorship_id = $1 RETURNING proposed_by = $2 AND starts_at = $3 AS same', [mentorshipId, me, at, remind])).rows[0];
    return now?.same ? { ok: true } : { ok: false, reason: now ? 'changed' : 'closed' };
  }
  await auditEvent(me, 'grootman.check_in_suggested', {});
  await tell(p, mentorshipId, 'checkInAsked');
  return { ok: true };
}

/** Yes to the time he saw. One that was changed, called off or has passed meanwhile is never said yes to. */
export async function sayYes(me: string, mentorshipId: string, planId: string, remind: boolean): Promise<Result> {
  const p = await ready(me, mentorshipId);
  if ('ok' in p) return p;
  const r = await getPool('operational').query(
    `UPDATE operational.grootman_check_ins SET accepted_at = now(), remind_other = $4 WHERE mentorship_id = $1 AND id = $2 AND proposed_by <> $3 AND accepted_at IS NULL AND starts_at > now()`, [mentorshipId, planId, me, remind]);
  if (!r.rowCount) { // F500: the same yes again (its answer was lost) is a yes, told once
    const mine = await getPool('operational').query('UPDATE operational.grootman_check_ins SET remind_other = $4 WHERE mentorship_id = $1 AND id = $2 AND proposed_by <> $3 AND accepted_at IS NOT NULL', [mentorshipId, planId, me, remind]);
    return mine.rowCount ? { ok: true } : { ok: false, reason: 'changed' };
  }
  await auditEvent(me, 'grootman.check_in_agreed', {});
  await tell(p, mentorshipId, 'checkInYes');
  return { ok: true };
}

/** Call it off, or say no to it. No reason is asked. Always possible, also when they can't write to each other any more. */
export async function callOff(me: string, mentorshipId: string, planId: string): Promise<Result> {
  const p = await pairOf(me, mentorshipId);
  if (!p) return { ok: false, reason: 'not_yours' };
  const r = await getPool('operational').query('DELETE FROM operational.grootman_check_ins WHERE mentorship_id = $1 AND id = $2 RETURNING starts_at > now() AS ahead', [mentorshipId, planId]);
  if (!r.rowCount) return { ok: false, reason: 'changed' };
  await auditEvent(me, 'grootman.check_in_called_off', {});
  if (r.rows[0].ahead && (await canTalk(p.me, p.other))) await tell(p, mentorshipId, 'checkInOff');
  return { ok: true };
}

/** For his own pages: the plan with each man he walks with, or with his grootman. Those that are over are left out. */
export async function plansOf(me: string): Promise<Record<string, Plan>> {
  const { rows } = await getPool('operational').query<Row>(
    `SELECT c.mentorship_id, ${PLAN('$1::uuid')} FROM operational.grootman_check_ins c JOIN operational.mentorship m ON m.id = c.mentorship_id AND m.status = 'active'
      WHERE $1::uuid IN (m.member_id, m.grootman_id) AND c.starts_at > now()`, [me]);
  return Object.fromEntries(rows.map((r) => [r.mentorship_id, planOf(r)!]));
}
/** The pair he is the man in: where A25 sends him to plan. */
export const myPairId = async (me: string): Promise<string | null> => (await getPool('operational').query(`SELECT id FROM operational.mentorship WHERE member_id = $1 AND status = 'active' ORDER BY created LIMIT 1`, [me])).rows[0]?.id ?? null;

/** Every few minutes (hooks.server.ts): one neutral reminder to each who asked for it, once; and the plans that are over go. */
export async function sweepCheckIns(): Promise<number> {
  const op = getPool('operational');
  const r = await op.query(
    `WITH due AS (UPDATE operational.grootman_check_ins c SET reminded_at = now() FROM operational.mentorship m
                   WHERE m.id = c.mentorship_id AND m.status = 'active' AND c.accepted_at IS NOT NULL AND c.reminded_at IS NULL AND c.starts_at > now() AND c.starts_at <= now() + make_interval(mins => $2)
                     AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = m.member_id AND b.blocked_id = m.grootman_id) OR (b.blocker_id = m.grootman_id AND b.blocked_id = m.member_id))
                  RETURNING c.mentorship_id, c.proposed_by, c.remind_proposer, c.remind_other, m.member_id, m.grootman_id)
     INSERT INTO operational.notifications (account_id, kind, text, ref, why)
     SELECT w.id, 'Mentions', $1, d.mentorship_id::text, 'checkInSoon' FROM due d CROSS JOIN LATERAL (VALUES (d.member_id), (d.grootman_id)) AS w(id)
       JOIN operational.accounts a ON a.id = w.id AND a.deletion_requested_at IS NULL WHERE CASE WHEN w.id = d.proposed_by THEN d.remind_proposer ELSE d.remind_other END`, [lines.checkInSoon(), RULES.remindMinutes]);
  await op.query(`DELETE FROM operational.grootman_check_ins c USING operational.mentorship m WHERE m.id = c.mentorship_id AND (m.status <> 'active' OR c.starts_at < now() - interval '1 day')`);
  return r.rowCount ?? 0;
}

/** what he planned and with whom, for his copy of his data (s23) */
export async function checkInsExport(me: string): Promise<{ with: string; at: string; agreed: boolean; suggestedByYou: boolean; reminder: boolean }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT a.handle, ${PLAN('$1::uuid')} FROM operational.grootman_check_ins c JOIN operational.mentorship m ON m.id = c.mentorship_id
       JOIN operational.accounts a ON a.id = CASE WHEN m.grootman_id = $1 THEN m.member_id ELSE m.grootman_id END WHERE $1::uuid IN (m.member_id, m.grootman_id) ORDER BY c.starts_at`, [me]);
  return rows.map((r) => ({ with: r.handle, at: r.starts_at.toISOString(), agreed: r.accepted, suggestedByYou: r.mine, reminder: r.remind_me }));
}
