import { getPool, storeConfigured } from './db';
import { log } from './log';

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
    return;
  }
  try {
    await getPool('audit').query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [
      actor,
      eventType,
      JSON.stringify(meta)
    ]);
  } catch (e) {
    log.error('audit_write_failed', { eventType });
  }
}
