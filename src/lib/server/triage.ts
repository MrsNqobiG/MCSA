import lexiconCfg from '../../../config/lexicon.v1.json';
import triageCfg from '../../../config/triage.v0.json';
import { getPool } from './db';
import { encryptField } from './crypto';
import { auditEvent } from './audit';
import { log } from './log';

/**
 * The crisis spine (M1). Human-gated by construction: the lexicon PRE-SORTS ONLY —
 * it never blocks a post and never makes the safety decision; every ticket lands in
 * front of humans (on-call experts / the queue). All thresholds come from
 * config/*.v0.json, which is ⟦CLINICIAN-UNSIGNED⟧ and says so.
 */

export function presort(text: string): { match: boolean; matched: string[] } {
  const lower = text.toLowerCase();
  const matched = lexiconCfg.categories.distress.en.filter((p) => lower.includes(p.toLowerCase()));
  return { match: matched.length > 0, matched };
}

export type TicketSource = 'composer' | 'checkin' | 'help' | 'dm' | 'manual';

export function defaultTier(source: TicketSource, hint?: string): number | null {
  const d = triageCfg.sourceDefaults as Record<string, number>;
  if (source === 'help' && hint === 'not_safe') return d.help_not_safe;
  if (source === 'help' && hint === 'other_danger') return d.help_other_danger;
  if (source === 'checkin' && hint === 'heavy') return d.checkin_heavy;
  if (source === 'composer') return d.composer_lexicon_match;
  return null; // unassessed → human queue decides
}

export async function raiseTicket(opts: {
  raisedBy: string | null;
  source: TicketSource;
  hint?: string;
  text?: string;
}): Promise<{ ticketId: string; tier: number | null; broadcast: boolean }> {
  const clinical = getPool('clinical');
  const tier = defaultTier(opts.source, opts.hint);
  const contentEnc = opts.text ? encryptField(opts.text) : null;
  const isTier1 = tier === 1;
  const timeoutAt = isTier1 ? new Date(Date.now() + triageCfg.tier1TimeoutSeconds * 1000) : null;

  const { rows } = await clinical.query(
    `INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, content_enc, status, timeout_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [opts.raisedBy, opts.source, tier, contentEnc, isTier1 ? 'broadcast' : 'open', timeoutAt]
  );
  const ticketId: string = rows[0].id;

  await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [
    ticketId,
    JSON.stringify({ source: opts.source, tier })
  ]);
  // ids only: source + tier would let a reader of the audit log infer health state (e.g. a
  // 'checkin' ticket implies a heavy mood). The routing detail stays in the clinical store.
  await auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', { ticketId });

  if (isTier1) {
    // Tier-1 broadcast: top-priority, all on-call experts, first-to-claim (NODE A7).
    await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'broadcast')`, [ticketId]);
    await auditEvent('system', 'ticket.broadcast', { ticketId });
    log.info('tier1_broadcast', { ticketId });
  }
  return { ticketId, tier, broadcast: isTier1 };
}

/** First-to-claim: atomic — exactly one expert wins the UPDATE. */
export async function claimTicket(ticketId: string, expertId: string): Promise<boolean> {
  const clinical = getPool('clinical');
  const { rowCount } = await clinical.query(
    `UPDATE clinical.crisis_tickets
       SET status = 'claimed', claimed_by = $2, claimed_at = now()
     WHERE id = $1 AND status IN ('open','broadcast','fallback')`,
    [ticketId, expertId]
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

/**
 * Timeout sweep: unclaimed Tier-1 tickets past timeout fall back to the backup roster
 * and strengthen the external-helpline prompt. Invoked on expert-dashboard reads and
 * by the interval in hooks (no client polling — data-cost respect).
 */
export async function sweepTimeouts(): Promise<number> {
  const clinical = getPool('clinical');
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
  for (const r of rows) await auditEvent('system', 'ticket.timeout_fallback', { ticketId: r.id });
  if (rows.length) log.warn('tier1_timeouts_swept', { count: rows.length });
  return rows.length;
}
