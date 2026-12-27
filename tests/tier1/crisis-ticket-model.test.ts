import { describe, it, expect, beforeAll } from 'vitest';
import * as fc from 'fast-check';
import pg from 'pg';
import lifecycle from '../../config/crisis-ticket-lifecycle.v0.json';
import deskCfg from '../../config/crisis-desk.v0.json';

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
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 crisis-ticket model SKIPPED: database not configured.');

type Status = (typeof lifecycle.states)[number];
type Ticket = { id: string; tier: number | null; status: Status; claimedBy: string | null };
type Model = { tickets: Ticket[] };
const EXPERTS = ['00000000-0000-4000-8000-00000000f701', '00000000-0000-4000-8000-00000000f702', '00000000-0000-4000-8000-00000000f703'];
const SEED = Number(process.env.FC_SEED ?? 20261001);

/** The ONE transition table: the model's expected next state comes from config, never from the code under test. */
function expected(action: string, t: Ticket | null, tier: number | null): Status | null {
  const rows = lifecycle.transitions.filter((r) => r.action === action);
  const row = rows.find((r) => (t ? r.from.includes(t.status) : r.from.length === 0) && (!['raise', 'reopen'].includes(action) || r.when.startsWith('tier = 1') === (tier === 1)));
  return row ? (row.to as Status) : null;
}

describe.skipIf(!HAVE_DB)('crisis ticket — random command sequences against the real code (L80, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let desk: typeof import('../../src/lib/server/desk');
  let cl: pg.Pool, op: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    desk = await import('../../src/lib/server/desk');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    // handing over needs real, on-call accounts
    for (const [i, e] of EXPERTS.entries()) {
      await op.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role, expert_status) VALUES ($1, $2, 'x', 'expert', 'verified') ON CONFLICT (id) DO NOTHING`, [e, `model_pro_${i}`]);
      await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true) ON CONFLICT (account_id) DO UPDATE SET active = true`, [e]);
    }
    deskCfg.closeOn = true;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => {
      deskCfg.closeOn = false;
      await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [EXPERTS]);
      await Promise.all([cl.end(), op.end()]);
    };
  });

  const farDeadlines = (id: string) =>
    cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = CASE WHEN timeout_at IS NULL THEN NULL ELSE now() + interval '1 day' END,
                                                 lease_until = CASE WHEN lease_until IS NULL THEN NULL ELSE now() + interval '1 day' END WHERE id = $1`, [id]);

  async function checkAll(m: Model) {
    if (!m.tickets.length) return;
    const { rows } = await cl.query(`SELECT id, status, claimed_by, severity_tier FROM clinical.crisis_tickets WHERE id = ANY($1::uuid[])`, [m.tickets.map((t) => t.id)]);
    const byId = new Map(rows.map((r: { id: string }) => [r.id, r]));
    for (const t of m.tickets) {
      const r = byId.get(t.id) as { status: string; claimed_by: string | null; severity_tier: number | null };
      expect(r, `ticket ${t.id} must still exist`).toBeTruthy();
      expect(r.status, `status of a tier-${t.tier} ticket`).toBe(t.status);
      expect(r.claimed_by).toBe(t.claimedBy);
      expect(r.severity_tier, 'tierFixed').toBe(t.tier);
      if (t.tier === 1) expect(['broadcast', 'claimed', 'fallback', 'closed'], 'tier1NeverParked').toContain(r.status);
      expect(r.status === 'claimed', 'claimedIffClaimer').toBe(r.claimed_by !== null);
    }
  }

  class Raise implements fc.AsyncCommand<Model, Model> {
    constructor(readonly tier1: boolean) {}
    check = () => true;
    async run(m: Model) {
      const res = this.tier1
        ? await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })
        : await triage.raiseTicket({ raisedBy: null, source: 'checkin', hint: 'heavy' });
      await farDeadlines(res.ticketId);
      const to = expected('raise', null, res.tier)!;
      m.tickets.push({ id: res.ticketId, tier: res.tier, status: to, claimedBy: null });
      expect(res.broadcast, 'a Tier-1 ticket is broadcast at once').toBe(res.tier === 1);
      await checkAll(m);
    }
    toString = () => `raise(${this.tier1 ? 'tier1' : 'tier2'})`;
  }

  class Claim implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const to = expected('claim', t, t.tier);
      const won = await triage.claimTicket(t.id, EXPERTS[this.e]);
      expect(won, `claim from ${t.status}`).toBe(to !== null);
      if (won) { t.status = to!; t.claimedBy = EXPERTS[this.e]; await farDeadlines(t.id); }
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
      if (to !== null) { t.status = to; t.claimedBy = wins[0] ? EXPERTS[0] : EXPERTS[1]; await farDeadlines(t.id); }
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

  class Timeout implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1 AND timeout_at IS NOT NULL`, [t.id]);
      await triage.sweepTimeouts();
      const to = t.tier === 1 ? expected('timeout', t, t.tier) : null;
      if (to) { t.status = to; t.claimedBy = null; }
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
      const to = t.tier === 1 ? expected('leaseLapse', t, t.tier) : null;
      if (to) { t.status = to; t.claimedBy = null; }
      await checkAll(m);
    }
    toString = () => `lapse(#${this.i})`;
  }

  class HandOver implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly from: number, readonly to: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const mine = t.status === 'claimed' && t.claimedBy === EXPERTS[this.from];
      const can = mine && this.from !== this.to && expected('handOver', t, t.tier) !== null;
      const offered = await desk.offerHandover({ id: t.id, expertId: EXPERTS[this.from], to: EXPERTS[this.to], note: 'synthetic' }, async () => {});
      expect(offered.ok, 'only its holder hands it over').toBe(can);
      await checkAll(m); // offered is not handed over: he still has it
      if (can) {
        const noteId = (await cl.query(`SELECT id FROM clinical.ticket_notes WHERE ticket_id = $1 AND answer IS NULL AND kind = 'handover'`, [t.id])).rows[0].id;
        expect((await desk.answerHandover({ noteId, expertId: EXPERTS[this.to], accept: true })).ok).toBe(true);
        t.claimedBy = EXPERTS[this.to];
        await farDeadlines(t.id);
      }
      await checkAll(m);
    }
    toString = () => `handOver(#${this.i}, expert${this.from} to expert${this.to})`;
  }

  class Close implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number, readonly e: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const mine = t.status === 'claimed' && t.claimedBy === EXPERTS[this.e];
      const met = ((await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'progress'`, [t.id])).rowCount ?? 0) > 0;
      const res = await desk.closeTicket({ id: t.id, expertId: EXPERTS[this.e], outcome: 'safe_now', note: 'synthetic' });
      expect(res.ok, 'only its holder closes it, after contact').toBe(mine && met);
      if (res.ok) { t.status = expected('close', t, t.tier)!; t.claimedBy = null; }
      await checkAll(m);
    }
    toString = () => `close(#${this.i}, expert${this.e})`;
  }

  class Reopen implements fc.AsyncCommand<Model, Model> {
    constructor(readonly i: number) {}
    check = (m: Readonly<Model>) => m.tickets.length > 0;
    async run(m: Model) {
      const t = m.tickets[this.i % m.tickets.length];
      const to = expected('reopen', t, t.tier);
      expect(await triage.reopenTicket(t.id), `reopen from ${t.status}`).toBe(to !== null);
      if (to) { t.status = to; await farDeadlines(t.id); }
      await checkAll(m);
    }
    toString = () => `reopen(#${this.i})`;
  }

  it('every random sequence keeps the code equal to the table, and every safety property holds', async () => {
    const idx = fc.nat({ max: 7 });
    const expert = fc.nat({ max: EXPERTS.length - 1 });
    const commands = fc.commands(
      [
        fc.boolean().map((b) => new Raise(b)),
        fc.tuple(idx, expert).map(([i, e]) => new Claim(i, e)),
        idx.map((i) => new ClaimRace(i)),
        fc.tuple(idx, expert).map(([i, e]) => new Progress(i, e)),
        idx.map((i) => new Timeout(i)),
        idx.map((i) => new Lapse(i)),
        fc.tuple(idx, expert, expert).map(([i, a, b]) => new HandOver(i, a, b)),
        fc.tuple(idx, expert).map(([i, e]) => new Close(i, e)),
        idx.map((i) => new Reopen(i))
      ],
      { maxCommands: 20 }
    );
    await fc.assert(
      fc.asyncProperty(commands, (cmds) => fc.asyncModelRun(() => ({ model: { tickets: [] }, real: { tickets: [] } }), cmds)),
      { numRuns: Number(process.env.FC_RUNS ?? 30), seed: SEED, verbose: 1 }
    );
  }, 180_000);
});
