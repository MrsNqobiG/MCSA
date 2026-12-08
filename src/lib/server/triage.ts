import { isUrgent, URGENT } from './urgent.js';
import triageCfg from '../../../config/triage.v0.json';
import { getPool } from './db';
import { encryptField } from './crypto';
import { auditEvent } from './audit';
import { log } from './log';
import type pg from 'pg';
import { runOnce } from './run-once';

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

export function defaultTier(source: TicketSource, hint?: string): number | null {
  const d = triageCfg.sourceDefaults as Record<string, number>;
  if (source === 'help' && hint === 'not_safe') return d.help_not_safe;
  if (source === 'help' && hint === 'other_danger') return d.help_other_danger;
  if (source === 'checkin' && hint === 'heavy') return d.checkin_heavy;
  if (source === 'composer') return d.composer_lexicon_match;
  return null; // unassessed → human queue decides
}

export type RaiseOpts = {
  raisedBy: string | null;
  source: TicketSource;
  hint?: string;
  text?: string;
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
  const tier = defaultTier(opts.source, opts.hint);
  const contentEnc = opts.text ? encryptField(opts.text) : null;
  const isTier1 = isUrgent(tier); // L402 gate 8 (#18): Tier 1, or not yet assessed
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
    const first = await q.query(`SELECT id, severity_tier FROM clinical.crisis_tickets WHERE client_ref = $1`, [ref]);
    return { ticketId: first.rows[0].id, tier: first.rows[0].severity_tier, broadcast: isUrgent(first.rows[0].severity_tier), created: false };
  }
  const ticketId: string = rows[0].id;
  await q.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [
    ticketId,
    JSON.stringify({ source: opts.source, tier, ...(opts.hint ? { hint: opts.hint } : {}), ...(opts.meta ?? {}) }) // #44: the hint, so a care thread opens only for his own not_safe
  ]);
  // Tier-1 broadcast: top-priority, all on-call experts, first-to-claim (NODE A7).
  if (isTier1) await q.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'broadcast')`, [ticketId]);
  return { ticketId, tier, broadcast: isTier1, created: true };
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

export async function raiseTicket(opts: RaiseOpts): Promise<{ ticketId: string; tier: number | null; broadcast: boolean }> {
  const r = await insertTicket(getPool('clinical'), opts);
  await auditRaised(opts.raisedBy, r);
  return { ticketId: r.ticketId, tier: r.tier, broadcast: r.broadcast };
}

/** ST5: the claim lease length (CLINICIAN-UNSIGNED placeholder in config/triage.v0.json). */
export const claimLeaseSeconds = (): number => (triageCfg as { claimLeaseSeconds?: number }).claimLeaseSeconds ?? 600;

/** ST5: what the expert whose claim lapsed is told — the addendum's words. Never "failed" or "missed": a fallback is the system working. */
export const RETURNED_LINE = "Returned to the queue so he isn't left waiting.";
export type ProgressKind = 'contact' | 'still_with_him';
const PROGRESS_KINDS: readonly string[] = ['contact', 'still_with_him'];

/** First-to-claim: atomic — exactly one expert wins the UPDATE. ST5: a Tier-1 claim is a LEASE (lease_until). */
export async function claimTicket(ticketId: string, expertId: string): Promise<boolean> {
  const clinical = getPool('clinical');
  const { rowCount } = await clinical.query(
    `UPDATE clinical.crisis_tickets
       SET status = 'claimed', claimed_by = $2, claimed_at = now(),
           lease_until = CASE WHEN ${URGENT()} THEN now() + make_interval(secs => $3) ELSE NULL END
     WHERE id = $1 AND status IN ('open','broadcast','fallback')`,
    [ticketId, expertId, claimLeaseSeconds()]
  );
  const won = (rowCount ?? 0) > 0;
  if (won) {
    await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'claimed', $2)`, [
      ticketId,
      JSON.stringify({ expertId })
    ]);
    await auditEvent(expertId, 'ticket.claimed', { ticketId });
  }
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
       UPDATE clinical.crisis_tickets SET lease_until = now() + make_interval(secs => $4)
        WHERE id = $1 AND status = 'claimed' AND claimed_by = $2
        RETURNING id
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta) SELECT id, 'progress', $3 FROM renewed RETURNING 1
     )
     SELECT id FROM renewed`,
    [ticketId, expertId, JSON.stringify({ kind }), claimLeaseSeconds()]
  );
  if (rows.length) {
    await auditEvent(expertId, 'ticket.progress', { ticketId });
    return { ok: true };
  }
  const lapsed = await clinical.query(
    `SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed' AND meta->>'expertId' = $2 LIMIT 1`,
    [ticketId, expertId]
  );
  return { ok: false, reason: Number(lapsed.rowCount) > 0 ? 'returned' : 'not_yours' };
}

/** L391 ⟦CLINICIAN-UNSIGNED⟧ outcome words (config/triage.v0.json closeOutcomes). */
export const CLOSE_OUTCOMES: readonly string[] = triageCfg.closeOutcomes;
/** L402 (gate): each outcome's words for the page, from config; an outcome with no label is never offered. */
export const CLOSE_OUTCOME_CHOICES: readonly { value: string; label: string }[] = CLOSE_OUTCOMES
  .map((value) => ({ value, label: ((triageCfg as unknown as { closeOutcomeLabels?: Record<string, string> }).closeOutcomeLabels ?? {})[value] ?? '' }))
  .filter((o) => o.label);

/**
 * L402 gate 8 (#37): has first contact been recorded on THIS expert's current claim of this ticket? Read-only; the
 * close's first (asking) step uses it so he is never asked to confirm a close the close itself would refuse. The close
 * still checks on its own (one statement, below): this read only spares him a dead end.
 */
export async function contactOnClaim(ticketId: string, expertId: string): Promise<boolean> {
  if (!TICKET_ID.test(ticketId)) return false;
  return Number((await getPool('clinical').query(
    `SELECT 1 FROM clinical.crisis_tickets t WHERE t.id = $1 AND t.status = 'claimed' AND t.claimed_by = $2
        AND EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress'
                      AND e.meta->>'kind' = 'contact' AND e.at >= t.claimed_at)`, [ticketId, expertId])).rowCount) > 0;
}

/**
 * L391 (STPA UCA-20, open since L80): close a crisis ticket. L394 (gate): only the expert holding the claim, only after HE
 * recorded first contact on THIS claim (a contact event since the claim began: an earlier claimer's contact before the
 * ticket came back to the queue never counts, as handBackHeld already scopes it), never while his reads are HELD. The
 * hold is read first, from the operational store (the stores cannot be joined): a hold placed in the moment between that
 * read and the close is not seen (L402 gate, stated; STPA UCA-20). The close itself is ONE statement (no check-then-act
 * inside the clinical store: a lapse in between can never make a false answer). Closed, claim and
 * lease cleared; a 'closed' event with who and the outcome IN THE CLINICAL STORE; the audit log gets the event only
 * (events, never health content). The outbox cancels anything still waiting; the sweep never touches a closed ticket.
 */
export async function closeTicket(ticketId: string, expertId: string, outcome: string)
  : Promise<{ ok: true } | { ok: false; reason: 'bad_outcome' | 'no_contact' | 'not_yours' | 'returned' | 'held' }> {
  if (!TICKET_ID.test(ticketId)) return { ok: false, reason: 'not_yours' }; // L402 gate: the strict id, as claim and hand-back use
  if (!CLOSE_OUTCOMES.includes(outcome)) return { ok: false, reason: 'bad_outcome' };
  const held = Number((await getPool('operational').query(
    `SELECT 1 FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL LIMIT 1`, [expertId])).rowCount) > 0;
  if (held) return { ok: false, reason: 'held' };
  const clinical = getPool('clinical');
  const { rows } = await clinical.query(
    `WITH closed AS (
       UPDATE clinical.crisis_tickets t SET status = 'closed', claimed_by = NULL, claimed_at = NULL, lease_until = NULL
        WHERE t.id = $1 AND t.status = 'claimed' AND t.claimed_by = $2
          AND EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress'
                        AND e.meta->>'kind' = 'contact' AND e.at >= t.claimed_at)
        RETURNING t.id
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta) SELECT id, 'closed', $3 FROM closed RETURNING 1
     )
     SELECT id FROM closed`,
    [ticketId, expertId, JSON.stringify({ expertId, outcome })]
  );
  if (rows.length) {
    await auditEvent(expertId, 'ticket.closed', { ticketId });
    return { ok: true };
  }
  // nothing changed: say why, read-only (the answer can never be a reason that was not true when it was read)
  const now = (await clinical.query(`SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [ticketId])).rows[0];
  if (now && now.claimed_by === expertId) return { ok: false, reason: 'no_contact' }; // claimed_by is set only while claimed (claimedIffClaimer)
  if (now && now.status === 'closed') {
    // L402 gate: a double tap or a resubmitted form after HIS close is not an error; anyone else's close is "not yours",
    // never "returned to the queue" (a closed ticket is in no queue)
    const mine = await clinical.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'closed' AND meta->>'expertId' = $2 LIMIT 1`, [ticketId, expertId]);
    return Number(mine.rowCount) > 0 ? { ok: true } : { ok: false, reason: 'not_yours' };
  }
  const lapsed = await clinical.query(
    `SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed' AND meta->>'expertId' = $2 LIMIT 1`, [ticketId, expertId]);
  return { ok: false, reason: Number(lapsed.rowCount) > 0 ? 'returned' : 'not_yours' };
}

/**
 * L402 (operator 6 Dec: "Admin, with a typed reason"; 8 Dec: "Only after the alerts ran out"). A ticket that names no
 * account (sent signed out, sent by a signed-in man who did not agree to his account being linked, or unlinked when he
 * deleted his account) gives nobody a way to reply to him in the app. An expert may still close one the usual way, after
 * claiming it and recording contact (he may have phoned); otherwise it can wait in the queue indefinitely. So an ADMIN may
 * close it as `not_reachable` with a typed reason (10 to 300 characters), and only when ALL of these hold, checked in
 * the one UPDATE (no window between check and write):
 *   - it names no account and is not closed;
 *   - it is not claimed, whatever the tier or lease (an expert holds it now);
 *   - no contact was ever recorded on it (someone reached him: only an expert's close fits);
 *   - Tier 1: it has fallen back to the backup roster (status 'fallback'), so the first alert round ran out unclaimed;
 *     it is never closed while 'broadcast';
 *   - it has sat adminCloseMinWaitMinutes (⟦CLINICIAN-UNSIGNED⟧, config/triage.v0.json) since its LAST alert round
 *     began: the latest of its creation, round_started_at and its last 'fallback' event (the timeout sweep moves it to
 *     the backup roster without touching round_started_at, so the event is the only record of that moment);
 *   - the admin is not under a staff hold (as closeTicket refuses a held expert).
 * The reason is field-encrypted (AES-256-GCM, as the ticket's words are) in the clinical store with the event; the audit
 * log gets the event and the ticket id only. A non-Tier-1 claim abandoned without contact still has no way out
 * (lifecycle knownGap): that is unchanged, and listed.
 */
export const UNREACHABLE_OUTCOME = 'not_reachable';
const MIN_WAIT_MINUTES: number = (triageCfg as { adminCloseMinWaitMinutes?: number }).adminCloseMinWaitMinutes ?? NaN;
// L402 gate 8 (#3): never 0. The wait counts from the backup alert, so a zero wait would let an admin close an urgent
// request the moment the backup roster is alerted. How long the backup round itself lasts is a clinician item (listed).
if (!Number.isInteger(MIN_WAIT_MINUTES) || MIN_WAIT_MINUTES < 1)
  throw new Error('REFUSING TO START: config/triage.v0.json adminCloseMinWaitMinutes must be a whole number of minutes, at least 1');
/** the SQL test for "an admin may close this now"; `t` is clinical.crisis_tickets, $W the minimum wait in minutes */
/** when the ticket's LAST alert round began: its creation, its round start, or its last backup alert ('fallback' event:
 *  the timeout sweep moves it to the backup roster without touching round_started_at). One definition: the admin wait,
 *  the expert queue's order and its "waiting since" (L402 gate 8, #16). `t` is clinical.crisis_tickets. */
const LATEST_ROUND = (t: string) => `GREATEST(${t}.created_at, ${t}.round_started_at,
                       (SELECT max(f.at) FROM clinical.ticket_events f WHERE f.ticket_id = ${t}.id AND f.kind = 'fallback'))`;
const CLOSABLE_BY_ADMIN = (w: string) => `t.raised_by IS NULL AND t.status IN ('open','fallback')
          AND (NOT ${URGENT('t.')} OR t.status = 'fallback')
          AND ${LATEST_ROUND('t')} <= now() - make_interval(mins => ${w})
          AND NOT EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress' AND e.meta->>'kind' = 'contact')`;
export type UnreachableRefusal = 'bad_reason' | 'not_found' | 'reachable' | 'being_worked' | 'contacted' | 'too_soon' | 'closed' | 'held';
export async function closeUnreachable(ticketId: string, adminId: string, reason: string)
  : Promise<{ ok: true } | { ok: false; reason: UnreachableRefusal }> {
  const why = reason.trim();
  if (why.length < 10 || why.length > 300) return { ok: false, reason: 'bad_reason' };
  if (!TICKET_ID.test(ticketId)) return { ok: false, reason: 'not_found' };
  const held = Number((await getPool('operational').query(
    `SELECT 1 FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL LIMIT 1`, [adminId])).rowCount) > 0;
  if (held) return { ok: false, reason: 'held' };
  const clinical = getPool('clinical');
  const { rows } = await clinical.query(
    `WITH closed AS (
       UPDATE clinical.crisis_tickets t SET status = 'closed', claimed_by = NULL, claimed_at = NULL, lease_until = NULL
        WHERE t.id = $1 AND ${CLOSABLE_BY_ADMIN('$3::int')}
        RETURNING t.id
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta) SELECT id, 'closed', $2 FROM closed RETURNING 1
     )
     SELECT id FROM closed`,
    [ticketId, JSON.stringify({ adminId, outcome: UNREACHABLE_OUTCOME, reason_enc: encryptField(why).toString('base64') }), MIN_WAIT_MINUTES]
  );
  if (rows.length) {
    await auditEvent(adminId, 'ticket.closed_unreachable', { ticketId });
    return { ok: true };
  }
  return { ok: false, reason: (await whyNotClosable(ticketId)) ?? 'too_soon' };
}

/** read-only: why an admin may not close this ticket now (null: nothing stands in the way) */
async function whyNotClosable(ticketId: string): Promise<Exclude<UnreachableRefusal, 'bad_reason' | 'held'> | null> {
  const r = (await getPool('clinical').query(
    `SELECT t.status, t.raised_by IS NULL AS anon,
            EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress' AND e.meta->>'kind' = 'contact') AS contacted,
            (${CLOSABLE_BY_ADMIN('$2::int')}) AS closable
       FROM clinical.crisis_tickets t WHERE t.id = $1`, [ticketId, MIN_WAIT_MINUTES])).rows[0];
  if (!r) return 'not_found';
  if (r.status === 'closed') return 'closed';
  if (!r.anon) return 'reachable';
  if (r.status === 'claimed') return 'being_worked';
  if (r.contacted) return 'contacted';
  return r.closable ? null : 'too_soon';
}

/** L402: the open tickets that name no account, newest first, one page, each with whether an admin may close it now. */
/** L402 gate 7: how many open tickets name no account (the admin page shows the total and pages, never a silent cut) */
export async function unreachableCount(): Promise<number> {
  return Number((await getPool('clinical').query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE raised_by IS NULL AND status <> 'closed'`)).rows[0].n);
}

export async function unreachableTickets(limit = 50, offset = 0): Promise<{ id: string; createdAt: string; tier: number | null; status: string; beingWorked: boolean; closable: boolean; contacted: boolean }[]> {
  const { rows } = await getPool('clinical').query(
    `SELECT t.id, t.created_at, t.severity_tier, t.status, (t.status = 'claimed') AS worked,
            EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress' AND e.meta->>'kind' = 'contact') AS contacted,
            (${CLOSABLE_BY_ADMIN('$2::int')}) AS closable
       FROM clinical.crisis_tickets t WHERE t.raised_by IS NULL AND t.status <> 'closed' ORDER BY t.created_at DESC, t.id LIMIT $1 OFFSET $3`, [limit, MIN_WAIT_MINUTES, offset]);
  return rows.map((r) => ({ id: String(r.id), createdAt: new Date(r.created_at).toISOString(), tier: r.severity_tier, status: String(r.status),
    beingWorked: r.worked === true, closable: r.closable === true, contacted: r.contacted === true }));
}

/**
 * The expert's waiting list, one page. L402 (operator 6 Dec, "All urgent shown, newest first"; 8 Dec, "Pages, never
 * hidden"): every waiting Tier-1 request comes before anything else, the newest alert round first, so a new urgent
 * request can never sit below old ones; then the rest by tier and age. Paged (never cut): the caller shows the total and
 * every page. id last, so the order is total. No words. `q` lets the page read it inside its one snapshot.
 */
export async function expertQueue(limit = 50, offset = 0, q: { query: (sql: string, p: unknown[]) => Promise<{ rows: Record<string, any>[] }> } = getPool('clinical')): Promise<Record<string, any>[]> {
  return (await q.query(
    `SELECT q.id, q.created_at, q.source, q.severity_tier, q.status, q.timeout_at, ${LATEST_ROUND('q')} AS waiting_since
       FROM clinical.crisis_tickets q
      WHERE q.status IN ('open','broadcast','fallback')
      ORDER BY ${URGENT('q.')} IS NOT TRUE, CASE WHEN ${URGENT('q.')} THEN ${LATEST_ROUND('q')} END DESC,
               q.severity_tier NULLS LAST, q.created_at, q.id
      LIMIT $1 OFFSET $2`, [limit, offset])).rows;
}


/**
 * L368 (security review F4; operator 11 Nov, "recommend and assume my agreement"): an expert whose reads are HELD
 * cannot read the words of the ticket he claimed, and while his claim stood no other expert could either; recording
 * first contact even renewed it. So when the guard refuses him, that ticket goes straight back to the queue the way a
 * lapsed lease does (L108/ST5): claim cleared, a new alert round, Tier-1 to the backup roster at once, and his own
 * "returned" list shows it. Only his own claimed ticket, only while it is still his. Writes no words, reads none.
 */
export async function handBackHeld(ticketId: string, expertId: string): Promise<boolean> {
  if (!TICKET_ID.test(ticketId)) return false;
  const { rows } = await getPool('clinical').query(
    `WITH back AS (
       UPDATE clinical.crisis_tickets t
          SET status = CASE WHEN ${URGENT('t.')} THEN 'fallback' ELSE 'open' END,
              claimed_by = NULL, claimed_at = NULL, lease_until = NULL,
              timeout_at = CASE WHEN ${URGENT('t.')} THEN now() ELSE t.timeout_at END,
              alert_round = t.alert_round + 1, round_started_at = now()
        WHERE t.id = $1 AND t.status = 'claimed' AND t.claimed_by = $2
          -- L368 review: never mid-contact. If he has already read this ticket or recorded contact on this claim, he is
          -- with the man: the refusal stops his next read, and the claim stays his
          AND NOT EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.at >= t.claimed_at
                            AND (e.kind = 'progress' OR (e.kind = 'decrypted' AND e.meta->>'by' = $2::text)))
        RETURNING t.id, t.severity_tier
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta)
       SELECT b.id, v.kind, CASE WHEN v.kind = 'lease_lapsed' THEN jsonb_build_object('expertId', $2::text, 'reason', 'held') ELSE '{}'::jsonb END
         FROM back b CROSS JOIN (VALUES (1, 'lease_lapsed'), (2, 'fallback')) AS v(o, kind)
        WHERE v.kind = 'lease_lapsed' OR ${URGENT('b.')}
        ORDER BY b.id, v.o
       RETURNING 1
     )
     SELECT id, severity_tier FROM back`,
    [ticketId, expertId]
  );
  if (!rows.length) return false;
  // the same entries as a lapsed lease (sweepOnce), with the reason
  await auditEvent('system', 'ticket.lease_lapsed', { ticketId, reason: 'held' });
  await auditEvent('system', 'ticket.returned', { ticketId, reason: 'held' });
  if (isUrgent(rows[0].severity_tier)) log.warn('tier1_claims_returned', { count: 1 });
  return true;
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
      WHERE kind = 'lease_lapsed' AND meta->>'expertId' = $1 AND at > now() - interval '24 hours'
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
  if (returned.length) log.warn('tier1_claims_returned', { count: returned.length });
  return rows.length + returned.length;
}

async function sweepOnce(clinical: pg.PoolClient): Promise<{ rows: { id: string }[]; returned: { id: string }[] }> {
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
  // before leases existed.
  const { rows: returned } = await clinical.query(
    `WITH due AS (
       SELECT id, claimed_by FROM clinical.crisis_tickets
        WHERE status = 'claimed' AND ${URGENT()}
          AND COALESCE(lease_until, claimed_at + make_interval(secs => $1)) < now()
        FOR UPDATE SKIP LOCKED
     ), back AS (
       UPDATE clinical.crisis_tickets t
          SET status = 'fallback', claimed_by = NULL, claimed_at = NULL, lease_until = NULL, timeout_at = now(),
              alert_round = t.alert_round + 1, round_started_at = now() -- L108: a new alert round begins
         FROM due WHERE t.id = due.id
       RETURNING t.id, due.claimed_by
     ), ev AS (
       INSERT INTO clinical.ticket_events (ticket_id, kind, meta)
       SELECT b.id, v.kind, CASE WHEN v.kind = 'lease_lapsed' THEN jsonb_build_object('expertId', b.claimed_by) ELSE '{}'::jsonb END
         FROM back b CROSS JOIN (VALUES (1, 'lease_lapsed'), (2, 'fallback')) AS v(o, kind)
        ORDER BY b.id, v.o
       RETURNING 1
     )
     SELECT id FROM back`,
    [claimLeaseSeconds()]
  );
  return { rows, returned };
}
