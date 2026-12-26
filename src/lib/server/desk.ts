/**
 * PR-18, PR-10 — how a professional's part in a request ends, and what a reviewer decides about a distress item.
 *
 * Handing over: the one holding a request offers it to a named professional on call, with a note. He KEEPS it until the other
 * accepts, so the man is never between two people; a claim that runs out meanwhile goes back to the queue as always.
 * Closing: only by the one holding it, with an outcome, and only after somebody made contact or he ended the messages himself.
 * It ships OFF (closeOn): what "resolved" means is a clinician's decision. If he writes again it opens again (care.ts).
 * The distress queue: five outcomes, none chosen beforehand, one reviewer wins. Nothing here hides, removes or penalises a post,
 * and nothing tells the man that a word list matched.
 *
 * Notes are sealed (clinical store) and read through beforeDecrypt with a typed reason. Audit entries carry ids only. No AI, no lexicon.
 */
import { randomUUID } from 'node:crypto';
import cfg from '../../../config/crisis-desk.v0.json';
import worriedCfg from '../../../config/worried.v0.json';
import directory from '../../../docs/extracted/directory/published.json';
import { getPool } from './db';
import { seal, open } from './crypto';
import { auditEvent } from './audit';
import { beforeDecrypt, isHeld } from './decrypt-guard';
import { hasConsent } from './identity';
import { roster, tellOfRequests, tellStaff, tellThem, type Tell } from './on-call';
import { CHECK_IN, auditRaised, checkInLeaseSeconds, claimLeaseSeconds, handBack, heldOutOf, insertTicket, type Raised } from './triage';
import { CUT_SQL, THREAD_SQL } from './care';
import { addWorry, worryStored, type StoredWorry } from './worried';

const HANDOVER = 'ticket.handover.content', CLOSE = 'ticket.close.content', REVIEW = 'review.outcome.content';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** his live claim: `t` is the ticket, $1 the ticket, $2 the professional */
const HELD = `t.id = $1 AND t.status = 'claimed' AND t.claimed_by = $2 AND (t.lease_until IS NULL OR t.lease_until > now())`;
const note = (s: unknown) => String(s ?? '').trim();
type NoteProblem = 'note_required' | 'too_long';
const badNote = (n: string): NoteProblem | null => (!n ? 'note_required' : n.length > cfg.maxLetters ? 'too_long' : null);

export type Desk = {
  id: string; tier: number | null; since: Date; claimedAt: Date; renewBy: Date | null; contact: boolean;
  /** how he can be reached: his own messages, or not from here (he never asked himself, or sent it without his name) */
  route: 'messages' | 'did_not_ask' | 'no_name' | 'deleted'; heEnded: boolean; written: boolean;
  offered: { id: string; at: Date } | null; handedNote: { id: string; at: Date } | null;
};
/** N43: the request he holds. Routing facts only: nothing is decrypted. null = not his now. */
export async function deskTicket(id: string, expertId: string): Promise<Desk | null> {
  if (!UUID.test(id)) return null;
  const r = (await getPool('clinical').query(
    `SELECT t.id, t.severity_tier, t.created_at, t.claimed_at, t.lease_until, t.raised_by IS NOT NULL AS named, ${THREAD_SQL} AS thread, ${CUT_SQL} AS written, t.owner_gone_at IS NOT NULL AS gone,
            EXISTS (SELECT 1 FROM clinical.ticket_events p WHERE p.ticket_id = t.id AND p.kind = 'progress') AS contact,
            (SELECT x.kind FROM clinical.ticket_events x WHERE x.ticket_id = t.id AND x.kind IN ('thread_closed', 'thread_reopened') ORDER BY x.at DESC, x.id DESC LIMIT 1) AS last,
            (SELECT json_build_object('id', n.id, 'at', n.at) FROM clinical.ticket_notes n WHERE n.ticket_id = t.id AND n.kind = 'handover' AND n.answer IS NULL AND n.by_ref = $2) AS offered,
            (SELECT json_build_object('id', n.id, 'at', n.answered_at) FROM clinical.ticket_notes n WHERE n.ticket_id = t.id AND n.to_ref = $2 AND n.answer = 'accepted' ORDER BY n.answered_at DESC LIMIT 1) AS handed
       FROM clinical.crisis_tickets t WHERE ${HELD}`, [id, expertId])).rows[0];
  if (!r) return null;
  const dated = (x: { id: string; at: string } | null) => (x ? { id: x.id, at: new Date(x.at) } : null);
  return { id: r.id, tier: r.severity_tier, since: r.created_at, claimedAt: r.claimed_at, renewBy: r.lease_until, contact: r.contact,
    route: r.thread ? 'messages' : r.named ? 'did_not_ask' : r.gone ? 'deleted' : 'no_name', heEnded: r.last === 'thread_closed', written: r.written, offered: dated(r.offered), handedNote: dated(r.handed) };
}

/** L368: a request handed back from him because his reads are held is not his to claim again while they are. A failed check never blocks. */
export const claimBarred = async (id: string, expertId: string): Promise<boolean> => (await isHeld(expertId).catch(() => false)) && (await heldOutOf(id, expertId).catch(() => false));

/** Who can take it: on call now, not him, not the man himself, and not someone whose reads are held. Handles only, as staff see each other. */
export async function canTake(id: string, expertId: string): Promise<{ id: string; handle: string }[]> {
  if (!UUID.test(id)) return [];
  const him = (await getPool('clinical').query(`SELECT t.raised_by FROM clinical.crisis_tickets t WHERE ${HELD}`, [id, expertId])).rows[0];
  if (!him) return [];
  const ids = (await roster()).map((r) => r.id).filter((x) => x !== expertId && x !== him.raised_by);
  return (await getPool('operational').query(
    `SELECT a.id, a.handle FROM operational.accounts a WHERE a.id = ANY($1::uuid[])
        AND NOT EXISTS (SELECT 1 FROM operational.staff_holds h WHERE h.account_id = a.id AND h.released_at IS NULL) ORDER BY lower(a.handle)`, [ids])).rows;
}

export type OfferResult = { ok: true } | { ok: false; reason: NoteProblem | 'not_yours' | 'cannot_take' | 'already_offered' };
export async function offerHandover(input: { id: string; expertId: string; to: string; note: string }, tell: Tell = tellStaff): Promise<OfferResult> {
  const words = note(input.note), bad = badNote(words);
  if (bad) return { ok: false, reason: bad };
  if (!(await deskTicket(input.id, input.expertId))) return { ok: false, reason: 'not_yours' };
  if (!(await canTake(input.id, input.expertId)).some((x) => x.id === input.to)) return { ok: false, reason: 'cannot_take' };
  const noteId = randomUUID(), cl = await getPool('clinical').connect();
  try {
    await cl.query('BEGIN');
    if (!(await cl.query(`SELECT 1 FROM clinical.crisis_tickets t WHERE ${HELD} FOR UPDATE`, [input.id, input.expertId])).rowCount) {
      await cl.query('ROLLBACK'); return { ok: false, reason: 'not_yours' };
    }
    // an offer by someone who does not hold it any more is over
    await cl.query(`UPDATE clinical.ticket_notes SET answer = 'withdrawn', answered_at = now() WHERE ticket_id = $1 AND kind = 'handover' AND answer IS NULL AND by_ref <> $2`, [input.id, input.expertId]);
    const { rowCount } = await cl.query(
      `INSERT INTO clinical.ticket_notes (id, ticket_id, kind, by_ref, to_ref, note_enc) VALUES ($1, $2, 'handover', $3, $4, $5)
       ON CONFLICT (ticket_id) WHERE kind = 'handover' AND answer IS NULL DO NOTHING`, [noteId, input.id, input.expertId, input.to, seal(HANDOVER, noteId, words)]);
    await cl.query(rowCount ? 'COMMIT' : 'ROLLBACK');
    if (!rowCount) return { ok: false, reason: 'already_offered' };
  } catch (e) { await cl.query('ROLLBACK').catch(() => {}); throw e; } finally { cl.release(); }
  await auditEvent(input.expertId, 'ticket.handover_offered', { ticketId: input.id });
  await tellThem([input.to], tell);
  return { ok: true };
}
export async function withdrawHandover(id: string, expertId: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { rowCount } = await getPool('clinical').query(
    `UPDATE clinical.ticket_notes SET answer = 'withdrawn', answered_at = now() WHERE ticket_id = $1 AND by_ref = $2 AND kind = 'handover' AND answer IS NULL`, [id, expertId]);
  if (rowCount) await auditEvent(expertId, 'ticket.handover_withdrawn', { ticketId: id });
  return Boolean(rowCount);
}

const OFFER_LIVE = `n.kind = 'handover' AND n.answer IS NULL AND t.status = 'claimed' AND t.claimed_by = n.by_ref AND (t.lease_until IS NULL OR t.lease_until > now())`;
/** What others ask him to take, and what of his was taken over today. No words. */
export async function handoversFor(expertId: string): Promise<{ offers: { id: string; ticketId: string; tier: number | null; since: Date; at: Date }[]; taken: Date[] }> {
  const cl = getPool('clinical');
  const offers = (await cl.query(
    `SELECT n.id, n.ticket_id AS "ticketId", t.severity_tier AS tier, t.created_at AS since, n.at FROM clinical.ticket_notes n JOIN clinical.crisis_tickets t ON t.id = n.ticket_id
      WHERE n.to_ref = $1 AND ${OFFER_LIVE} ORDER BY t.severity_tier NULLS LAST, n.at`, [expertId])).rows;
  const taken = (await cl.query(
    `SELECT answered_at AS at FROM clinical.ticket_notes WHERE by_ref = $1 AND answer = 'accepted' AND answered_at > now() - interval '24 hours' ORDER BY answered_at DESC LIMIT 20`, [expertId])).rows;
  return { offers, taken: taken.map((r) => r.at) };
}
/** The answer of the one it was offered to. Accepting moves the claim in one step, with a new lease; a claim that lapsed first wins. */
export async function answerHandover(input: { noteId: string; expertId: string; accept: boolean }): Promise<{ ok: true; ticketId: string } | { ok: false; reason: 'gone' | 'held' }> {
  if (!UUID.test(input.noteId)) return { ok: false, reason: 'gone' };
  if (input.accept && (await isHeld(input.expertId))) return { ok: false, reason: 'held' }; // he could not read it
  const cl = await getPool('clinical').connect();
  let ticketId: string;
  try {
    await cl.query('BEGIN');
    const n = (await cl.query(
      `SELECT n.ticket_id FROM clinical.ticket_notes n JOIN clinical.crisis_tickets t ON t.id = n.ticket_id
        WHERE n.id = $1 AND n.to_ref = $2 AND ${OFFER_LIVE} FOR UPDATE`, [input.noteId, input.expertId])).rows[0];
    if (!n) { await cl.query('ROLLBACK'); return { ok: false, reason: 'gone' }; }
    ticketId = n.ticket_id;
    await cl.query(`UPDATE clinical.ticket_notes SET answer = $2, answered_at = now() WHERE id = $1`, [input.noteId, input.accept ? 'accepted' : 'declined']);
    if (input.accept) {
      await cl.query(
        `UPDATE clinical.crisis_tickets SET claimed_by = $2, claimed_at = now(),
                lease_until = CASE WHEN severity_tier = 1 THEN now() + make_interval(secs => $3) WHEN derived_from = '${CHECK_IN}' THEN now() + make_interval(secs => $4) END
          WHERE id = $1`, [ticketId, input.expertId, claimLeaseSeconds(), checkInLeaseSeconds()]);
      await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'handed_over', '{}'), ($1, 'claimed', $2)`, [ticketId, JSON.stringify({ expertId: input.expertId })]);
    }
    await cl.query('COMMIT');
  } catch (e) { await cl.query('ROLLBACK').catch(() => {}); throw e; } finally { cl.release(); }
  await auditEvent(input.expertId, input.accept ? 'ticket.handed_over' : 'ticket.handover_declined', { ticketId });
  return { ok: true, ticketId };
}
/** The note that came with a request he took over: with a reason, logged first, through the same guard as every other read. */
export async function readHandoverNote(input: { id: string; expertId: string; reason: string }): Promise<{ ok: true; text: string } | { ok: false; reason: 'reason_required' | 'not_yours' | 'refused' }> {
  const reason = note(input.reason).slice(0, 200);
  if (!reason) return { ok: false, reason: 'reason_required' };
  const t = await deskTicket(input.id, input.expertId);
  if (!t?.handedNote) return { ok: false, reason: 'not_yours' };
  const d = await beforeDecrypt({ accountId: input.expertId, role: 'expert' }, { ticketId: input.id, reason, claimed: true, claimedSince: t.claimedAt });
  if (!d.ok) return { ok: false, reason: 'refused' };
  const row = (await getPool('clinical').query(`SELECT note_enc FROM clinical.ticket_notes WHERE id = $1`, [t.handedNote.id])).rows[0];
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [input.id, JSON.stringify({ by: input.expertId })]);
  return { ok: true, text: open(HANDOVER, t.handedNote.id, row.note_enc) };
}

/** He can't stay with the man, and nobody has taken over: the request waits for the others again, whatever its kind, and they are told. */
export async function giveBack(id: string, expertId: string, tell: Tell = tellStaff): Promise<boolean> {
  const back = await handBack(id, expertId, 'gave_back');
  if (!back) return false;
  await withdrawHandover(id, expertId);
  if (back.tier !== 1) await tellOfRequests([id], tell, { not: expertId }); // Tier 1: the alert ladder starts again by itself
  return true;
}

export type CloseResult = { ok: true } | { ok: false; reason: NoteProblem | 'off' | 'not_yours' | 'no_outcome' | 'no_contact' | 'unanswered' };
export async function closeTicket(input: { id: string; expertId: string; outcome: string; note: string }): Promise<CloseResult> {
  if (!cfg.closeOn) return { ok: false, reason: 'off' };
  if (!cfg.outcomes.some((o) => o.id === input.outcome)) return { ok: false, reason: 'no_outcome' };
  const words = note(input.note), bad = badNote(words);
  if (bad) return { ok: false, reason: bad };
  const cl = await getPool('clinical').connect();
  try {
    if (!UUID.test(input.id)) return { ok: false, reason: 'not_yours' };
    await cl.query('BEGIN');
    // the row's lock first: a message he is sending now (its foreign key needs this row) is seen below, or waits and opens the request again
    const held = (await cl.query(`SELECT 1 FROM clinical.crisis_tickets t WHERE ${HELD} FOR UPDATE`, [input.id, input.expertId])).rowCount;
    const met = held && (await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind IN ('progress', 'thread_closed') LIMIT 1`, [input.id])).rowCount;
    if (!met) { await cl.query('ROLLBACK'); return { ok: false, reason: held ? 'no_contact' : 'not_yours' }; }
    // his last message has no answer yet, and he did not end the messages after it
    const waits = (await cl.query(
      `SELECT 1 FROM (SELECT sender_role, created_at FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1) m
        WHERE m.sender_role = 'member' AND NOT EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = $1 AND e.kind = 'thread_closed' AND e.at >= m.created_at)`, [input.id])).rowCount;
    if (waits) { await cl.query('ROLLBACK'); return { ok: false, reason: 'unanswered' }; }
    const noteId = randomUUID();
    await cl.query(`UPDATE clinical.ticket_notes SET answer = 'withdrawn', answered_at = now() WHERE ticket_id = $1 AND kind = 'handover' AND answer IS NULL`, [input.id]);
    await cl.query(`INSERT INTO clinical.ticket_notes (id, ticket_id, kind, by_ref, outcome, note_enc) VALUES ($1, $2, 'close', $3, $4, $5)`, [noteId, input.id, input.expertId, input.outcome, seal(CLOSE, noteId, words)]);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed', claimed_by = NULL, claimed_at = NULL, lease_until = NULL WHERE id = $1`, [input.id]);
    await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'closed')`, [input.id]);
    await cl.query('COMMIT');
  } catch (e) { await cl.query('ROLLBACK').catch(() => {}); throw e; } finally { cl.release(); }
  await auditEvent(input.expertId, 'ticket.closed', { ticketId: input.id });
  return { ok: true };
}

/** PR-10. Services a man may be pointed to: only listed ones with a check date. None listed: the choice is not offered. */
export const services = (): { id: string; name: string }[] =>
  (directory as { id?: string; name?: string; verified_on?: string }[]).filter((d) => d.id && d.name && d.verified_on).map((d) => ({ id: d.id as string, name: d.name as string }));

export type ReviewInput = { itemId: string; reviewer: { accountId: string; role: string }; outcome: string; tier?: number; hours?: number; service?: string; reason?: string };
export type ReviewResult = { ok: true } | { ok: false; reason: 'no_outcome' | 'gone' | 'no_consent' | 'pick_tier' | 'bad_hours' | 'no_service' | 'off' | 'own_post' | NoteProblem };
export async function decideReview(input: ReviewInput, tell: Tell = tellStaff): Promise<ReviewResult> {
  const { outcome, reviewer } = input, words = note(input.reason);
  if (!UUID.test(input.itemId)) return { ok: false, reason: 'gone' };
  if (!['professional', 'invite', 'refer', 'waiting', 'none'].includes(outcome)) return { ok: false, reason: 'no_outcome' };
  if (words.length > cfg.maxLetters) return { ok: false, reason: 'too_long' };
  if (outcome === 'none' && !words) return { ok: false, reason: 'note_required' };
  if (outcome === 'professional' && input.tier !== 1 && input.tier !== 2) return { ok: false, reason: 'pick_tier' };
  const { min, max } = cfg.followUpHours;
  if (outcome === 'waiting' && !(Number.isInteger(input.hours) && input.hours! >= min && input.hours! <= max)) return { ok: false, reason: 'bad_hours' };
  const service = outcome === 'refer' ? services().find((s) => s.id === input.service) : undefined;
  if (outcome === 'refer' && !service) return { ok: false, reason: 'no_service' };
  if (outcome === 'invite' && !worriedCfg.askOn) return { ok: false, reason: 'off' };
  const pool = getPool('clinical');
  const item = (await pool.query(`SELECT account_ref FROM clinical.review_items WHERE id = $1 AND queue = 'distress' AND status = 'open'`, [input.itemId])).rows[0];
  if (!item) return { ok: false, reason: 'gone' };
  const him = item.account_ref as string;
  if (him === reviewer.accountId) return { ok: false, reason: 'own_post' };
  // his name goes on a crisis request only with his consent (POPIA s26/s27), read now
  if (outcome === 'professional' && !(await hasConsent(him, 'crisis_features'))) return { ok: false, reason: 'no_consent' };

  let raised: Raised | null = null, worry: StoredWorry | null = null;
  const cl = await pool.connect();
  try {
    await cl.query('BEGIN');
    // the row's lock: two reviewers cannot both decide
    if (!(await cl.query(`SELECT 1 FROM clinical.review_items WHERE id = $1 AND status = 'open' FOR UPDATE`, [input.itemId])).rowCount) { await cl.query('ROLLBACK'); return { ok: false, reason: 'gone' }; }
    if (outcome === 'professional') raised = await insertTicket(cl, { raisedBy: him, source: 'composer', hint: 'review', tier: input.tier as 1 | 2 });
    if (outcome === 'invite') worry = await addWorry(cl, { by: reviewer.accountId, about: him, note: words, from: 'staff', ref: null }); // with the decision, or neither
    const kept = service ? `${service.name}${words ? `: ${words}` : ''}` : words;
    await cl.query(
      `UPDATE clinical.review_items SET outcome = $2, outcome_note_enc = $3, follow_up_at = CASE WHEN $2 = 'waiting' THEN now() + make_interval(hours => $4) END, ticket_ref = $5,
              status = CASE WHEN $2 = 'waiting' THEN 'open' ELSE 'reviewed' END, reviewed_by = $6, reviewed_at = now() WHERE id = $1`,
      [input.itemId, outcome, kept ? seal(REVIEW, input.itemId, kept) : null, input.hours ?? 0, raised?.ticketId ?? null, reviewer.accountId]);
    await cl.query('COMMIT');
  } catch (e) { await cl.query('ROLLBACK').catch(() => {}); throw e; } finally { cl.release(); }
  await auditEvent(reviewer.accountId, 'review.decided', { itemId: input.itemId });
  if (raised) {
    await auditRaised(null, raised); // his own log must not say that he raised it
    if (!raised.broadcast) await tellOfRequests([raised.ticketId], tell);
  }
  if (worry) await worryStored(reviewer.accountId, worry, tell);
  return { ok: true };
}
/** What a reviewer wrote about an item that came back after "Waiting": with a reason, logged first and counted, never opened by the list itself. */
export async function openReviewNote(input: { itemId: string; reviewer: { accountId: string; role: string }; reason: string }): Promise<{ ok: true; text: string } | { ok: false; reason: 'reason_required' | 'gone' | 'refused' }> {
  const reason = note(input.reason).slice(0, 200);
  if (!reason) return { ok: false, reason: 'reason_required' };
  if (!UUID.test(input.itemId)) return { ok: false, reason: 'gone' };
  const enc = (await getPool('clinical').query(`SELECT outcome_note_enc FROM clinical.review_items WHERE id = $1 AND queue = 'distress' AND status = 'open'`, [input.itemId])).rows[0]?.outcome_note_enc as Buffer | undefined;
  if (!enc) return { ok: false, reason: 'gone' };
  const d = await beforeDecrypt({ accountId: input.reviewer.accountId, role: input.reviewer.role }, { kind: 'review', subject: input.itemId, reason });
  if (!d.ok) return { ok: false, reason: 'refused' };
  return { ok: true, text: open(REVIEW, input.itemId, enc) };
}

export type LastAlert = { ticketId: string; tier: number | null; since: Date; state: 'waiting' | 'yours' | 'taken' | 'closed' };
/** PR-07: the request behind the newest alert that was really sent to him in the last day, and how many wait now. */
export async function lastAlertFor(expertId: string): Promise<{ alert: LastAlert | null; waiting: number }> {
  const cl = getPool('clinical');
  const alert = (await cl.query(
    `SELECT t.id AS "ticketId", t.severity_tier AS tier, t.created_at AS since,
            CASE WHEN t.status = 'closed' THEN 'closed' WHEN t.status <> 'claimed' THEN 'waiting' WHEN t.claimed_by = $1 THEN 'yours' ELSE 'taken' END AS state
       FROM clinical.alert_outbox o JOIN clinical.crisis_tickets t ON t.id = o.ticket_id
      WHERE o.recipient = $1 AND o.status = 'sent' AND o.sent_at > now() - interval '24 hours' ORDER BY o.sent_at DESC, o.id DESC LIMIT 1`, [expertId])).rows[0] ?? null;
  const waiting = (await cl.query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE status IN ('open', 'broadcast', 'fallback')`)).rows[0].n as number;
  return { alert, waiting };
}
