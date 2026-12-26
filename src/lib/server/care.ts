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
 * The one other way in (operator, 19 Oct; HP-06): his own yes to "Someone from MCSA would like to check in. Open to it?". Only
 * worried.ts answerCheckIn writes that ticket's derived_from, after his consent is stored; a request can't claim it for itself.
 *
 * NOT built: read receipts, and 'Seen by a counsellor'. Retention of care_messages is OPEN (config/retention.v0.json
 * perTypeRetention.care = null); deletion cascades from the ticket, and what stays
 * in a kept request is in rights.ts purgeClinical.
 */
import { getPool } from './db';
import { seal, open } from './crypto';
import { auditEvent } from './audit';
import { CHECK_IN, recordProgress, openAgain, tellReopened } from './triage';
import { pushTo } from './staff-push';
import { log } from './log';
import { lastMorning } from './morning';
import { lines, notify } from './notifications';
import followCfg from '../../../config/follow-up.v0.json';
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
  derived_from: string | null;
  written: boolean;
  owner_gone_at: Date | null;
};

/** The ticket and its 'created' event's routing facts (source, hint), or null for a malformed or unknown id. */
async function loadTicket(ticketId: string): Promise<TicketRow | null> {
  if (!UUID.test(String(ticketId ?? ''))) return null;
  const { rows } = await getPool('clinical').query(
    `SELECT t.raised_by, t.claimed_by, t.status, t.severity_tier, t.lease_until, t.claimed_at, t.derived_from, t.owner_gone_at, e.meta AS created_meta,
            EXISTS (SELECT 1 FROM clinical.care_messages m WHERE m.ticket_id = t.id) AS written
       FROM clinical.crisis_tickets t
       LEFT JOIN clinical.ticket_events e ON e.ticket_id = t.id AND e.kind = 'created'
      WHERE t.id = $1 LIMIT 1`, [ticketId]);
  return rows[0] ?? null;
}

/** Does this ticket have a thread at all: his own consented Tier-1 "I'm not safe", or his yes to a check-in? */
function hasThread(t: TicketRow | null): t is TicketRow {
  return !!t && t.raised_by !== null && (t.derived_from === CHECK_IN || (t.severity_tier === 1 &&
    t.created_meta?.source === 'help' && t.created_meta?.hint === 'not_safe'));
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

/** The same rule as hasThread, for a list: `t` is the ticket's alias. */
export const THREAD_SQL = `(t.raised_by IS NOT NULL AND (t.derived_from = '${CHECK_IN}' OR (t.severity_tier = 1
        AND EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'created' AND e.meta->>'source' = 'help' AND e.meta->>'hint' = 'not_safe'))))`;

/** He deleted his account and the request stayed without his name (rights.ts), with messages in it. Read only. */
const isCut = (t: TicketRow | null): t is TicketRow => !!t && t.owner_gone_at !== null && t.written;
export const CUT_SQL = `(t.owner_gone_at IS NOT NULL AND EXISTS (SELECT 1 FROM clinical.care_messages cm WHERE cm.ticket_id = t.id))`;

type ThreadEvent = { kind: string } | undefined;
const LAST = `SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 AND kind IN ('thread_closed', 'thread_reopened') ORDER BY at DESC, id DESC LIMIT 1`;
const isClosed = async (ticketId: string, db: Pick<ReturnType<typeof getPool>, 'query'> = getPool('clinical')) => ((await db.query(LAST, [ticketId])).rows[0] as ThreadEvent)?.kind === 'thread_closed';

/** saidYes: it opened with his yes to a check-in, so no page may say he asked for help. */
export type OwnThread = { id: string; at: Date; closed: boolean; saidYes: boolean; held: 'yes' | 'no' | 'closed' };
/** His own requests that have a thread, newest first. Metadata only: nothing is decrypted. */
export async function ownThreads(accountId: string): Promise<OwnThread[]> {
  if (!UUID.test(String(accountId ?? ''))) return [];
  const { rows } = await getPool('clinical').query(
    `SELECT t.id, t.created_at AS at, t.derived_from IS NOT DISTINCT FROM '${CHECK_IN}' AS "saidYes", COALESCE((SELECT x.kind = 'thread_closed' FROM clinical.ticket_events x
              WHERE x.ticket_id = t.id AND x.kind IN ('thread_closed', 'thread_reopened') ORDER BY x.at DESC, x.id DESC LIMIT 1), false) AS closed,
            CASE WHEN t.status = 'closed' THEN 'closed' WHEN t.status = 'claimed' AND (t.lease_until IS NULL OR t.lease_until > now()) THEN 'yes' ELSE 'no' END AS held
       FROM clinical.crisis_tickets t
      WHERE t.raised_by = $1 AND ${THREAD_SQL}
      ORDER BY t.created_at DESC, t.id LIMIT 20`, [accountId]);
  return rows as OwnThread[];
}

/** He stops the messages. Only he can; true when the thread is his and is now closed. */
export async function closeThread(ticketId: string, accountId: string): Promise<boolean> {
  const t = await loadTicket(ticketId);
  if (!hasThread(t) || t.raised_by !== accountId) return false;
  if (await isClosed(ticketId)) return true;
  await getPool('clinical').query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'thread_closed')`, [ticketId]);
  await auditEvent(accountId, 'clinical.care_closed', { ticketId });
  return true;
}

/** Does this expert hold the live claim on a request that has a thread, since when, and how did it open? null = he does not. him: null = he deleted his account. */
export async function careHeldBy(ticketId: string, expertId: string): Promise<{ since: Date | null; saidYes: boolean; him: string | null } | null> {
  const t = await loadTicket(ticketId);
  return (hasThread(t) || isCut(t)) && participantRole(t, expertId) === 'expert' ? { since: t.claimed_at, saidYes: t.derived_from === CHECK_IN, him: t.raised_by } : null;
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

export type PostResult = { ok: true; messageId: string } | { ok: false; reason: string };

/**
 * Post one message to a care thread. Refuses anything that is not a live participant's message on his own consented
 * "I'm not safe" thread, and any body over MAX (refused, never cut). Never throws for an anonymous, other-raised or
 * malformed ticket: it simply has no thread. With a clientRef, a repeat returns the first message (no second row).
 */
export async function postCareMessage(input: { ticketId: string; senderId: string; text: string; clientRef?: string; gentleAfter?: string }, tell: (who: string, line: string) => Promise<unknown> = (who, line) => pushTo(who, line, 'reply')): Promise<PostResult> {
  const text = String(input.text ?? '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > MAX) return { ok: false, reason: 'too_long' };
  const t = await loadTicket(input.ticketId);
  if (!hasThread(t)) return { ok: false, reason: 'no_thread' };
  const role = participantRole(t, input.senderId);
  if (!role) return { ok: false, reason: 'not_participant' };
  const cl = getPool('clinical');
  // PR-16: one gentle message after each message of his, whoever sends it and however often
  const gentle = input.gentleAfter !== undefined;
  const ref = gentle ? repeatRef(input.gentleAfter as string, input.ticketId, input.ticketId, 'gentle') : input.clientRef && UUID.test(input.clientRef) ? repeatRef(input.clientRef, input.ticketId, input.senderId, text) : null;
  if (ref) {
    const prior = (await cl.query(`SELECT id FROM clinical.care_messages WHERE client_ref = $1 AND ticket_id = $2`, [ref, input.ticketId])).rows[0];
    if (prior) return { ok: true, messageId: prior.id };
  }
  if (role === 'expert' && (await isClosed(input.ticketId))) return { ok: false, reason: 'closed' };
  // the expert's reply renews his claim (ST5 progress) — and only while the claim is still his; if it lapsed between the
  // read above and now, he is not a participant any more and nothing is written
  if (role === 'expert') {
    const kept = await recordProgress(input.ticketId, input.senderId, 'still_with_him');
    if (!kept.ok) return { ok: false, reason: 'not_participant' };
  }
  const id = randomUUID();
  const body = seal(PURPOSE, id, text);
  // PR-17: the first message of a professional to a man who asked before this morning
  const add = (db: Pick<typeof cl, 'query'>) => db.query(
    `INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc, client_ref, created_at, kind)
     VALUES ($1, $2, $3, $4, $5, $6, clock_timestamp(), CASE WHEN $7 THEN 'gentle' WHEN $3::text = 'expert' AND $8::timestamptz > (SELECT created_at FROM clinical.crisis_tickets WHERE id = $2)
       AND NOT EXISTS (SELECT 1 FROM clinical.care_messages WHERE ticket_id = $2 AND sender_role = 'expert') THEN 'morning' END) ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id, kind`,
    [id, input.ticketId, role, input.senderId, body, ref, gentle, lastMorning()]);
  let ins, back: Awaited<ReturnType<typeof openAgain>> = null;
  if (!gentle && role === 'expert') ins = await add(cl);
  else {
    // under the request's lock, whole or not at all. His own message opens again what was closed, also while he was writing (PR-18): were that saved
    // apart and lost, his second press would find the message there, say it went, and nobody would know. Timed when it is written, not when it
    // began to wait, so it counts as newer than an ending it waited for.
    // A gentle message is for a silence: if he has written since, it never goes
    const tx = await cl.connect();
    try {
      await tx.query('BEGIN');
      await tx.query(`SELECT 1 FROM clinical.crisis_tickets WHERE id = $1 FOR UPDATE`, [input.ticketId]);
      const last = gentle && ((await tx.query(`SELECT id FROM clinical.care_messages WHERE ticket_id = $1 AND sender_role = 'member' ORDER BY created_at DESC, id DESC LIMIT 1`, [input.ticketId])).rows[0]?.id ?? input.ticketId);
      if (gentle && last !== input.gentleAfter) { await tx.query('ROLLBACK'); return { ok: false, reason: 'he_waits' }; }
      ins = await add(tx);
      if (role === 'member' && ins.rows.length) {
        back = await openAgain(input.ticketId, tx);
        if (await isClosed(input.ticketId, tx)) await tx.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, at) VALUES ($1, 'thread_reopened', clock_timestamp())`, [input.ticketId]);
      }
      await tx.query('COMMIT');
    } catch (e) { await tx.query('ROLLBACK').catch(() => {}); throw e; } finally { tx.release(); }
  }
  if (!ins.rows.length) {
    // a concurrent repeat with the same ref won the insert: its message is this request's message
    const won = (await cl.query(`SELECT id FROM clinical.care_messages WHERE client_ref = $1 AND ticket_id = $2`, [ref, input.ticketId])).rows[0];
    return { ok: true, messageId: won.id };
  }
  if (back) await tellReopened(back); // the team is alerted
  await auditEvent(input.senderId, 'clinical.care_posted', { ticketId: input.ticketId, role, messageId: id });
  if (ins.rows[0].kind && followCfg.tellHimOn && t.raised_by) await notify(t.raised_by, 'System', lines.care(), null, 'care'); // HP-10
  // the professional holding his request is told there is a message; with no live claim the alert ladder is already running
  if (role === 'member' && t.claimed_by && participantRole(t, t.claimed_by) === 'expert') {
    await Promise.resolve().then(() => tell(t.claimed_by as string, alerting.replyText)).catch(() => { log.warn('care_reply_alert_failed'); });
  }
  return { ok: true, messageId: id };
}

export type CareMessage = { role: 'member' | 'expert'; at: Date; text: string; gentle: boolean };
export type ReadResult = { ok: true; messages: CareMessage[] } | { ok: false; reason: string };

/**
 * Read a care thread. Needs a reason (the §2 justification checkpoint), refuses a non-participant, and writes exactly
 * one audit event per call — the ticket id, the reader's role, the count and the reason, never a message body.
 */
export async function readCareThread(input: { ticketId: string; readerId: string; reason: string }): Promise<ReadResult> {
  const reason = String(input.reason ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  const t = await loadTicket(input.ticketId);
  if (!hasThread(t) && !isCut(t)) return { ok: false, reason: 'no_thread' };
  const role = participantRole(t, input.readerId);
  if (!role) return { ok: false, reason: 'not_participant' };
  const { rows } = await getPool('clinical').query(
    `SELECT id, sender_role, created_at, body_enc, kind FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [input.ticketId]);
  const messages: CareMessage[] = rows.map((r) => ({ role: r.sender_role, at: r.created_at, text: open(PURPOSE, r.id, r.body_enc), gentle: r.kind === 'gentle' }));
  await auditEvent(input.readerId, 'clinical.care_read', { ticketId: input.ticketId, role, count: messages.length, reason: reason.slice(0, 200) });
  return { ok: true, messages };
}
