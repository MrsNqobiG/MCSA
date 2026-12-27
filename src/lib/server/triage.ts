import triageCfg from '../../../config/triage.v0.json';
import worriedCfg from '../../../config/worried.v0.json';
import { getPool } from './db';
import { encryptField } from './crypto';
import { auditEvent } from './audit';
import { log } from './log';
import type pg from 'pg';
import { runOnce } from './run-once';
import { tellOfRequests } from './on-call';

/**
 * The crisis spine (M1). Human-gated by construction: the lexicon PRE-SORTS ONLY —
 * it never blocks a post and never makes the safety decision; every ticket lands in
 * front of humans (on-call experts / the queue). All thresholds come from
 * config/*.v0.json, which is ⟦CLINICIAN-UNSIGNED⟧ and says so.
 *
 * The pre-sort itself lives in ONE place, src/lib/lexicon.js (used by posts.ts, the composer card and
 * the red-team tool). L58: an older second matcher here, which no post ever went through, was removed;
 * tests/tier1/crisis-spine.test.ts now fails if a second copy appears anywhere in src.
 */

export type TicketSource = 'composer' | 'checkin' | 'help' | 'dm' | 'manual';

/** a mood tap names its mood (checkin.ts). One that names none, or a danger, is not a mood tap: nobody has assessed it */
const moodTap = (source: TicketSource, hint?: string) => source === 'checkin' && !!hint && hint !== 'not_safe' && hint !== 'other_danger';

export function defaultTier(source: TicketSource, hint?: string): number | null {
  const d = triageCfg.sourceDefaults as Record<string, number>;
  if (source === 'help' && hint === 'not_safe') return d.help_not_safe;
  if (source === 'help' && hint === 'other_danger') return d.help_other_danger;
  if (source === 'checkin' && hint === 'heavy') return d.checkin_heavy;
  if (source === 'composer') return d.composer_lexicon_match;
  if (moodTap(source, hint) || hint === 'check_in_yes') return null; // a mood tap alone, and a yes to a check-in, are never urgent by default
  return d.unassessed; // F284 (operator, 8 Dec): nobody has said how serious it is, so it is treated as urgent
}

/** its tier is only the default for "nobody has said": the list says so (F284) */
const unassessed = (o: RaiseOpts) => o.tier === undefined && !(o.source === 'composer' || moodTap(o.source, o.hint) || o.hint === 'check_in_yes' || (o.source === 'help' && (o.hint === 'not_safe' || o.hint === 'other_danger')));

export type RaiseOpts = {
  raisedBy: string | null;
  source: TicketSource;
  hint?: string;
  text?: string;
  /** a tier a PERSON chose (PR-10, a reviewer); absent: the source's default */
  tier?: 1 | 2;
  /** extra routing facts for the human, kept in the clinical store's event (never the audit log) — e.g. G1's queuedSeconds */
  /** L95 floodGroup: a burst from one source, labelled for the humans (src/lib/server/flood.ts); it never changes routing */
  meta?: { queuedSeconds?: number; attemptedSeconds?: number; floodGroup?: string };
  /** L91 DG1: a one-time uuid from the phone; the same ref sent twice is one ticket (absent: never de-duplicated) */
  clientRef?: string;
};
export type Raised = { ticketId: string; tier: number | null; broadcast: boolean; created: boolean };
type Q = Pick<pg.PoolClient, 'query'>;

/**
 * L91: the clinical half of raising a ticket, on the caller's connection so it can share a transaction (a check-in and
 * the ticket it raises commit together, or not at all). With a clientRef, a repeat is a no-op that returns the first
 * ticket (created: false). The audit writes go to another store, so they run AFTER the caller commits: auditRaised().
 */
export async function insertTicket(q: Q, opts: RaiseOpts): Promise<Raised> {
  const tier = opts.tier ?? defaultTier(opts.source, opts.hint);
  const contentEnc = opts.text ? encryptField(opts.text) : null;
  const isTier1 = tier === 1;
  const timeoutAt = isTier1 ? new Date(Date.now() + triageCfg.tier1TimeoutSeconds * 1000) : null;
  const ref = opts.clientRef ?? null;

  const { rows } = await q.query(
    `INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, content_enc, status, timeout_at, client_ref)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id`,
    [opts.raisedBy, opts.source, tier, contentEnc, isTier1 ? 'broadcast' : 'open', timeoutAt, ref]
  );
  if (!rows.length) {
    // the same request again (a retry, a lost reply, a second tab): answer with the ticket that already exists
    await reopenTicket(ref!, q, 'client_ref');
    const first = await q.query(`SELECT id, severity_tier FROM clinical.crisis_tickets WHERE client_ref = $1`, [ref]);
    return { ticketId: first.rows[0].id, tier: first.rows[0].severity_tier, broadcast: first.rows[0].severity_tier === 1, created: false };
  }
  const ticketId: string = rows[0].id;
  await q.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [
    ticketId,
    JSON.stringify({ source: opts.source, tier, ...(opts.hint ? { hint: opts.hint } : {}), ...(unassessed(opts) ? { unassessed: true } : {}), ...(opts.meta ?? {}) }) // #44: the hint, so a care thread opens only for his own not_safe
  ]);
  // Tier-1 broadcast: top-priority, all on-call experts, first-to-claim (NODE A7).
  if (isTier1) await q.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'broadcast')`, [ticketId]);
  return { ticketId, tier, broadcast: isTier1, created: true };
}

/**
 * PR-18: a closed request opens again when he writes again, or presses the button again with the same request: everyone on call is
 * alerted as for a new one. Never by the system on its own. False when it was not closed.
 */
export async function reopenTicket(ref: string, q: Q = getPool('clinical'), by: 'id' | 'client_ref' = 'id'): Promise<boolean> {
  const back = await openAgain(ref, q, by);
  if (back) await tellReopened(back);
  return back !== null;
}
type Back = { id: string; severity_tier: number | null };
/** The clinical half alone, for a caller whose own transaction it belongs to: `tellReopened` once that has committed. */
export async function openAgain(ref: string, q: Q, by: 'id' | 'client_ref' = 'id'): Promise<Back | null> {
  const { rows } = await q.query(
    `WITH back AS (
       UPDATE clinical.crisis_tickets SET status = CASE WHEN severity_tier = 1 THEN 'broadcast' ELSE 'open' END,
              timeout_at = CASE WHEN severity_tier = 1 THEN now() + make_interval(secs => $2) END, alert_round = alert_round + 1, round_started_at = now()
        WHERE ${by} = $1 AND status = 'closed' RETURNING id, severity_tier
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, at) -- timed as they are written: this may have waited behind the closing
       SELECT b.id, v.kind, clock_timestamp() FROM back b CROSS JOIN (VALUES (1, 'reopened'), (2, 'broadcast')) AS v(o, kind) WHERE v.kind = 'reopened' OR b.severity_tier = 1 ORDER BY v.o RETURNING 1
     ) SELECT id, severity_tier FROM back`, [ref, triageCfg.tier1TimeoutSeconds]);
  return (rows[0] as Back) ?? null;
}
export async function tellReopened(back: Back): Promise<void> {
  await auditEvent('system', 'ticket.reopened', { ticketId: back.id });
  if (back.severity_tier !== 1) await tellOfRequests([back.id]);
}

/** The audit half, once the clinical write has committed. A repeat writes nothing: one ticket, one audit trail. */
export async function auditRaised(raisedBy: string | null, r: Raised): Promise<void> {
  if (!r.created) return;
  // ids only: source + tier would let a reader of the audit log infer health state (e.g. a
  // 'checkin' ticket implies a heavy mood). The routing detail stays in the clinical store.
  await auditEvent(raisedBy ?? 'anonymous', 'ticket.created', { ticketId: r.ticketId });
  if (r.broadcast) {
    await auditEvent('system', 'ticket.broadcast', { ticketId: r.ticketId });
    log.info('tier1_broadcast', { ticketId: r.ticketId });
  }
}

/** F43: the request this phone has already sent (its own one-time ref), if any. */
export async function ticketByRef(ref: string): Promise<{ raisedBy: string | null; tier: number | null } | null> {
  const r = (await getPool('clinical').query(`SELECT raised_by, severity_tier FROM clinical.crisis_tickets WHERE client_ref = $1`, [ref])).rows[0];
  return r ? { raisedBy: r.raised_by, tier: r.severity_tier } : null;
}
/**
 * N20: "I'm not <handle>". The request on this phone went under the signed-in man's name; the man who pressed it says he is
 * someone else. The name comes off, the request itself is untouched (same place in the queue). Not once there are messages:
 * those belong to a thread. Only the account it went under can do this, so nobody can strip another man's request.
 * Limit: the audit log is append-only, so its "created" entry keeps the account id.
 */
export async function takeNameOff(ref: string, accountId: string): Promise<boolean> {
  const r = await getPool('clinical').query(
    `UPDATE clinical.crisis_tickets t SET raised_by = NULL WHERE t.client_ref = $1 AND t.raised_by = $2
        AND NOT EXISTS (SELECT 1 FROM clinical.care_messages m WHERE m.ticket_id = t.id) RETURNING t.id`, [ref, accountId]);
  if (r.rowCount) await auditEvent('anonymous', 'ticket.name_removed', { ticketId: r.rows[0].id });
  return (r.rowCount ?? 0) > 0;
}

export type RequestState = 'waiting' | 'alerted' | 'taken' | 'nobody_yet' | 'closed';
/**
 * N21: where his own request is, and never more than this server knows. 'alerted' = the push service accepted a real alert
 * to an on-call professional in this round (not to an admin, not a pretend one); it does not say anyone read it. 'taken' =
 * a professional's claim is live now. 'nobody_yet' = the time ran out, or a claim lapsed, and nobody has it.
 */
export async function requestState(ref: string, accountId: string): Promise<RequestState | null> {
  const t = (await getPool('clinical').query(
    `SELECT t.status, (t.lease_until IS NULL OR t.lease_until > now()) AS live,
            EXISTS (SELECT 1 FROM clinical.alert_outbox o WHERE o.ticket_id = t.id AND o.round = t.alert_round AND o.status = 'sent' AND o.step IN ('push', 'sms', 'backup')) AS alerted
       FROM clinical.crisis_tickets t WHERE t.client_ref = $1 AND t.raised_by = $2`, [ref, accountId])).rows[0] as { status: string; live: boolean; alerted: boolean } | undefined;
  if (!t) return null;
  if (t.status === 'closed') return 'closed';
  if (t.status === 'claimed') return t.live ? 'taken' : 'nobody_yet';
  if (t.status === 'fallback') return 'nobody_yet';
  return t.alerted && process.env.ALERT_SENDER === 'push' ? 'alerted' : 'waiting';
}

export async function raiseTicket(opts: RaiseOpts): Promise<{ ticketId: string; tier: number | null; broadcast: boolean }> {
  const r = await insertTicket(getPool('clinical'), opts);
  await auditRaised(opts.raisedBy, r);
  return { ticketId: r.ticketId, tier: r.tier, broadcast: r.broadcast };
}

/**
 * A request comes back to the queue: a new alert round begins. F269: for a man who deleted his account that happens once, the first time it
 * comes back after he went (whoever held it has let go, and the others may never have heard of it), and then never again.
 */
const FRESH = `(t.owner_gone_at IS NULL OR COALESCE(t.round_started_at, t.created_at) < t.owner_gone_at)`;
const NEW_ROUND = `alert_round = t.alert_round + ${FRESH}::int, round_started_at = CASE WHEN ${FRESH} THEN now() ELSE t.round_started_at END,
              phones_took_at = CASE WHEN ${FRESH} THEN NULL ELSE t.phones_took_at END`;
/** ST5: the claim lease length (CLINICIAN-UNSIGNED placeholder in config/triage.v0.json). */
export const claimLeaseSeconds = (): number => (triageCfg as { claimLeaseSeconds?: number }).claimLeaseSeconds ?? 600;

/** HP-06: derived_from of a ticket his own yes to a check-in opened. Not an emergency (no tier), but its claim runs out too, later. */
export const CHECK_IN = 'check_in_ask';
export const checkInLeaseSeconds = (): number => worriedCfg.threadHours * 3600;

/** ST5: what the expert whose claim lapsed is told — the addendum's words. Never "failed" or "missed": a fallback is the system working. */
export const RETURNED_LINE = "Returned to the queue so he isn't left waiting.";
export type ProgressKind = 'contact' | 'still_with_him';
const PROGRESS_KINDS: readonly string[] = ['contact', 'still_with_him'];

/** First-to-claim: atomic — exactly one expert wins the UPDATE. ST5: a Tier-1 claim is a LEASE (lease_until). */
export async function claimTicket(ticketId: string, expertId: string): Promise<boolean> {
  const clinical = getPool('clinical');
  // the claim and its line in the request's log are one statement: a claim nobody can trace is no claim (F292)
  const { rowCount } = await clinical.query(
    `WITH won AS (
       UPDATE clinical.crisis_tickets
         SET status = 'claimed', claimed_by = $2, claimed_at = now(),
             lease_until = CASE WHEN severity_tier = 1 THEN now() + make_interval(secs => $3) WHEN derived_from = '${CHECK_IN}' THEN now() + make_interval(secs => $4) ELSE NULL END
       WHERE id = $1 AND status IN ('open','broadcast','fallback') RETURNING id, claimed_by
     ) INSERT INTO clinical.ticket_events (ticket_id, kind, meta) SELECT id, 'claimed', jsonb_build_object('expertId', claimed_by) FROM won`,
    [ticketId, expertId, claimLeaseSeconds(), checkInLeaseSeconds()]
  );
  const won = (rowCount ?? 0) > 0;
  if (won) await auditEvent(expertId, 'ticket.claimed', { ticketId });
  return won;
}

const TICKET_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * L127 (E-133): what the claim tap tells the expert. A repeat claim by the SAME expert (double tap, slow line,
 * resubmitted form) is his claim, never "another expert claimed it first", and writes nothing more: claimTicket's
 * conditional UPDATE lets exactly one claim through, so only the winner writes the event and the audit entry.
 * "taken" only when another expert holds it now; "gone" when it is not claimed by anyone (back in the queue after a
 * lapsed lease, closed, or no such ticket) — so he is never told someone else has a ticket he could claim. A
 * malformed id is "gone", never a server error.
 */
export async function claimResult(ticketId: string, expertId: string): Promise<'won' | 'yours' | 'taken' | 'gone'> {
  if (!TICKET_ID.test(ticketId)) return 'gone';
  if (await claimTicket(ticketId, expertId)) return 'won';
  const { rows } = await getPool('clinical').query(
    `SELECT claimed_by FROM clinical.crisis_tickets WHERE id = $1 AND status = 'claimed'`, [ticketId]);
  if (!rows.length) return 'gone';
  return rows[0].claimed_by === expertId ? 'yours' : 'taken';
}

/**
 * ST5: the expert holding a claim records progress — first contact made, or "still with him".
 * One statement renews the lease and writes the event, and only while the claim is still his: if the
 * sweep returned the ticket first (it holds the row lock), this finds no claimed row and says so.
 */
export async function recordProgress(ticketId: string, expertId: string, kind: ProgressKind)
  : Promise<{ ok: true } | { ok: false; reason: 'bad_kind' | 'returned' | 'not_yours' }> {
  if (!PROGRESS_KINDS.includes(kind)) return { ok: false, reason: 'bad_kind' };
  const clinical = getPool('clinical');
  const { rows } = await clinical.query(
    `WITH renewed AS (
       UPDATE clinical.crisis_tickets SET lease_until = now() + make_interval(secs => CASE WHEN derived_from = '${CHECK_IN}' THEN $5::float8 ELSE $4::float8 END)
        WHERE id = $1 AND status = 'claimed' AND claimed_by = $2
        RETURNING id
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta) SELECT id, 'progress', $3 FROM renewed RETURNING 1
     )
     SELECT id FROM renewed`,
    [ticketId, expertId, JSON.stringify({ kind }), claimLeaseSeconds(), checkInLeaseSeconds()]
  );
  if (rows.length) {
    await auditEvent(expertId, 'ticket.progress', { ticketId });
    return { ok: true };
  }
  const lapsed = await clinical.query(
    `SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed' AND meta->>'expertId' = $2 LIMIT 1`,
    [ticketId, expertId]
  );
  return { ok: false, reason: (lapsed.rowCount ?? 0) > 0 ? 'returned' : 'not_yours' };
}

/**
 * L368 (security review F4; operator 11 Nov, "recommend and assume my agreement"): an expert whose reads are HELD
 * cannot read the words of the ticket he claimed, and while his claim stood no other expert could either; recording
 * first contact even renewed it. So when the guard refuses him, that ticket goes straight back to the queue the way a
 * lapsed lease does (L108/ST5): claim cleared, a new alert round, Tier-1 to the backup roster at once, and his own
 * "returned" list shows it. Only his own claimed ticket, only while it is still his. Writes no words, reads none.
 */
export const handBackHeld = async (ticketId: string, expertId: string): Promise<boolean> => Boolean(await handBack(ticketId, expertId, 'held'));
/** 'gave_back' (PR-18): he gives it back himself, also after contact. Null = not his now. */
export async function handBack(ticketId: string, expertId: string, why: 'held' | 'gave_back'): Promise<{ tier: number | null } | null> {
  if (!TICKET_ID.test(ticketId)) return null;
  const [back] = await backToQueue(expertId, why, ticketId);
  return back ? { tier: back.severity_tier } : null;
}

/**
 * F293: a professional who is leaving, or is no longer one, holds nothing: everything he has goes back, also after contact, because nobody is
 * with the man any more. The caller tells the team (`tellOfRequests`) once its own work is final; Tier 1's ladder starts again by itself.
 */
export const handBackAll = (expertId: string): Promise<Back[]> => backToQueue(expertId, 'left', null);

/**
 * F293: requests held by somebody who is no longer a verified professional, or whose deletion is planned, go back to the queue. A Tier-1 claim
 * and a yes to a check-in have a time limit and come back anyway (ST5, HP-06); nothing else did. If the accounts can't be read it throws and
 * nothing is taken from anybody.
 */
export async function sweepLeavers(tell: (ids: string[]) => Promise<unknown> = tellOfRequests): Promise<number> {
  const by = (await getPool('clinical').query(`SELECT DISTINCT claimed_by AS id FROM clinical.crisis_tickets WHERE status = 'claimed' AND claimed_by IS NOT NULL`)).rows.map((r) => r.id as string);
  if (!by.length) return 0;
  const stay = new Set((await getPool('operational').query(
    `SELECT id FROM operational.accounts WHERE id = ANY($1::uuid[]) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [by])).rows.map((r) => r.id as string));
  const gone = by.filter((x) => !stay.has(x));
  let n = 0, failed = 0;
  for (const id of gone) {
    try { // each on its own: one that can't go back never holds up the men with the others
      const back = await handBackAll(id); n += back.length;
      const quiet = back.filter((b) => b.severity_tier !== 1).map((b) => b.id); if (quiet.length) await tell(quiet);
    } catch { failed++; log.error('leaver_handback_failed', {}); }
  }
  if (failed) throw new Error(`the requests of ${failed} of ${gone.length} could not go back`); // the caller reports it; tried again in 30 seconds
  return n;
}

/** ticketId null: everything this expert holds */
async function backToQueue(expertId: string, why: 'held' | 'gave_back' | 'left', ticketId: string | null): Promise<Back[]> {
  const { rows } = await getPool('clinical').query(
    `WITH back AS (
       UPDATE clinical.crisis_tickets t
          SET status = CASE WHEN t.severity_tier = 1 THEN 'fallback' ELSE 'open' END,
              claimed_by = NULL, claimed_at = NULL, lease_until = NULL,
              timeout_at = CASE WHEN t.severity_tier = 1 THEN now() ELSE t.timeout_at END,
              ${NEW_ROUND}
        WHERE ($1::uuid IS NULL OR t.id = $1) AND t.status = 'claimed' AND t.claimed_by = $2
          -- L368 review, when he is held: never mid-contact. If he has already read this ticket or recorded contact on this claim, he is
          -- with the man: the refusal stops his next read, and the claim stays his
          AND ($3 <> 'held' OR NOT EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.at >= t.claimed_at
                            AND (e.kind = 'progress' OR (e.kind = 'decrypted' AND e.meta->>'by' = $2::text))))
        RETURNING t.id, t.severity_tier
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta)
       SELECT b.id, v.kind, CASE WHEN v.kind = 'lease_lapsed' THEN jsonb_build_object('expertId', $2::text, 'reason', $3::text) ELSE '{}'::jsonb END
         FROM back b CROSS JOIN (VALUES (1, 'lease_lapsed'), (2, 'fallback')) AS v(o, kind)
        WHERE v.kind = 'lease_lapsed' OR b.severity_tier = 1
        ORDER BY b.id, v.o
       RETURNING 1
     ), offers AS ( -- one who left can't have an offer of it open, should he come back
       UPDATE clinical.ticket_notes n SET answer = 'withdrawn', answered_at = now()
         FROM back b WHERE $3 = 'left' AND n.ticket_id = b.id AND n.by_ref = $2 AND n.kind = 'handover' AND n.answer IS NULL
       RETURNING 1
     )
     SELECT id, severity_tier FROM back`,
    [ticketId, expertId, why]
  );
  // the same entries as a lapsed lease (sweepOnce), with the reason
  for (const r of rows as Back[]) {
    await auditEvent('system', 'ticket.lease_lapsed', { ticketId: r.id, reason: why });
    await auditEvent('system', 'ticket.returned', { ticketId: r.id, reason: why });
  }
  const urgent = rows.filter((r) => r.severity_tier === 1).length;
  if (urgent) log.warn('tier1_claims_returned', { count: urgent });
  return rows as Back[];
}

/** L368 review: the tickets handed back from THIS expert because he was held (he must not claim them again while held). */
export async function heldOutOf(ticketId: string, expertId: string): Promise<boolean> {
  if (!TICKET_ID.test(ticketId)) return false;
  return ((await getPool('clinical').query(
    `SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed' AND meta->>'expertId' = $2 AND meta->>'reason' = 'held' LIMIT 1`,
    [ticketId, expertId])).rowCount ?? 0) > 0;
}

/** ST5: the claims of HIS that returned to the queue in the last day — ticket ids and times only. */
export async function returnedFor(expertId: string): Promise<{ ticketId: string; at: string }[]> {
  const { rows } = await getPool('clinical').query(
    `SELECT ticket_id, at FROM clinical.ticket_events
      WHERE kind = 'lease_lapsed' AND meta->>'expertId' = $1 AND meta->>'reason' IS DISTINCT FROM 'gave_back' AND at > now() - interval '24 hours'
      ORDER BY at DESC LIMIT 20`,
    [expertId]
  );
  return rows.map((r: { ticket_id: string; at: Date }) => ({ ticketId: r.ticket_id as string, at: (r.at as Date).toISOString() }));
}

/**
 * Timeout sweep: unclaimed Tier-1 tickets past timeout fall back to the backup roster
 * and strengthen the external-helpline prompt. Invoked on expert-dashboard reads and
 * by the interval in hooks (no client polling — data-cost respect).
 */
export async function sweepTimeouts(): Promise<number> {
  // L96: one sweep at a time across every process (pg_try_advisory_xact_lock); a second copy skips this tick
  const run = await runOnce('clinical', 'tier1-sweep', (clinical) => sweepOnce(clinical));
  if (!run.ran) return 0;
  const { rows, returned } = run.result;
  // audit entries go to another store, so they follow the committed sweep — one per ticket, never doubled
  for (const r of rows) await auditEvent('system', 'ticket.timeout_fallback', { ticketId: r.id });
  if (rows.length) log.warn('tier1_timeouts_swept', { count: rows.length });
  for (const r of returned) {
    await auditEvent('system', 'ticket.lease_lapsed', { ticketId: r.id });
    await auditEvent('system', 'ticket.returned', { ticketId: r.id });
  }
  const urgent = returned.filter((r) => r.severity_tier === 1).length;
  if (urgent) log.warn('tier1_claims_returned', { count: urgent });
  await tellOfRequests(returned.filter((r) => r.severity_tier !== 1).map((r) => r.id)); // he said yes and heard nothing: someone else must take it
  return rows.length + returned.length;
}

async function sweepOnce(clinical: pg.PoolClient): Promise<{ rows: { id: string }[]; returned: { id: string; severity_tier: number | null }[] }> {
  // L47: the status flip and BOTH events for every swept ticket are one statement. Before, each ticket's
  // events and audit entry were written one at a time, so after a burst a new ticket's fallback event
  // (which the fallback_fired detector reads) waited behind the whole backlog. Audit entries follow,
  // still one per ticket (fail-open, buffered by AD1) — they no longer hold up the record.
  const { rows } = await clinical.query(
    `WITH swept AS (
       UPDATE clinical.crisis_tickets
          SET status = 'fallback'
        WHERE status = 'broadcast' AND timeout_at IS NOT NULL AND timeout_at < now()
        RETURNING id
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind)
       SELECT s.id, v.kind FROM swept s CROSS JOIN (VALUES (1, 'timeout'), (2, 'fallback')) AS v(o, kind)
       ORDER BY s.id, v.o
       RETURNING 1
     )
     SELECT id FROM swept`
  );

  // ST5: lapsed claim leases. A claimed Tier-1 ticket with no progress within the lease RETURNS: to
  // everything downstream it is an unclaimed ticket past its timeout (status fallback, claim cleared,
  // timeout_at = now) — so the backup roster is alerted, tier1_unclaimed and fallback_fired see it, and
  // any expert may claim it again. FOR UPDATE SKIP LOCKED: a progress write holding the row wins; the
  // sweep takes it next round only if the lease is still lapsed. The COALESCE covers claims made
  // before leases existed. HP-06: a check-in he said yes to comes back the same way, but as open: it is no emergency, so
  // no alarm is due; the team on call is told below.
  const { rows: returned } = await clinical.query(
    `WITH due AS (
       SELECT id, claimed_by FROM clinical.crisis_tickets
        WHERE status = 'claimed' AND ((severity_tier = 1 AND COALESCE(lease_until, claimed_at + make_interval(secs => $1)) < now())
            OR (derived_from = '${CHECK_IN}' AND lease_until < now()))
        FOR UPDATE SKIP LOCKED
     ), back AS (
       UPDATE clinical.crisis_tickets t
          SET status = CASE WHEN t.severity_tier = 1 THEN 'fallback' ELSE 'open' END, claimed_by = NULL, claimed_at = NULL, lease_until = NULL,
              timeout_at = CASE WHEN t.severity_tier = 1 THEN now() ELSE t.timeout_at END,
              ${NEW_ROUND} -- L108: a new alert round begins
         FROM due WHERE t.id = due.id
       RETURNING t.id, t.severity_tier, due.claimed_by
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta)
       SELECT b.id, v.kind, CASE WHEN v.kind = 'lease_lapsed' THEN jsonb_build_object('expertId', b.claimed_by) ELSE '{}'::jsonb END
         FROM back b CROSS JOIN (VALUES (1, 'lease_lapsed'), (2, 'fallback')) AS v(o, kind)
        WHERE v.kind = 'lease_lapsed' OR b.severity_tier = 1
        ORDER BY b.id, v.o
       RETURNING 1
     )
     SELECT id, severity_tier FROM back`,
    [claimLeaseSeconds()]
  );
  return { rows, returned };
}
