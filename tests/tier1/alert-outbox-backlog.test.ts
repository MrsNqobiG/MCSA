import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F-01 (review/findings-crisis.md, crisis tester 19 Dec) — the Tier-1 alert outbox under a backlog of open tickets.
 * Before the fix, one tick issued up to four INSERTs per open Tier-1 ticket, one by one: ~2 s with ~1,500 open. The
 * debounced background tick that raiseTicket starts then held the run-once lock, and an explicit tick in the SAME
 * process found it taken and returned with nothing planned (ran: false looked like "no alert").
 * Guarantees tested here, against a real database with a synthetic backlog:
 *   - a tick asked for right after a raise plans that ticket's alerts, every time, even while the background tick runs;
 *   - one tick's cost does not grow with one round trip per open ticket (a bound with margin; a measure, not an SLA).
 * Not tested: other servers (cross-process ticks still skip by design, L96; the next tick plans the alert).
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 alert-outbox-backlog SKIPPED: database not configured. Not closable on a skip.');

const BACKLOG = 1500;
const MARK = 'test:f01-backlog';

describe.skipIf(!HAVE_DB)('Tier-1 alert outbox under a backlog (F-01, Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let outbox: typeof import('../../src/lib/server/alert-outbox');
  let owner: pg.Client, cl: pg.Pool;
  const primaries: string[] = [];

  beforeAll(async () => {
    process.env.ALERT_SENDER = 'fake';
    triage = await import('../../src/lib/server/triage');
    outbox = await import('../../src/lib/server/alert-outbox');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const seeded = (await owner.query(`SELECT account_id, active FROM operational.on_call`)).rows as { account_id: string; active: boolean }[];
    await owner.query(`UPDATE operational.on_call SET active = false`);
    const make = async (backup: boolean) => {
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, 'expert', 'verified', 'x') RETURNING id`, ['obl_' + randomBytes(5).toString('hex')])).rows[0].id as string;
      await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, true)`, [id, backup]);
      return id;
    };
    primaries.push(await make(false), await make(false));
    const backup = await make(true);
    // the synthetic backlog: open Tier-1 tickets inside the look-back window, most fallen back (as the tester measured)
    await owner.query(
      `INSERT INTO clinical.crisis_tickets (source, severity_tier, status, derived_from, created_at)
       SELECT 'manual', 1, CASE WHEN g % 30 = 0 THEN 'broadcast' ELSE 'fallback' END, $2, now() - interval '1 minute'
         FROM generate_series(1, $1) g`, [BACKLOG, MARK]);
    await outbox.outboxTick(new Date()); // plan the backlog once, so the timed tick below is the steady state
    return async () => {
      await owner.query(`DELETE FROM clinical.crisis_tickets WHERE derived_from = $1`, [MARK]);
      for (const r of [...primaries, backup]) await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [r]);
      for (const s of seeded) await owner.query(`UPDATE operational.on_call SET active = $2 WHERE account_id = $1`, [s.account_id, s.active]);
      await owner.end(); await cl.end();
    };
  }, 120_000);

  it('a tick asked for while another tick in this process holds the lock still plans the new ticket (never a silent skip)', async () => {
    // ALERT_FAKE_DELAY_MS models a real sender waiting on the network, so the first tick truly holds the run-once lock
    process.env.ALERT_FAKE_DELAY_MS = '300';
    try {
      for (let i = 0; i < 3; i++) {
        const { ticketId, broadcast } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
        expect(broadcast).toBe(true);
        const running = outbox.outboxTick(new Date()); // the background tick a raise starts (requestTick is debounced)
        await new Promise((r) => setTimeout(r, 50));
        await outbox.outboxTick(new Date()); // the caller's own tick, while the first still holds the lock
        const push = (await cl.query(`SELECT recipient FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows.map((r) => r.recipient as string);
        await running;
        expect(push.sort(), `raise ${i + 1}: the caller's tick returned before this ticket was planned`).toEqual([...primaries].sort());
      }
    } finally {
      delete process.env.ALERT_FAKE_DELAY_MS;
    }
  }, 60_000);

  it(`one tick with ${BACKLOG} open Tier-1 tickets stays under 400 ms (no round trip per ticket)`, async () => {
    const t0 = performance.now();
    await outbox.outboxTick(new Date());
    const ms = performance.now() - t0;
    console.log(`F-01 measure: one outbox tick with ${BACKLOG} open Tier-1 tickets took ${Math.round(ms)} ms`);
    expect(ms, 'measured 915 ms before the fix on the same machine').toBeLessThan(400);
  }, 30_000);
});
