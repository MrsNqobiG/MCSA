/**
 * PR-16, PR-17, HP-10, HP-11 — following up. A person sends every message here; nothing goes to a man by itself.
 * From last night: a request with messages that nobody took before the morning. Following it up is a claim, first to claim.
 * Quiet: one gentle message per silence, the same words for everyone, only after the time a clinician sets (null = off).
 */
import cfg from '../../../config/follow-up.v0.json';
import { getPool } from './db';
import { THREAD_SQL, careHeldBy, postCareMessage } from './care';
import { claimBarred } from './desk';
import { lastMorning } from './morning';
import { claimResult } from './triage';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HE_ENDED = `COALESCE((SELECT x.kind = 'thread_closed' FROM clinical.ticket_events x WHERE x.ticket_id = t.id AND x.kind IN ('thread_closed', 'thread_reopened') ORDER BY x.at DESC, x.id DESC LIMIT 1), false)`;

export type FromLastNight = { id: string; tier: number | null; since: Date };
/** Tier 1 first, then the one waiting longest. No name, no words. */
export async function fromLastNight(): Promise<FromLastNight[]> {
  // ponytail: a plain cap; page it when 200 really wait
  return (await getPool('clinical').query(
    `SELECT t.id, t.severity_tier AS tier, t.created_at AS since FROM clinical.crisis_tickets t
      WHERE t.status IN ('open', 'broadcast', 'fallback') AND t.created_at < $1 AND ${THREAD_SQL} AND NOT ${HE_ENDED}
      ORDER BY t.severity_tier NULLS LAST, t.created_at, t.id LIMIT 200`, [lastMorning()])).rows;
}
/** The same claim as on the queue, with the same bar for someone whose reads are held. */
export async function followUp(ticketId: string, expertId: string): Promise<'yours' | 'taken' | 'gone' | 'held'> {
  if (await claimBarred(ticketId, expertId)) return 'held';
  const r = await claimResult(ticketId, expertId);
  return r === 'won' ? 'yours' : r;
}
/** The suggested first line, while no professional has written to him and his request is from before this morning. */
export async function morningLine(ticketId: string, expertId: string): Promise<string | null> {
  if (!(await careHeldBy(ticketId, expertId))?.him) return null; // not his, or the man deleted his account
  const r = await getPool('clinical').query(
    `SELECT 1 FROM clinical.crisis_tickets t WHERE t.id = $1 AND t.created_at < $2 AND NOT EXISTS (SELECT 1 FROM clinical.care_messages m WHERE m.ticket_id = t.id AND m.sender_role = 'expert')`, [ticketId, lastMorning()]);
  return r.rowCount ? cfg.morning : null;
}

export type Quiet = {
  /** when he last wrote; null = he has not written */
  his: Date | null; ours: Date | null;
  /** the gentle message of this silence */
  sent: Date | null; can: boolean; why: 'off' | 'closed' | 'he_waits' | 'already_sent' | 'too_soon' | null; hisId: string | null;
};
/** PR-16: how long it has been quiet, for the one who holds it. Times only: nothing is decrypted. */
export async function quiet(ticketId: string, expertId: string): Promise<Quiet | null> {
  if (!UUID.test(ticketId) || !(await careHeldBy(ticketId, expertId))?.him) return null;
  const hours = cfg.gentleAfterHours as number | null;
  const r = (await getPool('clinical').query(
    `WITH m AS (SELECT * FROM clinical.care_messages WHERE ticket_id = $1), his AS (SELECT id, created_at FROM m WHERE sender_role = 'member' ORDER BY created_at DESC, id DESC LIMIT 1),
          ours AS (SELECT created_at FROM m WHERE sender_role = 'expert' ORDER BY created_at DESC, id DESC LIMIT 1)
     SELECT (SELECT id FROM his) AS "hisId", (SELECT created_at FROM his) AS his, (SELECT created_at FROM ours) AS ours,
            (SELECT max(created_at) FROM m WHERE kind = 'gentle' AND created_at > COALESCE((SELECT created_at FROM his), '-infinity')) AS sent,
            (SELECT created_at FROM ours) <= now() - make_interval(hours => $2) AS due, ${HE_ENDED} AS ended
       FROM clinical.crisis_tickets t WHERE t.id = $1`, [ticketId, hours ?? 0])).rows[0];
  if (!r) return null;
  const why = hours === null ? 'off' : r.ended ? 'closed' : !r.ours || (r.his && r.his > r.ours) ? 'he_waits' : r.sent ? 'already_sent' : !r.due ? 'too_soon' : null;
  return { his: r.his, ours: r.ours, sent: r.sent, hisId: r.hisId, why, can: why === null };
}
export async function sendGentle(ticketId: string, expertId: string): Promise<{ ok: true } | { ok: false; reason: 'not_yours' | NonNullable<Quiet['why']> }> {
  const q = await quiet(ticketId, expertId);
  if (!q) return { ok: false, reason: 'not_yours' };
  if (q.why) return { ok: false, reason: q.why };
  const sent = await postCareMessage({ ticketId, senderId: expertId, text: cfg.gentle, gentleAfter: q.hisId ?? ticketId });
  return sent.ok ? { ok: true } : { ok: false, reason: sent.reason === 'closed' || sent.reason === 'he_waits' ? sent.reason : 'not_yours' };
}
