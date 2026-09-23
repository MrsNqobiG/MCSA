import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * L47 (Tier 1) — a backlog of expired Tier-1 tickets must not delay any ticket's fallback record.
 * Game day found it: after the load test's burst, a fresh ticket's fallback event took longer than
 * 80 s because the sweep wrote events and audit entries one ticket at a time. Now one statement flips
 * every status and writes both events; this proves it on 400 expired tickets plus one fresh one.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 sweep-backlog SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('timeout sweep under a backlog (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => { await cl.end(); };
  });

  it('one sweep flips every expired ticket and writes timeout then fallback for each, in order', async () => {
    const backlog = (await cl.query(
      `INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, status, timeout_at)
       SELECT NULL, 'help', 1, 'broadcast', now() - interval '5 seconds' FROM generate_series(1, 400)
       RETURNING id`)).rows.map((r) => r.id as string);
    const fresh = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [fresh.ticketId]);
    const ids = [...backlog, fresh.ticketId];

    const swept = await triage.sweepTimeouts();
    expect(swept).toBeGreaterThanOrEqual(ids.length);

    const status = (await cl.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE id = ANY($1) AND status = 'fallback'`, [ids])).rows[0].n;
    expect(status).toBe(ids.length);
    const ev = (await cl.query(
      `SELECT ticket_id, array_agg(kind ORDER BY id) AS kinds FROM clinical.ticket_events
        WHERE ticket_id = ANY($1) AND kind IN ('timeout', 'fallback') GROUP BY ticket_id`, [ids])).rows;
    expect(ev).toHaveLength(ids.length);
    for (const r of ev) expect(r.kinds).toEqual(['timeout', 'fallback']);
    // a second sweep finds nothing and writes nothing twice
    await triage.sweepTimeouts();
    const again = (await cl.query(`SELECT count(*)::int n FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'fallback'`, [fresh.ticketId])).rows[0].n;
    expect(again).toBe(1);
  });
});
