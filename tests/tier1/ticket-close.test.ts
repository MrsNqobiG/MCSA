import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L391 (Screens' gate 4 via the supervisor, 30 Nov; STPA UCA-20, OPEN since L80): no code path ever closed a crisis
 * ticket. Now the expert who holds the claim can close it, and only after he has recorded first contact: a ticket is
 * never closed on a man nobody reached. Closing clears the claim (so the lease sweep can never return it), keeps who
 * and how in the ticket's own events and the audit log, and alerts still waiting are cancelled by the outbox. The
 * outcome words are config, ⟦CLINICIAN-UNSIGNED⟧: what "closed" means clinically is a clinician's decision. The man's
 * s24 deletion then removes a closed ticket with him (L381). Written before closeTicket existed. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 ticket-close SKIPPED: database not configured. Not closable on a skip.');
const EXPERT = '00000000-0000-4000-8000-00000000c101';
const OTHER = '00000000-0000-4000-8000-00000000c102';
const DAY = 24 * 60 * 60 * 1000;

describe.skipIf(!HAVE_DB)('closing a crisis ticket (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });
  const claimed = async (raisedBy: string | null = null) => {
    const t = await triage.raiseTicket({ raisedBy, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, EXPERT)).toBe(true);
    return t.ticketId;
  };
  const row = async (id: string) => (await cl.query(`SELECT status, claimed_by, lease_until FROM clinical.crisis_tickets WHERE id = $1`, [id])).rows[0];
  const outcome = () => (triage.CLOSE_OUTCOMES as readonly string[])[0];

  it('after first contact, the expert holding the claim closes it: closed, claim cleared, recorded in its events and the audit log', async () => {
    const id = await claimed();
    expect((await triage.recordProgress(id, EXPERT, 'contact')).ok).toBe(true);
    expect(await triage.closeTicket(id, EXPERT, outcome())).toEqual({ ok: true });
    expect(await row(id)).toMatchObject({ status: 'closed', claimed_by: null, lease_until: null });
    const ev = (await cl.query(`SELECT kind, meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'closed'`, [id])).rows;
    expect(ev).toHaveLength(1);
    expect(ev[0].meta).toEqual({ expertId: EXPERT, outcome: outcome() });
    const a = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'ticket.closed' AND meta->>'ticketId' = $2`, [EXPERT, id])).rows;
    expect(a).toHaveLength(1);
    expect(a[0].meta, 'the audit log holds the event, never the clinical outcome (events, never health content)').toEqual({ ticketId: id });
  });

  it('never before first contact: a man nobody has reached is not closed', async () => {
    const id = await claimed();
    expect(await triage.closeTicket(id, EXPERT, outcome())).toEqual({ ok: false, reason: 'no_contact' });
    expect((await row(id)).status).toBe('claimed');
  });

  it('only the expert holding the claim; never an unclaimed, waiting or already-closed ticket; never an unknown outcome', async () => {
    const id = await claimed();
    await triage.recordProgress(id, EXPERT, 'contact');
    expect(await triage.closeTicket(id, OTHER, outcome())).toEqual({ ok: false, reason: 'not_yours' });
    expect(await triage.closeTicket(id, EXPERT, 'whatever')).toEqual({ ok: false, reason: 'bad_outcome' });
    expect((await row(id)).status).toBe('claimed');
    const waiting = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.closeTicket(waiting, EXPERT, outcome())).toEqual({ ok: false, reason: 'not_yours' });
    expect(['broadcast', 'open']).toContain((await row(waiting)).status);
    expect(await triage.closeTicket(id, EXPERT, outcome())).toEqual({ ok: true });
    expect(await triage.closeTicket(id, EXPERT, outcome()), 'closing twice').toEqual({ ok: false, reason: 'not_yours' });
  });

  it("contact must be HIS, on THIS claim: an earlier claimer's contact before the ticket came back to the queue never lets another expert close it (gate)", async () => {
    const id = await claimed();
    await triage.recordProgress(id, EXPERT, 'contact');
    // EXPERT's lease lapses: the sweep returns the ticket; OTHER claims it and tries to close at once
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [id]);
    await triage.sweepTimeouts();
    expect(await triage.claimTicket(id, OTHER)).toBe(true);
    expect(await triage.closeTicket(id, OTHER, outcome())).toEqual({ ok: false, reason: 'no_contact' });
    expect((await row(id)).status).toBe('claimed');
    // the first expert, whose claim was taken back, is told so
    expect(await triage.closeTicket(id, EXPERT, outcome())).toEqual({ ok: false, reason: 'returned' });
    expect((await triage.recordProgress(id, OTHER, 'contact')).ok).toBe(true);
    expect(await triage.closeTicket(id, OTHER, outcome())).toEqual({ ok: true });
  });

  it('an expert whose reads are HELD for suspected misuse cannot close tickets (gate)', async () => {
    const op = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      const HELDX = crypto.randomUUID(); // its own data: a fixed id met a hold left by an earlier run
      const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      expect(await triage.claimTicket(t.ticketId, HELDX)).toBe(true);
      await triage.recordProgress(t.ticketId, HELDX, 'contact');
      await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 99)`, [HELDX]);
      expect(await triage.closeTicket(t.ticketId, HELDX, outcome())).toEqual({ ok: false, reason: 'held' });
      expect((await row(t.ticketId)).status).toBe('claimed');
    } finally { await op.end(); }
  });

  it('a closed ticket is never returned to the queue by the lease sweep or the Tier-1 timeout', async () => {
    const id = await claimed();
    await triage.recordProgress(id, EXPERT, 'contact');
    await triage.closeTicket(id, EXPERT, outcome());
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 hour', lease_until = now() - interval '1 hour' WHERE id = $1`, [id]);
    await triage.sweepTimeouts();
    expect((await row(id)).status).toBe('closed');
  });

  it("s24: a man whose ticket was closed is fully purged, the closed ticket with him", async () => {
    const id = await import('../../src/lib/server/identity');
    const rights = await import('../../src/lib/server/rights');
    const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    try {
      const me = await id.signUp({ handle: 'TC_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      if (!me.ok) throw new Error('signup failed');
      const tid = await claimed(me.accountId);
      await triage.recordProgress(tid, EXPERT, 'contact');
      await triage.closeTicket(tid, EXPERT, outcome());
      // his s23 export says how the request was closed (his information; never in the audit log)
      const exp = await rights.exportData(me.accountId) as unknown as { helpRequests: { id: string; closed: { outcome: string } | null }[] };
      expect(exp.helpRequests.find((h) => h.id === tid)?.closed?.outcome).toBe(outcome());
      await rights.requestDeletion(me.accountId);
      const done = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
      expect(done.purged).toContain(me.accountId);
      expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount).toBe(0);
      expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE id = $1', [tid])).rowCount).toBe(0);
    } finally { await op.end(); }
  });
});
