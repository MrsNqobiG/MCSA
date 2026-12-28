/**
 * F21 — what comes after a booking: HP-27 (a line in the app before it), HP-29 "How was it?", HP-31 two questions, and the
 * counts an admin sees. Operational store, except HP-31's answers: those go to analytics with no name, no booking and only the
 * time (de-identified at capture), because "first time talking to a professional" says something about a man's health.
 * No phone number is ever asked for (operator). Nothing here is read by matching, ordering or the professional himself.
 */
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { runOnce } from './run-once';
import { lines } from './notifications';
import cfg from '../../../config/booking-followups.v0.json';

type Res = { ok: true } | { ok: false; reason: string };
export const RATINGS = ['good', 'okay', 'not_good'] as const;
export const CHIPS = Object.keys(cfg.chips), STOPPED = Object.keys(cfg.stopped);

/** HP-27. Only for a booking still to come; a line in the app, never a message to a phone number. */
export async function setReminders(memberId: string, bookingId: string, day: boolean, hour: boolean): Promise<Res> {
  const r = await getPool('operational').query(
    `UPDATE operational.bookings SET remind_day = $3, remind_hour = $4 WHERE id = $1 AND member_account_id = $2 AND status IN ('requested', 'confirmed') AND starts_at > now()`, [bookingId, memberId, day, hour]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'not_yours_or_done' };
}

/** Every 5 minutes. The mark and the line are one statement, so a line is written once, whatever number of servers run this. */
export async function sweepReminders(): Promise<number> {
  let n = 0;
  for (const [on, mark, from, to] of [['remind_day', 'reminded_day_at', '1 hour', '24 hours'], ['remind_hour', 'reminded_hour_at', '0 hours', '1 hour']] as const) {
    const r = await getPool('operational').query(
      `WITH due AS (UPDATE operational.bookings SET ${mark} = now() WHERE status = 'confirmed' AND ${on} AND ${mark} IS NULL
                      AND starts_at > now() + interval '${from}' AND starts_at <= now() + interval '${to}' RETURNING id, member_account_id)
       INSERT INTO operational.notifications (account_id, kind, text, ref, why) SELECT member_account_id, 'Mentions', $1, id::text, 'booking_reminder' FROM due`, [lines.bookingSoon()]);
    n += r.rowCount ?? 0;
  }
  return n;
}

/** HP-29. A confirmed session whose time has passed. He can change it or take it back; the professional never sees it. */
export async function rate(memberId: string, bookingId: string, rating: (typeof RATINGS)[number] | null, chips: string[]): Promise<Res> {
  const op = getPool('operational');
  if (rating === null) {
    // one statement each, and only one can match: a counted row stays, emptied, so he can't be counted again
    await op.query(`UPDATE operational.booking_ratings SET rating = NULL, chips = '{}' WHERE booking_id = $1 AND account_id = $2 AND counted`, [bookingId, memberId]);
    await op.query(`DELETE FROM operational.booking_ratings WHERE booking_id = $1 AND account_id = $2 AND NOT counted`, [bookingId, memberId]);
    await op.query(`UPDATE operational.booking_ratings SET rating = NULL, chips = '{}' WHERE booking_id = $1 AND account_id = $2`, [bookingId, memberId]); // counted between the two
    return { ok: true };
  }
  const r = await op.query(
    `INSERT INTO operational.booking_ratings (booking_id, account_id, expert_account_id, rating, chips)
     SELECT id, member_account_id, expert_account_id, $3, $4 FROM operational.bookings WHERE id = $1 AND member_account_id = $2 AND status = 'confirmed' AND starts_at <= now()
     ON CONFLICT (booking_id) DO UPDATE SET rating = EXCLUDED.rating, chips = EXCLUDED.chips,
       captured_at = CASE WHEN booking_ratings.counted THEN booking_ratings.captured_at ELSE now() END`, [bookingId, memberId, rating, [...new Set(chips)]]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'not_yet' };
}

/** HP-31. Asked once, after a confirmed booking. `answers` null = skipped. The answer is saved first, so an answer is never lost behind a mark that says "asked". */
export async function firstQuestions(memberId: string, answers: { first: boolean | null; stopped: string | null } | null): Promise<Res> {
  const client: PoolClient = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    const r = await client.query( // two taps: the second waits for the first here, then finds the mark
      `INSERT INTO operational.asked_once (account_id, what) SELECT $1, 'first_session' WHERE EXISTS (SELECT 1 FROM operational.bookings WHERE member_account_id = $1 AND status = 'confirmed') ON CONFLICT DO NOTHING`, [memberId]);
    if (!r.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_now' }; }
    if (answers && (answers.first !== null || answers.stopped !== null))
      await getPool('analytics').query(`INSERT INTO analytics.first_answers (first, stopped) VALUES ($1, $2)`, [answers.first, answers.stopped]);
    await client.query('COMMIT');
    return { ok: true };
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}

/**
 * Hourly: close groups of ten. For each professional, the ten oldest answers that are at least a day old and from ten different
 * men become one row of totals with no link to any of them. After that, changing, taking back or deleting an answer moves no
 * number, so two looks at the admin page never show what one man said. HP-31's answers close the same way, ten at a time.
 */
export async function closeGroups(): Promise<number> {
  const G = cfg.groupOf; let n = 0;
  const done = await runOnce('operational', 'booking-rating-groups', async (op) => {
    for (const { e } of (await op.query(`SELECT DISTINCT expert_account_id AS e FROM operational.booking_ratings WHERE NOT counted`)).rows) for (;;) {
      const pick = (await op.query(
        `SELECT booking_id AS id FROM (SELECT DISTINCT ON (r.account_id) r.* FROM operational.booking_ratings r
            WHERE r.expert_account_id = $1 AND NOT r.counted AND r.captured_at < now() - make_interval(hours => $2)
              AND NOT EXISTS (SELECT 1 FROM operational.booking_ratings o WHERE o.expert_account_id = $1 AND o.account_id = r.account_id AND o.counted)
            ORDER BY r.account_id, r.captured_at DESC) one ORDER BY captured_at LIMIT $3`, [e, cfg.settleHours, G])).rows.map((r) => r.id as string);
      if (pick.length < G) break;
      // held while they are counted: one he changed or took back in this moment is not counted, and the group waits for the next hour
      const { rows } = await op.query(
        `SELECT booking_id AS id, rating, chips FROM operational.booking_ratings WHERE booking_id = ANY($1) AND NOT counted AND captured_at < now() - make_interval(hours => $2) ORDER BY booking_id FOR UPDATE`, [pick, cfg.settleHours]);
      if (rows.length < G) break;
      const count = (k: string) => rows.filter((r) => r.rating === k).length, chips: Record<string, number> = {};
      for (const r of rows) for (const c of r.chips as string[]) chips[c] = (chips[c] ?? 0) + 1;
      await op.query(`INSERT INTO operational.rating_groups (expert_account_id, men, good, okay, not_good, chips) VALUES ($1, $2, $3, $4, $5, $6)`, [e, G, count('good'), count('okay'), count('not_good'), chips]);
      await op.query(`UPDATE operational.booking_ratings SET counted = true WHERE booking_id = ANY($1)`, [rows.map((r) => r.id)]);
      n++;
    }
    for (;;) {
      const r = await getPool('analytics').query(
        `WITH ten AS (SELECT a.id FROM analytics.first_answers a WHERE NOT EXISTS (SELECT 1 FROM analytics.first_groups g WHERE g.answer_id = a.id) ORDER BY a.id LIMIT $1::int)
         INSERT INTO analytics.first_groups (answer_id) SELECT id FROM ten WHERE (SELECT count(*) FROM ten) = $1::int ON CONFLICT DO NOTHING`, [G]);
      if (!r.rowCount) break;
    }
  });
  return done.ran ? n : 0;
}

export type SessionsDesk = {
  waiting: { expert: string; day: string; time: string; hours: number }[]; missed: number;
  ratings: { expert: string; n: number; good: number; okay: number; notGood: number; chips: Record<string, number> }[];
  first: { n: number; yes: number; stopped: Record<string, number> } | null; groupOf: number;
};
/** The admin's page: requests nobody answered in 48 hours (the professional and the time; never which man, never the booking's id), and closed groups of ten only. */
export async function sessionsDesk(adminId: string): Promise<SessionsDesk> {
  const op = getPool('operational'), G = cfg.groupOf;
  const waiting = (await op.query(
    `SELECT a.handle AS expert, b.day, b.time, floor(extract(epoch FROM now() - COALESCE(b.moved_at, b.created_at)) / 3600)::int AS hours FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id
      WHERE b.status = 'requested' AND b.offered_at IS NULL AND b.starts_at > now() AND COALESCE(b.moved_at, b.created_at) < now() - make_interval(hours => $1) ORDER BY b.starts_at LIMIT 50`, [cfg.unansweredHours])).rows;
  const missed = (await op.query(`SELECT count(*)::int n FROM operational.bookings WHERE status = 'requested' AND offered_at IS NULL AND starts_at <= now() AND starts_at > now() - interval '30 days'`)).rows[0].n;
  const groups = (await op.query(`SELECT a.handle AS expert, g.men, g.good, g.okay, g.not_good, g.chips FROM operational.rating_groups g JOIN operational.accounts a ON a.id = g.expert_account_id ORDER BY a.handle`)).rows;
  const by = new Map<string, SessionsDesk['ratings'][number]>();
  for (const g of groups) {
    const e: SessionsDesk['ratings'][number] = by.get(g.expert) ?? { expert: g.expert, n: 0, good: 0, okay: 0, notGood: 0, chips: {} };
    e.n += g.men; e.good += g.good; e.okay += g.okay; e.notGood += g.not_good;
    for (const [c, k] of Object.entries(g.chips as Record<string, number>)) e.chips[c] = (e.chips[c] ?? 0) + k;
    by.set(g.expert, e);
  }
  const ans = (await getPool('analytics').query(`SELECT a.first, a.stopped, count(*)::int AS n FROM analytics.first_answers a JOIN analytics.first_groups g ON g.answer_id = a.id GROUP BY 1, 2`)).rows as { first: boolean | null; stopped: string | null; n: number }[];
  const stopped: Record<string, number> = {}, sum = (all: { n: number }[]) => all.reduce((t, a) => t + a.n, 0);
  for (const a of ans) if (a.stopped) stopped[a.stopped] = (stopped[a.stopped] ?? 0) + a.n;
  await auditEvent(adminId, 'sessions.desk_viewed', {});
  return { waiting, missed, ratings: [...by.values()], first: ans.length ? { n: sum(ans), yes: sum(ans.filter((a) => a.first === true)), stopped } : null, groupOf: G };
}
/** for the admin's front page: a count only */
export const sessionsWaiting = async (): Promise<number> => (await getPool('operational').query(
  `SELECT count(*)::int n FROM operational.bookings WHERE status = 'requested' AND offered_at IS NULL AND starts_at > now() AND COALESCE(moved_at, created_at) < now() - make_interval(hours => $1)`, [cfg.unansweredHours])).rows[0].n;

/** s23: his sessions, as he made them. HP-31's answers carry no name, so there is nothing of his to list there. */
export const bookingsExport = async (accountId: string) => (await getPool('operational').query(
  `SELECT e.handle AS "professional", b.mode, b.day, b.time, b.starts_at AS "startsAt", b.status, b.created_at AS "askedAt", b.decided_at AS "decidedAt", b.moved_at AS "movedAt", b.offered_at AS "timeOfferedByProfessionalAt", b.not_met_at AS "professionalSaidYouDidNotMeetAt",
          b.remind_day AS "remindDayBefore", b.remind_hour AS "remindHourBefore", (SELECT COALESCE(s.name, 'the general pool') FROM operational.booking_funding f LEFT JOIN operational.sponsors s ON s.id = f.sponsor_id WHERE f.booking_id = b.id) AS "paidBy", r.rating AS "yourRating", r.chips AS "yourChips"
     FROM operational.bookings b JOIN operational.accounts e ON e.id = b.expert_account_id LEFT JOIN operational.booking_ratings r ON r.booking_id = b.id
    WHERE b.member_account_id = $1 ORDER BY b.created_at`, [accountId])).rows;
/** HP-30: every professional he ever booked, so his words can be checked for their names */
export const bookedPros = async (accountId: string): Promise<string[]> => (await getPool('operational').query(`SELECT DISTINCT a.handle FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id WHERE b.member_account_id = $1`, [accountId])).rows.map((r) => r.handle as string);
/** the month he was asked the two questions; the answers carry nothing to find them by, so they can't be listed */
export const askedExport = async (accountId: string) => (await getPool('operational').query(`SELECT what, captured_at AS month FROM operational.asked_once WHERE account_id = $1`, [accountId])).rows;
/** F21: before his account goes: notices about his sessions carry his handle in the professional's list (s24). */
export const forgetBookingNotices = (op: PoolClient, accountId: string) => op.query(
  `DELETE FROM operational.notifications WHERE why = 'booking_for_you' AND ref IN (SELECT id::text FROM operational.bookings WHERE member_account_id = $1)`, [accountId]);
