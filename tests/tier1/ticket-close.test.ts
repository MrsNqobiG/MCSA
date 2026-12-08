import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import triageCfg from '../../config/triage.v0.json';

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
  let decryptField: typeof import('../../src/lib/server/crypto').decryptField;
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    ({ decryptField } = await import('../../src/lib/server/crypto'));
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
    // gate 8 #37: the asking step's read agrees with the close: no contact, not his claim, or not a whole id is false
    expect(await triage.contactOnClaim(id, EXPERT)).toBe(false);
    expect((await triage.recordProgress(id, EXPERT, 'contact')).ok).toBe(true);
    expect(await triage.contactOnClaim(id, EXPERT)).toBe(true);
    expect(await triage.contactOnClaim(id, crypto.randomUUID())).toBe(false);
    expect(await triage.contactOnClaim(id + 'x', EXPERT)).toBe(false);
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

  const ADMIN = '00000000-0000-4000-8000-00000000c1a1';
  const WAIT = triageCfg.adminCloseMinWaitMinutes;
  /** every clock the admin rule reads moved back by `minutes` (its creation, its round, its fallback events) */
  const age = async (id: string, minutes: number) => {
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - make_interval(mins => $2), round_started_at = round_started_at - make_interval(mins => $2), claimed_at = claimed_at - make_interval(mins => $2) WHERE id = $1`, [id, minutes]);
    await cl.query(`UPDATE clinical.ticket_events SET at = at - make_interval(mins => $2) WHERE ticket_id = $1`, [id, minutes]);
  };
  /** an anonymous Tier-1 request whose first alert round ran out unclaimed: the sweep moved it to the backup roster */
  const fellBack = async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [t.ticketId]);
    await triage.sweepTimeouts();
    expect((await row(t.ticketId)).status).toBe('fallback');
    return t.ticketId;
  };

  it('L402 gate 8 (#18; operator 8 Dec "Alert, then closable"): a request never given a severity is urgent: alerted at once, leased when claimed, swept to the backup roster, and an admin may close it only after that', async () => {
    for (const raise of [{ source: 'manual' as const }, { source: 'help' as const }, { source: 'dm' as const }]) {
      const t = await triage.raiseTicket({ raisedBy: null, ...raise });
      expect([t.tier, t.broadcast], `${raise.source}: not yet assessed, alerted like Tier 1`).toEqual([null, true]);
      expect((await row(t.ticketId)).status).toBe('broadcast');
      expect((await cl.query(`SELECT count(*)::int n FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'broadcast'`, [t.ticketId])).rows[0].n).toBe(1);
      await age(t.ticketId, WAIT + 60);
      expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'nobody could be reached (synthetic)'), 'never while its first alert round runs').toEqual({ ok: false, reason: 'too_soon' });
    }
    const u = await triage.raiseTicket({ raisedBy: null, source: 'manual' });
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [u.ticketId]);
    await triage.sweepTimeouts();
    expect((await row(u.ticketId)).status, 'its alerts ran out: the backup roster').toBe('fallback');
    await age(u.ticketId, WAIT + 60);
    expect(await triage.closeUnreachable(u.ticketId, ADMIN, 'nobody could be reached (synthetic)')).toEqual({ ok: true });
    const c = await triage.raiseTicket({ raisedBy: null, source: 'manual' });
    expect(await triage.claimTicket(c.ticketId, EXPERT)).toBe(true);
    expect((await row(c.ticketId)).lease_until, 'claimed: leased like Tier 1 (silence returns it)').not.toBeNull();
  });

  it('L402 (operator 6 Dec, "Admin, with a typed reason"; 8 Dec, "Only after the alerts ran out"): an admin closes an anonymous urgent request only after the backup round and the wait; the reason is encrypted, the audit gets the id only', async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const why = 'no route to him: raised signed out, nobody could reach him (synthetic)';
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'too short'), 'a reason of at least 10 characters').toEqual({ ok: false, reason: 'bad_reason' });
    await age(t.ticketId, WAIT + 60);
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, why), 'never while its first alert round runs, however old').toEqual({ ok: false, reason: 'too_soon' });
    expect((await row(t.ticketId)).status).toBe('broadcast');
    const id = await fellBack();
    expect(await triage.closeUnreachable(id, ADMIN, why), 'the backup round has only just begun').toEqual({ ok: false, reason: 'too_soon' });
    await age(id, WAIT - 1);
    expect(await triage.closeUnreachable(id, ADMIN, why), 'a minute short of the wait').toEqual({ ok: false, reason: 'too_soon' });
    await age(id, 2);
    expect(await triage.closeUnreachable(id, ADMIN, why)).toEqual({ ok: true });
    expect((await row(id)).status).toBe('closed');
    const ev = (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'closed'`, [id])).rows;
    expect(ev).toHaveLength(1);
    expect(Object.keys(ev[0].meta).sort(), 'never the reason in plain text').toEqual(['adminId', 'outcome', 'reason_enc']);
    expect(ev[0].meta).toMatchObject({ adminId: ADMIN, outcome: 'not_reachable' });
    expect(JSON.stringify(ev[0].meta)).not.toContain('nobody could reach him');
    expect(decryptField(Buffer.from(ev[0].meta.reason_enc, 'base64')), 'the reason, field-encrypted').toBe(why);
    const audit = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'ticket.closed_unreachable' AND meta->>'ticketId' = $1`, [id])).rows;
    expect(audit.map((a) => a.meta)).toEqual([{ ticketId: id }]);
    expect(await triage.closeUnreachable(id, ADMIN, why)).toEqual({ ok: false, reason: 'closed' });
  });

  it('L402 (operator 8 Dec): never one naming an account, never while claimed (any tier, any lease), never after any contact, never by an admin on hold', async () => {
    const why = 'nobody could be reached (synthetic test reason)';
    const linked = await triage.raiseTicket({ raisedBy: EXPERT, source: 'help', hint: 'not_safe' });
    await age(linked.ticketId, WAIT + 60);
    expect(await triage.closeUnreachable(linked.ticketId, ADMIN, why)).toEqual({ ok: false, reason: 'reachable' });
    const worked = await claimed(); // anonymous Tier-1, claimed, live lease
    await age(worked, WAIT + 60);
    expect(await triage.closeUnreachable(worked, ADMIN, why)).toEqual({ ok: false, reason: 'being_worked' });
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [worked]);
    expect(await triage.closeUnreachable(worked, ADMIN, why), 'a lapsed lease the sweep has not returned yet is still claimed').toEqual({ ok: false, reason: 'being_worked' });
    const low = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    expect(await triage.claimTicket(low.ticketId, EXPERT)).toBe(true);
    await age(low.ticketId, WAIT + 60);
    expect((await row(low.ticketId)).lease_until, 'a non-Tier-1 claim has no lease').toBeNull();
    expect(await triage.closeUnreachable(low.ticketId, ADMIN, why), 'a lower-tier claim, no lease: still held').toEqual({ ok: false, reason: 'being_worked' });
    // contact recorded, then the claim lapsed and the ticket went back to the backup roster: only an expert's close fits
    const reached = await claimed();
    expect((await triage.recordProgress(reached, EXPERT, 'contact')).ok).toBe(true);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [reached]);
    await triage.sweepTimeouts();
    expect((await row(reached)).status).toBe('fallback');
    await age(reached, WAIT + 60);
    expect(await triage.closeUnreachable(reached, ADMIN, why)).toEqual({ ok: false, reason: 'contacted' });
    const op = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      const HELD = crypto.randomUUID();
      const ok = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
      await age(ok.ticketId, WAIT + 1);
      await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 99)`, [HELD]);
      expect(await triage.closeUnreachable(ok.ticketId, HELD, why)).toEqual({ ok: false, reason: 'held' });
      expect((await row(ok.ticketId)).status).toBe('open');
      expect(await triage.closeUnreachable(ok.ticketId, ADMIN, why), 'a lower-tier request, unclaimed, after the wait').toEqual({ ok: true });
    } finally { await op.end(); }
    const list = await triage.unreachableTickets(10_000);
    expect(list.find((x) => x.id === linked.ticketId), 'a ticket naming an account is never listed').toBeUndefined();
    // the sweep above also returned `worked` (its lease had run out): a new backup round, so its wait starts again
    expect(list.find((x) => x.id === worked)).toMatchObject({ status: 'fallback', beingWorked: false, closable: false, contacted: false });
    expect(list.find((x) => x.id === low.ticketId)).toMatchObject({ beingWorked: true, closable: false });
    expect(list.find((x) => x.id === reached)).toMatchObject({ beingWorked: false, closable: false, contacted: true, status: 'fallback' });
  });

  it('L402 gate 7: the admin list is paged with its total, newest first, never cut off silently', async () => {
    for (let i = 0; i < 3; i++) await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    const total = await triage.unreachableCount();
    const direct = Number((await cl.query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE raised_by IS NULL AND status <> 'closed'`)).rows[0].n);
    expect(total).toBe(direct);
    const seen: string[] = [];
    for (let off = 0; ; off += 2) { const page = await triage.unreachableTickets(2, off); expect(page.length).toBeLessThanOrEqual(2); seen.push(...page.map((t) => t.id)); if (page.length < 2) break; }
    expect(new Set(seen).size, 'each on exactly one page').toBe(seen.length);
    expect(seen.length, 'every one reachable').toBe(total);
    const all = await triage.unreachableTickets(10_000);
    expect(all.map((t) => t.id)).toEqual(seen);
    for (let i = 1; i < all.length; i++) expect(Date.parse(all[i].createdAt)).toBeLessThanOrEqual(Date.parse(all[i - 1].createdAt));
    expect((await triage.unreachableTickets()).length, 'the default page is 50 at most').toBeLessThanOrEqual(50);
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
    // gate 8 #18: urgent = Tier 1 or not yet assessed (urgent.js)
    const isU = (r: Record<string, unknown>) => r.severity_tier === 1 || r.severity_tier === null;
    const urgent = q.filter(isU).map((r) => String(r.id));
    for (const id of [...old, fresh]) expect(urgent, 'every waiting urgent request is listed').toContain(id);
    expect(q.findIndex((r) => !isU(r)), 'urgent ones all come first').toBe(urgent.length);
  });

  it('L402 gate 8 (#16): a request moved to the backup roster counts its backup alert as its newest round, in the order and in "waiting since"', async () => {
    const a = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '3 hours', round_started_at = now() - interval '3 hours', timeout_at = now() - interval '1 second' WHERE id = $1`, [a]);
    const b = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '1 hour', round_started_at = now() - interval '1 hour' WHERE id = $1`, [b]);
    await triage.sweepTimeouts(); // a's first round ran out: the backup roster is alerted now
    expect((await row(a)).status).toBe('fallback');
    const q: Record<string, any>[] = [];
    for (let off = 0; ; off += 50) { const page = await triage.expertQueue(50, off); q.push(...page); if (page.length < 50) break; }
    const ia = q.findIndex((r) => String(r.id) === a), ib = q.findIndex((r) => String(r.id) === b);
    expect(ia, 'its backup alert (just now) is newer than b\'s round (an hour ago)').toBeLessThan(ib);
    const fb = (await cl.query(`SELECT max(at) AS at FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'fallback'`, [a])).rows[0].at as Date;
    expect((q[ia].waiting_since as Date).toISOString(), 'waiting since its backup alert').toBe(fb.toISOString());
  });

  it('L402 gate 8 (#48): the wait counts from the backup alert, even when its creation and round are long past', async () => {
    const id = await fellBack();
    const why = 'raised signed out; nobody can reach him (synthetic)';
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - make_interval(mins => $2), round_started_at = round_started_at - make_interval(mins => $2) WHERE id = $1`, [id, WAIT + 60]);
    expect(await triage.closeUnreachable(id, ADMIN, why), 'its backup alert has only just gone').toEqual({ ok: false, reason: 'too_soon' });
    await cl.query(`UPDATE clinical.ticket_events SET at = at - make_interval(mins => $2) WHERE ticket_id = $1`, [id, WAIT + 1]);
    expect(await triage.closeUnreachable(id, ADMIN, why)).toEqual({ ok: true });
  });

  it('L402 (mutation score): the edges of both closes', async () => {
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
    let listed = await triage.unreachableTickets(10_000);
    expect(listed.find((x) => x.id === t.ticketId), 'raised just now: listed, not yet closable').toMatchObject({ closable: false, contacted: false });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'x'.repeat(10))).toEqual({ ok: false, reason: 'too_soon' });
    await age(t.ticketId, WAIT + 1);
    listed = await triage.unreachableTickets(10_000);
    const a = listed.find((x) => x.id === t.ticketId), w = listed.find((x) => x.id === worked);
    expect(a).toMatchObject({ id: t.ticketId, status: 'open', beingWorked: false, closable: true, contacted: false });
    expect(a!.tier === null || typeof a!.tier === 'number').toBe(true);
    expect(Date.parse(a!.createdAt)).toBeGreaterThan(Date.now() - (WAIT + 11) * 60_000);
    expect(Date.parse(a!.createdAt)).toBeLessThan(Date.now() - WAIT * 60_000);
    expect(w).toMatchObject({ status: 'claimed', beingWorked: true });
    expect(await triage.closeUnreachable(t.ticketId, ADMIN, 'x'.repeat(10)), 'exactly 10 is enough').toEqual({ ok: true });
    const t2 = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    await age(t2.ticketId, WAIT + 1);
    expect(await triage.closeUnreachable(t2.ticketId, ADMIN, 'y'.repeat(300)), 'exactly 300 is allowed').toEqual({ ok: true });
  });
});
