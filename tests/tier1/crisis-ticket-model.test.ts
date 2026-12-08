import { describe, it, expect, beforeAll } from 'vitest';
import fc from 'fast-check';
import pg from 'pg';
import triageCfg from '../../config/triage.v0.json';
import lifecycle from '../../config/crisis-ticket-lifecycle.v0.json';

/**
 * L80 — MODEL-BASED testing of the crisis ticket (fast-check). Instead of a handful of hand-picked
 * scenarios, fast-check generates random SEQUENCES of what can happen to tickets — raise, claim, two
 * experts claiming at once, progress by the right or wrong expert, the Tier-1 timeout, a lapsed lease —
 * runs each against the REAL code and the real database, and after every step compares every ticket with
 * the table in config/crisis-ticket-lifecycle.v0.json and checks the safety properties listed there. When
 * a sequence breaks a property, fast-check shrinks it to the shortest sequence that still does and prints
 * its seed, so it can be replayed exactly.
 *
 * Time is not waited for: the "timeout" and "lapse" commands move the ticket's own deadline into the past
 * and run the sweep, exactly as the claim-lease suite does. Right after a raise or a claim, the test pushes
 * the real deadlines a day out, so nothing expires by the clock in the middle of a sequence. The seed is
 * fixed (FC_SEED overrides) so CI is reproducible.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 crisis-ticket model SKIPPED: database not configured.');

type Status = (typeof lifecycle.states)[number];
/** everContact: any contact ever recorded (L402: the admin close never follows one); waited: the admin wait has passed since its last alert round */
type Ticket = { id: string; tier: number | null; status: Status; claimedBy: string | null; contactBy?: string | null; everContact?: boolean; waited?: boolean };
type Model = { tickets: Ticket[] };
const EXPERTS = ['00000000-0000-4000-8000-00000000f701', '00000000-0000-4000-8000-00000000f702', '00000000-0000-4000-8000-00000000f703'];
const SEED = Number(process.env.FC_SEED ?? 20261001);
const ADMIN = '00000000-0000-4000-8000-00000000a701';
const WAIT = triageCfg.adminCloseMinWaitMinutes;

const urgent = (tier: number | null) => tier === null || tier === 1; // gate 8 #18 (urgent.js)

/** The ONE transition table: the model's expected next state comes from config, never from the code under test. */
function expected(action: string, t: Ticket | null, tier: number | null): Status | null {
  const rows = lifecycle.transitions.filter((r) => r.action === action);
  const row = rows.find((r) => (t ? r.from.includes(t.status) : r.from.length === 0) && (action !== 'raise' || r.when.startsWith('urgent') === urgent(tier)));
  return row ? (row.to as Status) : null;
}

describe.skipIf(!HAVE_DB)('crisis ticket — random command sequences against the real code (L80, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => { await cl.end(); };
  });

  const farDeadlines = (id: string) =>
    cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = CASE WHEN timeout_at IS NULL THEN NULL ELSE now() + interval '1 day' END,
                                                 lease_until = CASE WHEN lease_until IS NULL THEN NULL ELSE now() + interval '1 day' END WHERE id = $1`, [id]);

  async function checkAll(m: Model) {
    if (!m.tickets.length) return;
    const { rows } = await cl.query(`SELECT id, status, claimed_by, severity_tier FROM clinical.crisis_tickets WHERE id = ANY($1::uuid[])`, [m.tickets.map((t) => t.id)]);
    type Row = { id: string; status: string; claimed_by: string | null; severity_tier: number | null };
    const byId = new Map((rows as Row[]).map((r) => [r.id, r]));
    for (const t of m.tickets) {
      const r = byId.get(t.id) as Row;
      expect(r, `ticket ${t.id} must still exist`).toBeTruthy();
      expect(r.status, `status of a tier-${t.tier} ticket`).toBe(t.status);
      expect(r.claimed_by).toBe(t.claimedBy);
      expect(r.severity_tier, 'tierFixed').toBe(t.tier);
      if (urgent(t.tier)) expect(['broadcast', 'claimed', 'fallback', 'closed'], 'tier1NeverParked (urgent)').toContain(r.status);
      expect(r.status === 'claimed', 'claimedIffClaimer').toBe(r.claimed_by !== null);
    }
  }

  class Raise implements fc.AsyncCommand<Model, Model> {
    constructor(readonly kind: 0 | 1 | 2) {}
    check = () => true;
    async run(m: Model) {
      // 0: Tier 1; 1: an assessed lower tier; 2: not yet assessed (urgent since gate 8 #18)
      const res = this.kind === 0
        ? await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })
        : this.kind === 1 ? await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' })
          : await triage.raiseTicket({ raisedBy: null, source: 'manual' });
      await farDeadlines(res.ticketId);
      const to = expected('raise', null, res.tier)!;
      m.tickets.push({ id: res.ticketId, tier: res.tier, status: to, claimedBy: null });
      expect(res.broadcast, 'an urgent ticket is broadcast at once').toBe(urgent(res.tier));
      await checkAll(m);
    }
    toString = () => `raise(${['tier1', 'tier2', 'unassessed'][this.kind]})`;
  }

  class Claim implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const to = expected('claim', t, t.tier);
      const won = await triage.claimTicket(t.id, EXPERTS[this.e]);
      expect(won, `claim from ${t.status}`).toBe(to !== null);
      if (won) { t.status = to!; t.claimedBy = EXPERTS[this.e]; t.contactBy = null; await farDeadlines(t.id); }
      await checkAll(m);
    }
    toString = () => `claim(#${this.i}, expert${this.e})`;
  }

  class ClaimRace implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const to = expected('claim', t, t.tier);
      const wins = await Promise.all([triage.claimTicket(t.id, EXPERTS[0]), triage.claimTicket(t.id, EXPERTS[1])]);
      expect(wins.filter(Boolean).length, 'oneClaimer').toBe(to !== null ? 1 : 0);
      if (to !== null) { t.status = to; t.claimedBy = wins[0] ? EXPERTS[0] : EXPERTS[1]; t.contactBy = null; await farDeadlines(t.id); }
      await checkAll(m);
    }
    toString = () => `claimRace(#${this.i})`;
  }

  class Progress implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const mine = t.status === 'claimed' && t.claimedBy === EXPERTS[this.e];
      const res = await triage.recordProgress(t.id, EXPERTS[this.e], 'still_with_him');
      expect(res.ok, 'onlyClaimerProgresses').toBe(mine && expected('progress', t, t.tier) !== null);
      if (res.ok) await farDeadlines(t.id);
      await checkAll(m);
    }
    toString = () => `progress(#${this.i}, expert${this.e})`;
  }

  // L391: first contact (a progress kind that also makes the ticket closable), and the close itself
  class Contact implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const mine = t.status === 'claimed' && t.claimedBy === EXPERTS[this.e];
      const res = await triage.recordProgress(t.id, EXPERTS[this.e], 'contact');
      expect(res.ok, 'onlyClaimerProgresses').toBe(mine);
      if (res.ok) { t.contactBy = EXPERTS[this.e]; t.everContact = true; await farDeadlines(t.id); }
      await checkAll(m);
    }
    toString = () => `contact(#${this.i}, expert${this.e})`;
  }

  class Close implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const res = await triage.closeTicket(t.id, EXPERTS[this.e], triage.CLOSE_OUTCOMES[0]);
      // L394: contact recorded by THIS expert on THIS claim (reset on every claim and every return to the queue)
      const allowed = t.status === 'claimed' && t.claimedBy === EXPERTS[this.e] && t.contactBy === EXPERTS[this.e] && expected('close', t, t.tier) !== null;
      expect(res.ok, 'onlyContactedCloses').toBe(allowed);
      if (res.ok) { t.status = 'closed'; t.claimedBy = null; }
      await checkAll(m);
    }
    toString = () => `close(#${this.i}, expert${this.e})`;
  }

  /** L402: an admin closes a ticket that names no account (every model ticket is raised anonymously) as not reachable */
  class CloseUnreachable implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const res = await triage.closeUnreachable(t.id, ADMIN, 'nobody could be reached (synthetic model run)');
      // L402 (operator 8 Dec): the table says from where (never broadcast, never claimed); an urgent one only once it fell
      // back; never after any contact; only once the wait has passed since its last alert round
      const allowed = expected('closeUnreachable', t, t.tier) !== null && (!urgent(t.tier) || t.status === 'fallback') && !t.everContact && t.waited === true;
      expect(res.ok, 'unreachableClosedOnlyAfterTheAlertsRanOut').toBe(allowed);
      if (res.ok) { t.status = 'closed'; t.claimedBy = null; }
      await checkAll(m);
    }
    toString = () => `closeUnreachable(#${this.i})`;
  }

  /** L402: time passes beyond the admin wait (every clock the rule reads moved back); nothing else changes */
  class Age implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - make_interval(mins => $2), round_started_at = round_started_at - make_interval(mins => $2), claimed_at = claimed_at - make_interval(mins => $2) WHERE id = $1`, [t.id, WAIT + 1]);
      await cl.query(`UPDATE clinical.ticket_events SET at = at - make_interval(mins => $2) WHERE ticket_id = $1`, [t.id, WAIT + 1]);
      t.waited = true;
      await checkAll(m);
    }
    toString = () => `age(#${this.i})`;
  }

  class Timeout implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1 AND timeout_at IS NOT NULL`, [t.id]);
      await triage.sweepTimeouts();
      const to = urgent(t.tier) ? expected('timeout', t, t.tier) : null;
      if (to) { t.status = to; t.claimedBy = null; t.contactBy = null; t.waited = false; } // a new alert round: the wait starts again
      await checkAll(m);
    }
    toString = () => `timeout(#${this.i})`;
  }

  class Lapse implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1 AND lease_until IS NOT NULL`, [t.id]);
      await triage.sweepTimeouts();
      const to = urgent(t.tier) ? expected('leaseLapse', t, t.tier) : null;
      if (to) { t.status = to; t.claimedBy = null; t.contactBy = null; t.waited = false; }
      await checkAll(m);
    }
    toString = () => `lapse(#${this.i})`;
  }

  it("L394: an earlier claimer's contact never lets the next claimer close (a fixed sequence, not left to chance)", async () => {
    const m: Model = { tickets: [] };
    await new Raise(0).run(m);
    await new Claim(0, 0).run(m);
    await new Contact(0, 0).run(m);
    await new Lapse(0).run(m);
    await new Claim(0, 1).run(m);
    await new Close(0, 1).run(m); // the oracle says refused; the code must agree
    await new Contact(0, 1).run(m);
    await new Close(0, 1).run(m); // now allowed
    expect(m.tickets[0].status).toBe('closed');
  });

  it('L402 (operator 8 Dec): the admin close waits for the alerts to run out (a fixed sequence, not left to chance)', async () => {
    const m: Model = { tickets: [] };
    await new Raise(1).run(m);
    await new CloseUnreachable(0).run(m); // too soon
    await new Age(0).run(m);
    await new CloseUnreachable(0).run(m); // allowed
    expect(m.tickets[0].status).toBe('closed');
    await new Raise(0).run(m);
    await new Age(1).run(m);
    await new CloseUnreachable(1).run(m); // broadcast: refused however old
    await new Timeout(1).run(m);
    await new CloseUnreachable(1).run(m); // the backup round has just begun
    await new Claim(1, 0).run(m);
    await new Contact(1, 0).run(m);
    await new Lapse(1).run(m);
    await new Age(1).run(m);
    await new CloseUnreachable(1).run(m); // contact was recorded: refused
    expect(m.tickets[1].status).toBe('fallback');
    await new Raise(0).run(m);
    await new Timeout(2).run(m);
    await new Age(2).run(m);
    await new CloseUnreachable(2).run(m); // fell back, waited, never reached: allowed
    expect(m.tickets[2].status).toBe('closed');
  });

  it('every random sequence keeps the code equal to the table, and every safety property holds', async () => {
    const idx = fc.nat({ max: 7 });
    const expert = fc.nat({ max: EXPERTS.length - 1 });
    const commands = fc.commands(
      [
        fc.constantFrom(0 as const, 1 as const, 2 as const).map((k) => new Raise(k)),
        fc.tuple(idx, expert).map(([i, e]) => new Claim(i, e)),
        idx.map((i) => new ClaimRace(i)),
        fc.tuple(idx, expert).map(([i, e]) => new Progress(i, e)),
        fc.tuple(idx, expert).map(([i, e]) => new Contact(i, e)),
        fc.tuple(idx, expert).map(([i, e]) => new Close(i, e)),
        idx.map((i) => new CloseUnreachable(i)),
        idx.map((i) => new Age(i)),
        idx.map((i) => new Timeout(i)),
        idx.map((i) => new Lapse(i))
      ],
      { maxCommands: 14 }
    );
    await fc.assert(
      fc.asyncProperty(commands, (cmds) => fc.asyncModelRun(() => ({ model: { tickets: [] }, real: { tickets: [] } }), cmds)),
      { numRuns: Number(process.env.FC_RUNS ?? 30), seed: SEED, verbose: 1 }
    );
  }, 180_000);
});
