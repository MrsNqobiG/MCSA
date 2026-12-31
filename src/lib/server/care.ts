/**
 * #44 / A1-13 (AMENDMENT_02 item 11) — the care thread: the server contract (loop 1).
 *
 * A thread opens only for HIS OWN consented "I'm not safe": a Tier-1 help ticket he raised himself (source 'help', hint
 * 'not_safe', recorded on the ticket's 'created' event). Not for "someone else is in danger" (also Tier 1, but about
 * another person), and not for an anonymous ticket (raised_by NULL), which was never consented. Staff NEVER initiate
 * (F-008 staff_never_initiates); the thread exists only because HE raised the request.
 *
 * Who may act: the man (the ticket's raised_by), and the expert HOLDING THE LIVE CLAIM — claimed_by, read live every
 * time, so the lease and the backup expert are reused for free (ST5). A lapsed lease, or a different expert, is refused.
 * An expert's reply renews his lease as 'still_with_him' progress (recordProgress), so a man he is answering is never
 * handed to the backup mid-conversation ⟦CLINICIAN-UNSIGNED: whether a reply counts as contact⟧.
 *
 * Message bodies are sealed app-side (seal(), purpose 'care.message.content', a v2-only purpose that never falls back to
 * the unbound v1 reader; rowRef = the message id, made before the insert so the body can be bound to it). A body over
 * MAX is refused, never cut. A post and a read each write exactly one audit event — ids, role, count, and for a read the
 * reason (the CLAUDE.md §2 justification checkpoint) — never a message body. No AI, no lexicon, ever.
 *
 * M21: the pages are /care (his) and /expert/care/[id] (the claim holder's). He, and only he, can close a thread: the
 * expert can then write nothing more; if he writes again it opens again. His request to the team is untouched by either.
 * His own messages do NOT renew the expert's lease: a silent expert must still lose the claim (ST5) ⟦CLINICIAN-UNSIGNED⟧.
 *
 * NOT built: the ask-first invite nudge (#44/F-008, behind inviteEnabled), read receipts, and 'Seen by a counsellor'. Retention of care_messages is OPEN (config/retention.v0.json
 * perTypeRetention.care = null); deletion cascades from the ticket (rights.ts / the ON DELETE CASCADE in 0044).
 */
import type pg from 'pg';
import { waitAtMost } from './shutdown';
import { getPool } from './db';
import { canOpen, open as openField, NOT_READABLE, openOrLost, seal, wouldOpen } from './crypto';
import { auditEvent } from './audit';
import { recordProgress } from './triage';
import { pushTo } from './staff-push';
import { log } from './log';
import alerting from '../../../config/alerting.v0.json';
import { createHash, randomUUID } from 'node:crypto';

const PURPOSE = 'care.message.content';
const MAX = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type TicketRow = {
  raised_by: string | null;
  claimed_by: string | null;
  status: string;
  severity_tier: number | null;
  lease_until: Date | null;
  claimed_at: Date | null;
  created_meta: { source?: string; hint?: string } | null;
};

/** The ticket and its 'created' event's routing facts (source, hint), or null for a malformed or unknown id. */
async function loadTicket(ticketId: string): Promise<TicketRow | null> {
  if (!UUID.test(String(ticketId ?? ''))) return null;
  const { rows } = await getPool('clinical').query(
    `SELECT t.raised_by, t.claimed_by, t.status, t.severity_tier, t.lease_until, t.claimed_at, e.meta AS created_meta
       FROM clinical.crisis_tickets t
       LEFT JOIN clinical.ticket_events e ON e.ticket_id = t.id AND e.kind = 'created'
      WHERE t.id = $1 LIMIT 1`, [ticketId]);
  return rows[0] ?? null;
}

/** Does this ticket have a thread at all: his own consented Tier-1 "I'm not safe"? */
function hasThread(t: TicketRow | null): t is TicketRow {
  return !!t && t.raised_by !== null && t.severity_tier === 1 &&
    t.created_meta?.source === 'help' && t.created_meta?.hint === 'not_safe';
}

/**
 * The actor's role in this thread, or null if he is not a participant. The expert check reads claimed_by LIVE and
 * requires the claim to be live (status 'claimed', lease not lapsed), so a lapsed lease or a different expert is not a
 * participant — and a backup who later claims becomes one with no extra wiring.
 */
function participantRole(t: TicketRow, who: string): 'member' | 'expert' | null {
  if (t.raised_by && who === t.raised_by) return 'member';
  const claimLive = t.status === 'claimed' && t.claimed_by === who &&
    (t.lease_until === null || new Date(t.lease_until).getTime() > Date.now());
  return claimLive ? 'expert' : null;
}

type ThreadEvent = { kind: string } | undefined;
const LAST = `SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 AND kind IN ('thread_closed', 'thread_reopened') ORDER BY at DESC, id DESC LIMIT 1`;
const isClosed = async (ticketId: string) => ((await getPool('clinical').query(LAST, [ticketId])).rows[0] as ThreadEvent)?.kind === 'thread_closed';

export type OwnThread = { id: string; at: Date; closed: boolean };
/** His own requests that have a thread, newest first. Metadata only: nothing is decrypted. */
export async function ownThreads(accountId: string): Promise<OwnThread[]> {
  if (!UUID.test(String(accountId ?? ''))) return [];
  const { rows } = await getPool('clinical').query(
    `SELECT t.id, t.created_at AS at, COALESCE((SELECT x.kind = 'thread_closed' FROM clinical.ticket_events x
              WHERE x.ticket_id = t.id AND x.kind IN ('thread_closed', 'thread_reopened') ORDER BY x.at DESC, x.id DESC LIMIT 1), false) AS closed
       FROM clinical.crisis_tickets t
      WHERE t.raised_by = $1 AND t.severity_tier = 1
        AND EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'created' AND e.meta->>'source' = 'help' AND e.meta->>'hint' = 'not_safe')
      ORDER BY t.created_at DESC, t.id LIMIT 20`, [accountId]);
  return rows as OwnThread[];
}

/** He stops the messages. Only he can; true when the thread is his and is now closed. */
export async function closeThread(ticketId: string, accountId: string): Promise<boolean> {
  const t = await loadTicket(ticketId);
  if (!hasThread(t) || t.raised_by !== accountId) return false;
  if (await isClosed(ticketId)) return true;
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'thread_closed')`, [ticketId]);
  await waitAtMost(auditEvent(accountId, 'clinical.care_closed', { ticketId }), SHORT);
  return true;
}

/** Does this expert hold the live claim on a request that has a thread, and since when? null = he does not. */
export async function careHeldBy(ticketId: string, expertId: string): Promise<{ since: Date | null } | null> {
  const t = await loadTicket(ticketId);
  return hasThread(t) && participantRole(t, expertId) === 'expert' ? { since: t.claimed_at } : null;
}

/**
 * What is stored as client_ref: the page's one-time ref bound to the ticket, the sender and the exact words. So a double
 * tap is one message, and a kept copy of the page sent again with other words is a new message, never lost behind the
 * first. The ref is random and is not stored, so the stored value says nothing about the words.
 */
export function repeatRef(ref: string, ticketId: string, senderId: string, text: string): string {
  const h = createHash('sha256').update(JSON.stringify([ref.toLowerCase(), ticketId.toLowerCase(), senderId.toLowerCase(), text])).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Lines in the log beside the main one of a page. Each button of /care waits for the log 1.5 s for storing and this for showing the page, about 2 s in all, however slow that store is (L942) */
const SHORT = 300;
/** What can't be answered in this time counts as not known. The work itself goes on */
const within = <T>(work: Promise<T>, ms: number, otherwise: T): Promise<T> => { let t: ReturnType<typeof setTimeout>; return Promise.race([work.catch(() => otherwise), new Promise<T>((ok) => { t = setTimeout(() => ok(otherwise), ms); })]).finally(() => clearTimeout(t)); };
/** a second try: half of the 1.5 s for reading what the log has, also where no connection is free, and half for writing */
const HALF = 750;
/** Which of the steps after storing the audit log holds for this message: that it was posted, and that the professional was told of it. */
const stepsDone = async (actor: string, messageId: string, since: Date) => (await getPool('audit').query({ query_timeout: HALF,
  text: `SELECT event_type FROM audit.log WHERE event_type IN ('clinical.care_posted', 'clinical.care_told') AND actor = $1 AND at >= $2::timestamptz - interval '1 minute' AND meta->>'messageId' = $3`, values: [actor, since, messageId] } as pg.QueryConfig)).rows.map((r) => r.event_type as string);

export type PostResult = { ok: true; messageId: string } | { ok: false; reason: string };

/**
 * Post one message to a care thread. Refuses anything that is not a live participant's message on his own consented
 * "I'm not safe" thread, and any body over MAX (refused, never cut). Never throws for an anonymous, other-raised or
 * malformed ticket: it simply has no thread. With a clientRef, a repeat returns the first message (no second row).
 */
export async function postCareMessage(input: { ticketId: string; senderId: string; text: string; clientRef?: string }, tell: (who: string, line: string) => Promise<unknown> = (who, line) => pushTo(who, line, 'reply')): Promise<PostResult> {
  const text = String(input.text ?? '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > MAX) return { ok: false, reason: 'too_long' };
  const t = await loadTicket(input.ticketId);
  if (!hasThread(t)) return { ok: false, reason: 'no_thread' };
  const role = participantRole(t, input.senderId);
  if (!role) return { ok: false, reason: 'not_participant' };
  const cl = getPool('clinical');
  /** once the message is stored: what is not done yet. Each step has a line of its own, written after it, so a stop between them leaves only that one to do again */
  const after = (messageId: string, done: string[] = [], ms?: number) => waitAtMost(Promise.all([
    done.includes('clinical.care_posted') ? null : auditEvent(input.senderId, 'clinical.care_posted', { ticketId: input.ticketId, role, messageId }),
    tellHim(messageId, done)]), ms);
  /** the professional holding his request is told there is a message; with no live claim the alert ladder is already running. Never behind the audit log: that store may hang */
  const tellHim = async (messageId: string, done: string[]) => {
    if (role === 'member' && !done.includes('clinical.care_told') && t.claimed_by && participantRole(t, t.claimed_by) === 'expert') {
      const told = await Promise.resolve().then(() => tell(t.claimed_by as string, alerting.replyText)).catch(() => false);
      if (told === false) log.warn('care_reply_alert_failed'); // no line: his next try tells him again
      else await auditEvent(input.senderId, 'clinical.care_told', { ticketId: input.ticketId, messageId });
    }
  };
  /** L942: this message is stored already, by an earlier try or by one at the same moment, which may have failed or stopped after storing. What the log does not hold is done now. A log that can't be read never fails his retry, it only tells the professional once more */
  const again = async (m: { id: string; created_at: Date }): Promise<PostResult> => {
    await after(m.id, await within(stepsDone(input.senderId, m.id, m.created_at), HALF, []), HALF);
    return { ok: true, messageId: m.id };
  };
  const ref = input.clientRef && UUID.test(input.clientRef) ? repeatRef(input.clientRef, input.ticketId, input.senderId, text) : null;
  if (ref) {
    const prior = (await cl.query(`SELECT id, created_at FROM clinical.care_messages WHERE client_ref = $1 AND ticket_id = $2`, [ref, input.ticketId])).rows[0];
    if (prior) return again(prior);
  }
  const closed = await isClosed(input.ticketId);
  if (closed && role === 'expert') return { ok: false, reason: 'closed' };
  const id = randomUUID();
  const body = seal(PURPOSE, id, text); // first: with no key this throws, and then nothing may say he is still with him
  // the expert's reply renews his claim (ST5 progress) — and only while the claim is still his; if it lapsed between the
  // read above and now, he is not a participant any more and nothing is written
  if (role === 'expert') {
    const kept = await recordProgress(input.ticketId, input.senderId, 'still_with_him');
    if (!kept.ok) return { ok: false, reason: 'not_participant' };
  }
  // one statement: a thread he had stopped is open again exactly when his message is stored, or neither
  const ins = await cl.query(
    `WITH m AS (INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc, client_ref)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id, ticket_id),
     o AS (INSERT INTO clinical.ticket_events (ticket_id, kind) SELECT ticket_id, 'thread_reopened' FROM m WHERE $7)
     SELECT id FROM m`,
    [id, input.ticketId, role, input.senderId, body, ref, closed]);
  if (!ins.rows.length) {
    // a concurrent repeat with the same ref won the insert: its message is this request's message
    const won = (await cl.query(`SELECT id, created_at FROM clinical.care_messages WHERE client_ref = $1 AND ticket_id = $2`, [ref, input.ticketId])).rows[0];
    return again(won);
  }
  await after(id);
  return { ok: true, messageId: id };
}

/** only where a lockdown allows one read of this conversation (decrypt-guard.ts `once`): a reply can repeat what he said */
export const OUR_SIDE = '(An on-call professional wrote here. It is not shown during a security lockdown while his words cannot be opened.)'; // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
/** `lost`: the words did not open, and `text` is our line in their place, never his */
export type CareMessage = { role: 'member' | 'expert'; at: Date; text: string; lost: boolean };
export type ReadResult = { ok: true; messages: CareMessage[] } | { ok: false; reason: string };

/**
 * L942: looked at by the guard before it counts a read: does any word of HIS open? Yes when he has written
 * nothing. A professional's own reply never makes it a read: nothing of the man's was seen. The thread as it then stands, for a "no": every
 * message, who wrote it and when; the on-call team's own replies in full, so whoever takes over knows what he was told, unless `closed`.
 */
export async function threadOpens(ticketId: string): Promise<{ opens: () => boolean; replies: () => number; marked: (closed: boolean) => CareMessage[] }> {
  const { rows } = await getPool('clinical').query(`SELECT id, sender_role, created_at, body_enc FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [ticketId]);
  return {
    opens: () => { const his = rows.filter((r) => r.sender_role === 'member'); return !his.length || his.some((r) => canOpen(PURPOSE, r.id, r.body_enc)); },
    replies: () => rows.filter((r) => r.sender_role === 'expert' && wouldOpen(PURPOSE, r.id, r.body_enc)).length,
    marked: (closed) => rows.map((r) => {
      const lost = r.sender_role === 'member' || !wouldOpen(PURPOSE, r.id, r.body_enc);
      return { role: r.sender_role, at: r.created_at, text: lost ? NOT_READABLE : closed ? OUR_SIDE : openField(PURPOSE, r.id, r.body_enc), lost };
    })
  };
}

/**
 * Read a care thread. Needs a reason (the §2 justification checkpoint), refuses a non-participant, and writes exactly
 * one audit event per call — the ticket id, the reader's role, the count and the reason, never a message body.
 */
export async function readCareThread(input: { ticketId: string; readerId: string; reason: string }): Promise<ReadResult> {
  const reason = String(input.reason ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  const t = await loadTicket(input.ticketId);
  if (!hasThread(t)) return { ok: false, reason: 'no_thread' };
  const role = participantRole(t, input.readerId);
  if (!role) return { ok: false, reason: 'not_participant' };
  const { rows } = await getPool('clinical').query(
    `SELECT id, sender_role, created_at, body_enc FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [input.ticketId]);
  const messages: CareMessage[] = rows.map((r) => {
    return { role: r.sender_role, at: r.created_at, ...openOrLost(PURPOSE, r.id, r.body_enc) };
  });
  const read = auditEvent(input.readerId, 'clinical.care_read', { ticketId: input.ticketId, role, count: messages.length, reason: reason.slice(0, 200) });
  if (role === 'expert') await read; else await waitAtMost(read, SHORT); // a professional's read is written down before he sees it; a man reading his own page is not held by it
  return { ok: true, messages };
}
