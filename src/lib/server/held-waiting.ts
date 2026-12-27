/**
 * F301 — "Held, and no answer yet" (operator, 27 Dec: "Yes, build it"): requests a professional holds, whose man still waits for an answer,
 * the longest wait first. Urgency and times only: nothing is decrypted, and no name, id or professional leaves this file.
 * He waits from his first message since the last answer (a second message never makes his wait look shorter), or from the moment the request was
 * taken when he has written nothing. An answer is a professional's message, or first contact recorded: some requests have no messages.
 * "Still with him" is not an answer; it shows as a time. It takes nothing from anybody, and tells nobody.
 */
import { getPool } from './db';

export type HeldWaiting = { tier: number | null; since: Date; written: boolean; stillAt: Date | null };

export async function heldWaiting(): Promise<HeldWaiting[]> {
  const { rows } = await getPool('clinical').query(
    `/* held-waiting */ SELECT t.severity_tier AS tier, COALESCE(his.at, t.claimed_at) AS since, his.at IS NOT NULL AS written,
            (SELECT max(e.at) FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress' AND e.meta->>'kind' = 'still_with_him' AND e.at >= t.claimed_at) AS "stillAt"
       FROM clinical.crisis_tickets t
       CROSS JOIN LATERAL (SELECT GREATEST(
         (SELECT max(m.created_at) FROM clinical.care_messages m WHERE m.ticket_id = t.id AND m.sender_role = 'expert'),
         (SELECT max(e.at) FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress' AND e.meta->>'kind' = 'contact')) AS at) answer
       CROSS JOIN LATERAL (SELECT min(m.created_at) AS at FROM clinical.care_messages m
         WHERE m.ticket_id = t.id AND m.sender_role = 'member' AND m.created_at > COALESCE(answer.at, '-infinity')) his
      WHERE t.status = 'claimed' AND (his.at IS NOT NULL OR answer.at IS NULL OR answer.at < t.claimed_at)
      ORDER BY since, t.id`);
  return rows as HeldWaiting[];
}
