import cfg from '../../../config/expert-breaks.v0.json';
import { getPool } from './db';
import { onCallState } from './bookings';
import { pausedSince } from './expert-pause';

/**
 * F209 (PR-43) — what a professional has read and done today, and a break. His own only: it is counted from his own entries in the AUDIT
 * store when he opens the page. Nothing is written, no colleague or admin has a page for it, and it never touches a ticket or the on-call list.
 */
export interface Today { reviewed: number; opened: number; taken: number; answered: number }
const DAY = `(date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg')`;
export async function today(me: string): Promise<Today> {
  const n = (type: string) => `count(*) FILTER (WHERE event_type = '${type}')::int`;
  return (await getPool('audit').query(
    `SELECT ${n('review.marked_reviewed')} AS reviewed, ${n('clinical.decrypt')} AS opened, ${n('ticket.claimed')} AS taken, ${n('question.answered')} AS answered FROM audit.log WHERE at >= ${DAY} AND actor = $1`, [me])).rows[0];
}
/** when he last went on call: the first "on" since the last "off". Null when that was never written down. */
async function onCallSince(me: string): Promise<Date | null> {
  return (await getPool('audit').query(
    `SELECT min(at) AS at FROM audit.log WHERE actor = $1 AND event_type = 'oncall.on' AND at > COALESCE((SELECT max(at) FROM audit.log WHERE actor = $1 AND event_type = 'oncall.off'), '-infinity')`, [me])).rows[0].at;
}
export interface Limits { hoursOnCall: number | null; reviewedToday: number | null }
/** Offer a break? Only at a number somebody set. It is an offer: nothing changes until he presses it. */
export const offered = (hours: number | null, reviewed: number, at: Limits = cfg.offerAfter): boolean =>
  (at.hoursOnCall !== null && hours !== null && hours >= at.hoursOnCall) || (at.reviewedToday !== null && reviewed >= at.reviewedToday);

export async function myLoad(me: string, limits: Limits = cfg.offerAfter): Promise<{ today: Today; onCall: boolean; since: string | null; hours: number | null; paused: string | null; offered: boolean; limitSet: boolean; limits: Limits }> {
  const [t, on, paused] = await Promise.all([today(me), onCallState(me), pausedSince(me)]);
  const since = on?.active ? await onCallSince(me) : null, hours = since ? Math.floor((Date.now() - since.getTime()) / 3_600_000) : null;
  return { today: t, onCall: !!on?.active, since: since?.toISOString() ?? null, hours, paused, offered: !paused && offered(hours, t.reviewed, limits), limitSet: limits.hoursOnCall !== null || limits.reviewedToday !== null, limits };
}
