import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * L127 (worklist #7, E-133) — written first. An expert who taps Claim twice (a double tap, a slow line, a
 * resubmitted form) must be told the ticket is HIS, never "Another expert claimed this ticket first". The repeat
 * changes nothing: one claim, one 'claimed' event, one audit entry. Another expert still loses. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 claim-repeat SKIPPED: database not configured.');
const EXPERT = '00000000-0000-4000-8000-00000000e601'; // synthetic, pseudonymous
const OTHER = '00000000-0000-4000-8000-00000000e602';

describe.skipIf(!HAVE_DB)('a repeated claim by the same expert (E-133, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });
  const claimedEvents = async (id: string) => Number((await cl.query(`SELECT count(*) FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'claimed'`, [id])).rows[0].count);
  const audits = async (id: string) => Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'ticket.claimed' AND meta->>'ticketId' = $1`, [id])).rows[0].count);

  const tier1 = async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect((await cl.query(`SELECT severity_tier FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0].severity_tier, 'a not-safe ticket is Tier 1').toBe(1);
    return t;
  };

  it('two claims by him at the same moment: one wins, the other is told it is his; nothing is written twice', async () => {
    const t = await tier1();
    const results = await Promise.all([triage.claimResult(t.ticketId, EXPERT), triage.claimResult(t.ticketId, EXPERT)]);
    expect(results.sort()).toEqual(['won', 'yours']);
    expect(await claimedEvents(t.ticketId)).toBe(1);
    expect(await audits(t.ticketId)).toBe(1);
  });

  it('his claim, then another expert: the other is told it is taken; neither attempt writes anything', async () => {
    const t = await tier1();
    expect(await triage.claimResult(t.ticketId, EXPERT)).toBe('won');
    expect(await triage.claimResult(t.ticketId, OTHER)).toBe('taken');
    expect(await triage.claimResult(t.ticketId, EXPERT)).toBe('yours');
    const r = (await cl.query(`SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0];
    expect(r).toEqual({ status: 'claimed', claimed_by: EXPERT });
    expect(await claimedEvents(t.ticketId)).toBe(1);
    expect(await audits(t.ticketId)).toBe(1);
  });

  it('a lapsed lease the sweep returned: the ticket is claimable again and the next tap wins', async () => {
    const t = await tier1();
    expect(await triage.claimResult(t.ticketId, OTHER)).toBe('won');
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t.ticketId]);
    // lapsed but not yet swept: still his, and the page tells him to record first contact to keep it
    expect(await triage.claimResult(t.ticketId, OTHER)).toBe('yours');
    await triage.sweepTimeouts();
    // back in the queue: he is never told "another expert has it"
    const back = (await cl.query(`SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0];
    expect(back.claimed_by).toBeNull();
    expect(await triage.claimResult(t.ticketId, EXPERT)).toBe('won');
    expect(await claimedEvents(t.ticketId)).toBe(2);
  });

  it('a ticket that no longer exists, or a malformed id, is "gone" (never "taken", never a server error)', async () => {
    expect(await triage.claimResult('00000000-0000-4000-8000-0000000000ff', EXPERT)).toBe('gone');
    expect(await triage.claimResult('not-a-uuid', EXPERT)).toBe('gone');
  });
});
