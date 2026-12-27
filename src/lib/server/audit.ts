import { getPool, storeConfigured } from './db';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { enqueueAuditEvent } from './audit-queue';

/** Written now, or it throws: for a read that may only happen when it is on the record (a worry read in a lockdown). */
export async function auditOrThrow(actor: string, eventType: string, meta: Record<string, unknown>): Promise<void> {
  await getPool('audit').query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [actor, eventType, JSON.stringify(meta)]);
}

/**
 * Append to the hash-chained audit log (events, NEVER health content — the chain
 * trigger lives in the database, so entries are linked and tamper-evident even if
 * this process is compromised). meta must contain ids/reasons only; callers are
 * checked by scripts/audit/log-scan.mjs conventions.
 */
export async function auditEvent(actor: string, eventType: string, meta: Record<string, unknown> = {}): Promise<void> {
  if (!storeConfigured('audit')) {
    // Never let audit unavailability break the man's path — but never be silent about it.
    log.error('audit_store_unavailable', { eventType });
    recordFailOpen('audit_store_unavailable'); // LF1: a lost entry is counted, so "intact" is never mistaken for "complete"
    return;
  }
  try {
    await auditOrThrow(actor, eventType, meta);
  } catch {
    log.error('audit_write_failed', { eventType });
    recordFailOpen('audit_write_failed'); // LF1: counted for the monitor's net-health detector
    enqueueAuditEvent(actor, eventType, meta); // AD1: buffered durably and replayed in order, not dropped
  }
}
