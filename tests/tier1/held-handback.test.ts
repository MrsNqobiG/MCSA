import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';

/**
 * L368 (security review F4, 11 Nov; operator: "recommend and assume my agreement"). An expert whose reads are HELD
 * keeps his claim, but cannot read the ticket's words; and while his claim stands no other expert can either
 * ("claim the ticket first"). Recording first contact even renews his lease. So the man could be left with nobody able
 * to read what he wrote. Now, when the guard refuses a held expert, that ticket goes back to the queue the way a lapsed
 * lease does: claim cleared, Tier-1 to the backup roster at once (status fallback, timeout now), recorded as returned
 * with the reason, shown in his own "returned" list, and any other expert may claim it. Written before the fix.
 * Real database (clinical + audit); synthetic ids.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 held-handback SKIPPED: database not configured. Not closable on a skip.');
const EXPERT = '00000000-0000-4000-8000-00000000e601';
const OTHER = '00000000-0000-4000-8000-00000000e602';

describe.skipIf(!HAVE_DB)('a held expert\'s claimed ticket goes back to the queue (Tier 1, L368)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
  });
  afterAll(async () => {
    // close this file's synthetic tickets so no later test or queue meets them
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[]) AND status <> 'closed'`, [made]);
    await Promise.all([cl.end(), au.end()]);
  });
  const made: string[] = [];
  const claimed = async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, EXPERT)).toBe(true);
    made.push(t.ticketId);
    return t.ticketId;
  };
  const row = async (id: string) => (await cl.query(`SELECT status, claimed_by, severity_tier, timeout_at, alert_round FROM clinical.crisis_tickets WHERE id = $1`, [id])).rows[0];
  const events = async (id: string) => (await cl.query(`SELECT kind, meta FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [id])).rows;

  it('his claimed Tier-1 ticket returns at once: claim cleared, fallback now, recorded with the reason, claimable by another', async () => {
    const id = await claimed();
    expect((await row(id)).severity_tier).toBe(1);
    const { log } = await import('../../src/lib/server/log');
    const warn = vi.spyOn(log, 'warn');
    expect(await triage.handBackHeld(id, EXPERT)).toBe(true);
    expect(warn.mock.calls, 'an urgent claim handed back is counted for the on-call monitor').toEqual([['tier1_claims_returned', { count: 1 }]]);
    warn.mockRestore();
    const r = await row(id);
    expect(r.status).toBe('fallback');
    expect(r.claimed_by).toBeNull();
    expect(r.timeout_at.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    const ev = await events(id);
    expect(ev.slice(-2).map((e) => e.kind)).toEqual(['lease_lapsed', 'fallback']);
    expect(ev[ev.length - 2].meta).toMatchObject({ expertId: EXPERT, reason: 'held' });
    expect((await triage.returnedFor(EXPERT)).map((x) => x.ticketId)).toContain(id);
    const audit = (await au.query(`SELECT actor, event_type, meta FROM audit.log WHERE meta->>'ticketId' = $1 AND event_type IN ('ticket.lease_lapsed', 'ticket.returned') ORDER BY chain_seq`, [id])).rows;
    expect(audit.map((a) => a.event_type)).toEqual(['ticket.lease_lapsed', 'ticket.returned']); // as the sweep writes them
    expect(audit.every((a) => a.actor === 'system' && a.meta.reason === 'held')).toBe(true);
    expect(await triage.heldOutOf(id, EXPERT)).toBe(true);
    expect(await triage.heldOutOf(id, OTHER)).toBe(false);
    expect(await triage.claimTicket(id, OTHER)).toBe(true);
  });

  it('only HIS claim, only while it is his: another expert\'s ticket, or one already returned, is untouched', async () => {
    const id = await claimed();
    expect(await triage.handBackHeld(id, OTHER)).toBe(false);
    expect((await row(id)).claimed_by).toBe(EXPERT);
    expect(await triage.handBackHeld(id, EXPERT)).toBe(true);
    expect(await triage.handBackHeld(id, EXPERT)).toBe(false); // twice: the second finds nothing to return
    expect(await triage.handBackHeld('not-a-ticket', EXPERT)).toBe(false);
  });

  it('never mid-contact: after he has read the ticket, or recorded contact, the claim stays his', async () => {
    const read = await claimed();
    await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [read, JSON.stringify({ by: EXPERT })]);
    expect(await triage.handBackHeld(read, EXPERT)).toBe(false);
    expect((await row(read)).claimed_by).toBe(EXPERT);
    const contact = await claimed();
    expect(await triage.recordProgress(contact, EXPERT, 'contact')).toEqual({ ok: true });
    expect(await triage.handBackHeld(contact, EXPERT)).toBe(false);
    expect((await row(contact)).claimed_by).toBe(EXPERT);
  });

  it('a ticket that is not Tier 1 goes back to open: no fallback, no timeout set, no fallback event', async () => {
    const id = (await cl.query(
      `INSERT INTO clinical.crisis_tickets (source, severity_tier, status, claimed_by, claimed_at) VALUES ('checkin', 2, 'claimed', $1, now()) RETURNING id`, [EXPERT])).rows[0].id as string;
    made.push(id);
    const before = await row(id);
    const { log } = await import('../../src/lib/server/log');
    const warn = vi.spyOn(log, 'warn');
    expect(await triage.handBackHeld(id, EXPERT)).toBe(true);
    expect(warn, 'a non-urgent hand-back is not an urgent return').not.toHaveBeenCalled();
    warn.mockRestore();
    const r = await row(id);
    expect(r).toMatchObject({ status: 'open', claimed_by: null, timeout_at: before.timeout_at, alert_round: before.alert_round + 1 });
    expect((await events(id)).map((e) => e.kind)).toEqual(['lease_lapsed']);
  });

  it('a hand-back racing the lease sweep returns the ticket exactly once', async () => {
    const id = await claimed();
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [id]);
    const before = (await row(id)).alert_round;
    await Promise.all([triage.handBackHeld(id, EXPERT), triage.sweepTimeouts()]);
    const kinds = (await events(id)).map((e) => e.kind);
    expect(kinds.filter((k) => k === 'lease_lapsed')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'fallback')).toHaveLength(1);
    expect((await row(id)).alert_round).toBe(before + 1);
  });

  it('the expert page hands the ticket back only when the guard says HELD, never on a lockdown refusal (source check)', () => {
    const code = fs.readFileSync('src/routes/expert/+page.server.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const lockdownLine = code.indexOf('if (!guard.ok && guard.lockdown) return fail(403');
    const heldBranch = code.indexOf('if (!guard.ok) {');
    const call = code.indexOf('handBackHeld(ticketId, me.accountId)');
    expect(lockdownLine).toBeGreaterThan(0);
    expect(heldBranch).toBeGreaterThan(lockdownLine);
    expect(call).toBeGreaterThan(heldBranch);
    expect(code.match(/handBackHeld\(/g)).toHaveLength(1);
    // and the claim action refuses, while he is held, a ticket handed back from him
    expect(code).toMatch(/await isHeld\(me\.accountId\)[^;]*&& await heldOutOf\(ticketId, me\.accountId\)/);
    expect(code.indexOf('heldOutOf(ticketId, me.accountId)')).toBeLessThan(code.indexOf('claimResult(ticketId, me.accountId)'));
  });
});
