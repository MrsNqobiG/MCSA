import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * ST5 (staff-trust addendum v1) — claim leases, written first. A claimed Tier-1 ticket must show a
 * progress event (first contact made, or "still with him") within `claimLeaseSeconds`. If the lease
 * lapses with no progress: the ticket returns (status fallback, claim cleared), the backup roster is
 * alerted exactly as for an unclaimed ticket, the expert can be told, and the lapse and the return are
 * both recorded. Real database; lease expiry is simulated by moving `lease_until` into the past.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_MONITOR);
if (!HAVE_DB) console.error('TIER-1 claim-lease SKIPPED: database not configured.');
const EXPERT = '00000000-0000-4000-8000-00000000e501'; // synthetic, pseudonymous — the clinical store has no FK to accounts
const OTHER = '00000000-0000-4000-8000-00000000e502';

describe.skipIf(!HAVE_DB)('claim leases (ST5, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool, mon: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    return async () => { await Promise.all([cl.end(), au.end(), mon.end()]); };
  });

  const claimed = async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, EXPERT)).toBe(true);
    return t.ticketId;
  };
  const row = async (id: string) => (await cl.query(`SELECT status, claimed_by, lease_until, timeout_at FROM clinical.crisis_tickets WHERE id = $1`, [id])).rows[0];
  const kinds = async (id: string) => (await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [id])).rows.map((r: { kind: string }) => r.kind);
  const lapse = (id: string) => cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [id]);

  it('a claim is a lease: claiming sets lease_until; a sweep before it lapses changes nothing', async () => {
    const id = await claimed();
    const r = await row(id);
    expect(r.status).toBe('claimed');
    expect(r.lease_until).toBeInstanceOf(Date);
    expect(r.lease_until.getTime()).toBeGreaterThan(Date.now());
    await triage.sweepTimeouts();
    expect((await row(id)).status).toBe('claimed');
  });

  it('claim then silence: the ticket returns, the fallback path fires, the lapse and the return are recorded', async () => {
    const id = await claimed();
    await lapse(id);
    await triage.sweepTimeouts();
    const r = await row(id);
    expect(r.status).toBe('fallback');
    expect(r.claimed_by).toBeNull();
    expect(r.timeout_at.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    expect((await kinds(id)).slice(-2)).toEqual(['lease_lapsed', 'fallback']);
    const ev = (await au.query(`SELECT event_type FROM audit.log WHERE meta->>'ticketId' = $1 ORDER BY id`, [id])).rows.map((e: { event_type: string }) => e.event_type);
    expect(ev).toContain('ticket.lease_lapsed');
    expect(ev).toContain('ticket.returned');
    // any on-call expert may claim it again, exactly as an unclaimed ticket
    expect(await triage.claimTicket(id, OTHER)).toBe(true);
    // the expert who held it can be told, in the addendum's words
    const told = await triage.returnedFor(EXPERT);
    expect(told.some((x) => x.ticketId === id)).toBe(true);
    expect(triage.RETURNED_LINE).toBe("Returned to the queue so he isn't left waiting.");
  });

  it('claim then progress within the lease: the ticket stays claimed and the lease is renewed', async () => {
    const id = await claimed();
    const before = (await row(id)).lease_until.getTime();
    await new Promise((r) => setTimeout(r, 20));
    expect(await triage.recordProgress(id, EXPERT, 'contact')).toEqual({ ok: true });
    const after = await row(id);
    expect(after.lease_until.getTime()).toBeGreaterThan(before);
    await triage.sweepTimeouts();
    expect((await row(id)).status).toBe('claimed');
    expect(await kinds(id)).toContain('progress');
    // only the expert holding the claim may record progress
    expect(await triage.recordProgress(id, OTHER, 'still_with_him')).toEqual({ ok: false, reason: 'not_yours' });
    expect(await triage.recordProgress(id, EXPERT, 'nonsense' as never)).toEqual({ ok: false, reason: 'bad_kind' });
  });

  it('progress after the sweep returned his ticket says "returned" (never "not yours"), fixed order', async () => {
    const id = await claimed();
    await lapse(id);
    await triage.sweepTimeouts();
    expect(await triage.recordProgress(id, EXPERT, 'still_with_him')).toEqual({ ok: false, reason: 'returned' });
    expect(await triage.recordProgress(id, OTHER, 'still_with_him'), 'another expert never held it').toEqual({ ok: false, reason: 'not_yours' });
  });

  it('no race: a progress event and the sweep never both win — the lease cannot lapse while progress is recorded', async () => {
    for (let i = 0; i < 20; i++) {
      const id = await claimed();
      await lapse(id); // already due: the sweep and the progress race for the same row
      const [p] = await Promise.all([triage.recordProgress(id, EXPERT, 'still_with_him'), triage.sweepTimeouts()]);
      const r = await row(id);
      const k = await kinds(id);
      if (p.ok) {
        expect(r.status).toBe('claimed'); // progress won: the lease was renewed, the sweep found nothing due
        expect(k).not.toContain('lease_lapsed');
      } else {
        expect(p).toEqual({ ok: false, reason: 'returned' }); // the sweep won: he is told it was returned
        expect(r.status).toBe('fallback');
        expect(k).not.toContain('progress');
      }
    }
  });

  it('the monitor sees a returned ticket exactly as an unclaimed one', async () => {
    const id = await claimed();
    await lapse(id);
    await triage.sweepTimeouts();
    const q = (sql: string, p?: unknown[]) => mon.query(sql, p);
    const alerts = await runDetectors({ q, now: new Date(Date.now() + 1000), cfg, only: ['tier1_unclaimed', 'fallback_fired'] });
    const names = alerts.map((a: { detector: string }) => a.detector).sort();
    expect(names).toEqual(['fallback_fired', 'tier1_unclaimed']);
    expect(await triage.claimTicket(id, OTHER)).toBe(true); // tidy: claimed tickets no longer count as unclaimed
  });
});
