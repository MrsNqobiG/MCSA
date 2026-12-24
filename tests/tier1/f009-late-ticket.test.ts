import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { withoutIds } from '../helpers/without-ids';

/**
 * L93 — F-009 server half (Tier 1). A help request that was retried or waited on the phone carries how late it is
 * (attemptedSeconds) to the human, in the clinical store only — never the audit log (the event, never health state;
 * as L61 does for late check-ins). It is routed exactly as a live one: same tier, same broadcast (no cut-off is set:
 * config/crisis-retry.v0.json lateTicketMaxAgeSeconds is null, ⟦CLINICIAN-UNSIGNED⟧). Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 F-009 SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('F-009: a late help request (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });

  it('a late request is the same Tier as a live one, and the human sees how late it is', async () => {
    const live = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: randomUUID() });
    const late = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: randomUUID(), meta: { attemptedSeconds: 3600 } });
    expect(late.tier).toBe(live.tier);
    expect(late.broadcast).toBe(live.broadcast);
    const ev = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'created'`, [late.ticketId])).rows[0];
    expect(ev.meta.attemptedSeconds).toBe(3600);
  });

  it('the delay never reaches the audit log', async () => {
    const late = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: randomUUID(), meta: { attemptedSeconds: 1234 } });
    const rows = (await au.query(`SELECT meta FROM audit.log WHERE meta->>'ticketId' = $1`, [late.ticketId])).rows;
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(withoutIds(r.meta)).not.toContain('1234');
  });
});
