import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import cfg from '../../config/triage.v0.json';

/**
 * L756: what a new ticket looks like in the real database, for every route that sets a level. The levels and the
 * timeout are read from config (the clinician's, unsigned), never written here. Before this, a heavy check-in or a
 * flagged post could have lost its level, and a Tier 1 timeout could have been in the past, with every test green.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 triage-routing SKIPPED: database not configured.');
const EXPERT = '00000000-0000-4000-8000-00000000e756'; // synthetic, pseudonymous
const d = cfg.sourceDefaults;
const ROUTES = [
  { source: 'help', hint: 'not_safe', tier: d.help_not_safe },
  { source: 'help', hint: 'other_danger', tier: d.help_other_danger },
  { source: 'checkin', hint: 'heavy', tier: d.checkin_heavy },
  { source: 'composer', hint: undefined, tier: d.composer_lexicon_match },
  { source: 'help', hint: undefined, tier: d.unassessed } /* F284 (operator, 8 Dec): no severity = urgent */,
  { source: 'checkin', hint: 'okay', tier: null },
  { source: 'checkin', hint: undefined, tier: d.unassessed } /* a mood tap always names its mood; one that names none is unassessed */,
  { source: 'checkin', hint: 'not_safe', tier: d.unassessed },
  { source: 'dm', hint: undefined, tier: d.unassessed },
  { source: 'manual', hint: undefined, tier: d.unassessed },
  { source: 'manual', hint: 'check_in_yes', tier: null }
] as const;

describe.skipIf(!HAVE_DB)('a new ticket carries the level of its route (L756, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool, au: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });
  const audits = async (id: string) =>
    (await au.query(`SELECT event_type FROM audit.log WHERE meta->>'ticketId' = $1 ORDER BY id`, [id])).rows.map((r: { event_type: string }) => r.event_type);

  for (const { source, hint, tier } of ROUTES) {
    it(`${source} / ${hint ?? 'no hint'}: level ${tier ?? 'none'}, and only Tier 1 is broadcast with a timeout`, async () => {
      const before = Date.now();
      const t = await triage.raiseTicket({ raisedBy: null, source, hint });
      const after = Date.now();
      const tier1 = tier === 1;
      expect(t).toMatchObject({ tier, broadcast: tier1 });

      const row = (await cl.query(`SELECT severity_tier, timeout_at FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0];
      expect(row.severity_tier).toBe(tier);
      if (tier1) {
        expect(row.timeout_at.getTime()).toBeGreaterThanOrEqual(before + cfg.tier1TimeoutSeconds * 1000);
        expect(row.timeout_at.getTime()).toBeLessThanOrEqual(after + cfg.tier1TimeoutSeconds * 1000);
      } else expect(row.timeout_at).toBeNull();

      const kinds = (await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [t.ticketId])).rows.map((r: { kind: string }) => r.kind);
      expect(kinds.filter((k) => k === 'created' || k === 'broadcast')).toEqual(tier1 ? ['created', 'broadcast'] : ['created']);
      expect((await audits(t.ticketId)).filter((k) => k === 'ticket.created' || k === 'ticket.broadcast')).toEqual(tier1 ? ['ticket.created', 'ticket.broadcast'] : ['ticket.created']);
    });
  }

  it('one that nobody assessed is marked as that, and the others are not', async () => {
    const mark = async (o: object) => (await cl.query(`SELECT meta->>'unassessed' AS u FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'created'`, [(await triage.raiseTicket({ raisedBy: null, ...o } as never)).ticketId])).rows[0].u;
    expect(d.unassessed).toBe(1);
    expect([await mark({ source: 'help' }), await mark({ source: 'manual' }), await mark({ source: 'dm' }), await mark({ source: 'checkin' })]).toEqual(['true', 'true', 'true', 'true']);
    for (const o of [{ source: 'help', hint: 'not_safe' }, { source: 'help', hint: 'other_danger' }, { source: 'composer' }, { source: 'composer', tier: 2 }, { source: 'checkin', hint: 'heavy' }, { source: 'checkin', hint: 'okay' }, { source: 'manual', hint: 'check_in_yes' }]) expect(await mark(o)).toBeNull();
  });

  it('progress on a claimed ticket is audited against that ticket', async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, EXPERT)).toBe(true);
    expect(await triage.recordProgress(t.ticketId, EXPERT, 'contact')).toEqual({ ok: true });
    expect(await audits(t.ticketId)).toContain('ticket.progress');
  });

  it('a sweep counts the claims it returns, whether or not other tickets timed out', async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, EXPERT)).toBe(true);
    await triage.sweepTimeouts(); // clears what earlier tests left behind
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t.ticketId]);
    expect(await triage.sweepTimeouts()).toBeGreaterThan(0);
  });
});
