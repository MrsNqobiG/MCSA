import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L799: what planted bugs in triage.ts got past every other test. Who the audit log says did it, what a repeat of the same
 * request is told, what an expert is told when his claim is no longer his, and the warnings the sweep writes.
 * Real database, synthetic ids; every ticket made here is closed at the end.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 triage-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('triage, the edges (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let log: typeof import('../../src/lib/server/log').log;
  let cl: pg.Pool, au: pg.Pool;
  const made: string[] = [];
  const expert = randomUUID(), other = randomUUID();
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    log = (await import('../../src/lib/server/log')).log;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => {
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [made]);
      await cl.end(); await au.end();
    };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  const notSafe = async (extra: Partial<Parameters<typeof triage.raiseTicket>[0]> = {}) => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', ...extra });
    made.push(t.ticketId);
    return t;
  };
  const claimed = async () => { const { ticketId } = await notSafe(); expect(await triage.claimTicket(ticketId, expert)).toBe(true); return ticketId; };
  const audit = async (id: string) => (await au.query(`SELECT actor, event_type, meta FROM audit.log WHERE meta->>'ticketId' = $1 ORDER BY chain_seq`, [id])).rows;
  const events = async (id: string) => (await cl.query(`SELECT kind, meta FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [id])).rows;
  const status = async (id: string) => (await cl.query(`SELECT status FROM clinical.crisis_tickets WHERE id = $1`, [id])).rows[0].status;
  const due = (id: string) => cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [id]);
  const lapse = (id: string) => cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [id]);

  it('a repeat of the same request gives the first answer again: sent to everyone for the top tier, not for the rest', async () => {
    const top = { clientRef: randomUUID() }, low = { clientRef: randomUUID(), source: 'checkin' as const, hint: 'heavy' };
    const a = await notSafe(top), b = await notSafe(low);
    expect([a.tier, a.broadcast, b.tier === 1, b.broadcast]).toEqual([1, true, false, false]);
    expect(await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', ...top })).toEqual(a);
    expect(await triage.raiseTicket({ raisedBy: null, ...low })).toEqual(b);
  });

  it('the facts kept for the human who picks it up are saved with the ticket', async () => {
    const { ticketId } = await notSafe({ meta: { queuedSeconds: 42 } });
    expect((await events(ticketId))[0]).toEqual({ kind: 'created', meta: { source: 'help', tier: 1, hint: 'not_safe', queuedSeconds: 42 } });
  });

  it('the audit log names who did what, with the ticket id and nothing about his health', async () => {
    const info = vi.spyOn(log, 'info').mockImplementation(() => {});
    const id = await claimed();
    expect(await audit(id)).toEqual([
      { actor: 'anonymous', event_type: 'ticket.created', meta: { ticketId: id } },
      { actor: 'system', event_type: 'ticket.broadcast', meta: { ticketId: id } },
      { actor: expert, event_type: 'ticket.claimed', meta: { ticketId: id } }
    ]);
    expect(info).toHaveBeenCalledWith('tier1_broadcast', { ticketId: id });
    expect((await events(id)).at(-1)).toEqual({ kind: 'claimed', meta: { expertId: expert } });
  });

  it('taking the name off is recorded without saying whose it was; doing it for nothing records nothing', async () => {
    const man = randomUUID(), clientRef = randomUUID();
    const { ticketId } = await notSafe({ raisedBy: man, clientRef });
    const before = (await audit(ticketId)).length;
    expect(await triage.takeNameOff(clientRef, other)).toBe(false);
    expect(await audit(ticketId)).toHaveLength(before);
    expect(await triage.takeNameOff(clientRef, man)).toBe(true);
    expect((await audit(ticketId)).slice(before)).toEqual([{ actor: 'anonymous', event_type: 'ticket.name_removed', meta: { ticketId } }]);
  });

  it('nobody claimed it in time: recorded as done by the system, one warning with the number, and none when nothing was due', async () => {
    await triage.sweepTimeouts(); // whatever other tests left
    const warn = vi.spyOn(log, 'warn').mockImplementation(() => {});
    expect(await triage.sweepTimeouts()).toBe(0);
    expect(warn).not.toHaveBeenCalled();
    const { ticketId } = await notSafe();
    await due(ticketId);
    expect(await triage.sweepTimeouts()).toBe(1);
    expect((await audit(ticketId)).at(-1)).toEqual({ actor: 'system', event_type: 'ticket.timeout_fallback', meta: { ticketId } });
    expect(warn.mock.calls).toEqual([['tier1_timeouts_swept', { count: 1 }]]);
  });

  it('a claim that lapsed: recorded as done by the system, one warning with the number, and the expert is told it was returned', async () => {
    await triage.sweepTimeouts();
    const id = await claimed();
    expect(await triage.recordProgress(id, expert, 'still_with_him')).toEqual({ ok: true });
    expect((await events(id)).at(-1)).toEqual({ kind: 'progress', meta: { kind: 'still_with_him' } });
    await lapse(id);
    const warn = vi.spyOn(log, 'warn').mockImplementation(() => {});
    expect(await triage.sweepTimeouts()).toBe(1);
    expect((await audit(id)).slice(-2)).toEqual([
      { actor: 'system', event_type: 'ticket.lease_lapsed', meta: { ticketId: id } },
      { actor: 'system', event_type: 'ticket.returned', meta: { ticketId: id } }
    ]);
    expect(warn.mock.calls).toEqual([['tier1_claims_returned', { count: 1 }]]);
    expect(await triage.recordProgress(id, expert, 'contact')).toEqual({ ok: false, reason: 'returned' });
    expect(await triage.recordProgress(id, other, 'contact')).toEqual({ ok: false, reason: 'not_yours' });
  });

  it('while another server holds the sweep, this one leaves the ticket alone and says nothing was swept', async () => {
    const { ticketId } = await notSafe();
    await due(ticketId);
    const c = await cl.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SELECT pg_advisory_xact_lock(hashtext('mcsa.job.tier1-sweep'))`);
      expect(await triage.sweepTimeouts()).toBe(0);
      expect(await status(ticketId)).toBe('broadcast');
    } finally { await c.query('ROLLBACK'); c.release(); }
    await triage.sweepTimeouts();
    expect(await status(ticketId)).toBe('fallback');
  });

  it('a held expert: the warning is for the top tier only', async () => {
    const warn = vi.spyOn(log, 'warn').mockImplementation(() => {});
    const low = await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
    made.push(low.ticketId);
    expect(await triage.claimTicket(low.ticketId, expert)).toBe(true);
    expect(await triage.handBackHeld(low.ticketId, expert)).toBe(true);
    expect(warn).not.toHaveBeenCalled();
    expect(await triage.handBackHeld(await claimed(), expert)).toBe(true);
    expect(warn.mock.calls).toEqual([['tier1_claims_returned', { count: 1 }]]);
  });

  it('a broken ticket id is answered, never a fault: also a real id with something before or after it', async () => {
    const id = await claimed();
    for (const bad of ['nonsense', 'x' + id, id + 'x']) {
      expect(await triage.claimResult(bad, expert), bad).toBe('gone');
      expect(await triage.heldOutOf(bad, expert), bad).toBe(false);
      expect(await triage.handBackHeld(bad, expert), bad).toBe(false);
    }
  });
});
