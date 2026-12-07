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
    expect(await triage.closeTicket(id, EXPERT, outcome()), 'closing twice: his own repeat is fine (L402 gate)').toEqual({ ok: true });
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

  it('L402 gate: a repeated close after HIS close is fine (a double tap); a closed ticket is never "returned to the queue"', async () => {
    const id = await claimed();
    await triage.recordProgress(id, EXPERT, 'contact');
    expect(await triage.closeTicket(id, EXPERT, outcome())).toEqual({ ok: true });
    expect(await triage.closeTicket(id, EXPERT, outcome()), 'the same expert again').toEqual({ ok: true });
    expect(await triage.closeTicket(id, OTHER, outcome())).toEqual({ ok: false, reason: 'not_yours' });
    expect(await triage.closeTicket('not-a-uuid', EXPERT, outcome())).toEqual({ ok: false, reason: 'not_yours' });
  });

  it('L402 (operator 6 Dec, "Admin, with a typed reason"): an admin closes a ticket that names no account; the reason stays in the clinical store, the audit gets the id only', async () => {
    const ADMIN = '00000000-0000-4000-8000-00000000c1a1';
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'too short'), 'a reason of at least 10 characters').toEqual({ ok: false, reason: 'bad_reason' });
    const why = 'no route to him: raised signed out, nobody could reach him (synthetic)';
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, why)).toEqual({ ok: true });
    expect((await row(t.ticketId)).status).toBe('closed');
    const ev = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'closed'`, [t.ticketId])).rows;
    expect(ev.map((e) => e.meta)).toEqual([{ adminId: ADMIN, outcome: 'not_reachable', reason: why }]);
    const audit = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'ticket.closed_unreachable' AND meta->>'ticketId' = $1`, [t.ticketId])).rows;
    expect(audit.map((a) => a.meta)).toEqual([{ ticketId: t.ticketId }]);
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, why)).toEqual({ ok: false, reason: 'closed' });
  });

  it('L402: never a ticket that names an account (he can be reached), never one an expert is working on now (live Tier-1 lease)', async () => {
    const ADMIN = '00000000-0000-4000-8000-00000000c1a1';
    const why = 'nobody could be reached (synthetic test reason)';
    const linked = await triage.raiseTicket({ raisedBy: EXPERT, source: 'help', hint: 'not_safe' });
    expect(await triage.closeUnreachable(linked.ticketId, ADMIN, why)).toEqual({ ok: false, reason: 'reachable' });
    const worked = await claimed(); // anonymous, claimed by an expert with a live lease
    expect(await triage.closeUnreachable(worked, ADMIN, why)).toEqual({ ok: false, reason: 'being_worked' });
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [worked]);
    expect(await triage.closeUnreachable(worked, ADMIN, why), 'once the lease has run out, nobody is on it').toEqual({ ok: true });
    const list = await triage.unreachableTickets();
    expect(list.find((x) => x.id === linked.ticketId), 'a ticket naming an account is never listed').toBeUndefined();
  });

  it('L402 (operator 6 Dec, "All urgent shown, newest first"; 8 Dec, "Pages, never hidden"): a new urgent request is first, however many old ones wait; every request is on some page, urgent ones before the rest', async () => {
    for (let i = 0; i < 55; i++) await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' }); // non-urgent backlog
    const old: string[] = [];
    for (let i = 0; i < 52; i++) old.push((await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId);
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '2 days', round_started_at = now() - interval '2 days' WHERE id = ANY($1::uuid[])`, [old]);
    const fresh = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    const first = await triage.expertQueue();
    expect(first.length, 'a page holds at most 50').toBe(50);
    expect(String(first[0].id), 'the newest urgent request is first').toBe(fresh);
    const q: Record<string, unknown>[] = [];
    for (let off = 0; ; off += 50) { const page = await triage.expertQueue(50, off); q.push(...page); if (page.length < 50) break; }
    expect(new Set(q.map((r) => String(r.id))).size, 'no request is on two pages').toBe(q.length);
    const waiting = Number((await cl.query(`SELECT count(*) AS n FROM clinical.crisis_tickets WHERE status IN ('open','broadcast','fallback')`)).rows[0].n);
    expect(waiting, 'the backlog is there').toBeGreaterThanOrEqual(55 + 52 + 1);
    expect(q.length, 'every waiting request is on some page').toBe(waiting);
    const urgent = q.filter((r) => r.severity_tier === 1).map((r) => String(r.id));
    for (const id of [...old, fresh]) expect(urgent, 'every waiting urgent request is listed').toContain(id);
    expect(q.findIndex((r) => r.severity_tier !== 1), 'urgent ones all come first').toBe(urgent.length);
  });

  it('L402 (mutation score): the edges of both closes', async () => {
    const ADMIN = '00000000-0000-4000-8000-00000000c1a1';
    expect(triage.CLOSE_OUTCOME_CHOICES).toEqual([{ value: 'supported', label: 'supported' }, { value: 'referred_on', label: 'referred on' }]);
    const id = await claimed();
    expect(await triage.closeTicket(id, EXPERT, outcome()), 'his claim, no contact yet').toEqual({ ok: false, reason: 'no_contact' });
    expect(await triage.closeTicket(id, OTHER, outcome()), 'not his claim').toEqual({ ok: false, reason: 'not_yours' });
    expect(await triage.closeTicket('00000000-0000-4000-8000-0000000000fe', EXPERT, outcome()), 'no such ticket').toEqual({ ok: false, reason: 'not_yours' });
    const t = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, '   nine ch   '), 'padding never counts').toEqual({ ok: false, reason: 'bad_reason' });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'x'.repeat(301))).toEqual({ ok: false, reason: 'bad_reason' });
    expect(await triage.closeUnreachable('not-a-uuid', ADMIN, 'x'.repeat(10))).toEqual({ ok: false, reason: 'not_found' });
    expect(await triage.closeUnreachable('00000000-0000-4000-8000-0000000000ff', ADMIN, 'x'.repeat(10))).toEqual({ ok: false, reason: 'not_found' });
    const worked = await claimed();
    const listed = await triage.unreachableTickets();
    const a = listed.find((x) => x.id === t.ticketId), w = listed.find((x) => x.id === worked);
    expect(a).toMatchObject({ id: t.ticketId, status: 'open', beingWorked: false });
    expect(a!.tier === null || typeof a!.tier === 'number').toBe(true);
    expect(Date.parse(a!.createdAt)).toBeGreaterThan(Date.now() - 600_000);
    expect(w).toMatchObject({ status: 'claimed', beingWorked: true });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'x'.repeat(10)), 'exactly 10 is enough').toEqual({ ok: true });
    const t2 = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    expect(await triage.closeUnreachable(t2.ticketId, ADMIN, 'y'.repeat(300)), 'exactly 300 is allowed').toEqual({ ok: true });
  });
});
