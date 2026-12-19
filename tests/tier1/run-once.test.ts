import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L96 — Step-up item 5, run-once background jobs (operator 29 Oct; Master Plan §2.2 #5; pre-mortem A13: "a background
 * job ran twice (double alerts or purges)"). Written BEFORE the change. Every server process runs the same sweeps on a
 * timer; with two processes (or a slow sweep overlapping the next tick) the same job runs twice at once. Each sweep
 * must run inside ONE transaction holding pg_try_advisory_xact_lock, so a second copy skips instead of doubling.
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 run-once SKIPPED: database not configured. Not closable on a skip.');
const DAY = 24 * 60 * 60 * 1000;

describe.skipIf(!HAVE_DB)('run-once background jobs (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let rights: typeof import('../../src/lib/server/rights');
  let triage: typeof import('../../src/lib/server/triage');
  let runOnce: typeof import('../../src/lib/server/run-once');
  let cl: pg.Pool, au: pg.Pool;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    rights = await import('../../src/lib/server/rights');
    triage = await import('../../src/lib/server/triage');
    runOnce = await import('../../src/lib/server/run-once');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });
  const audits = async (event: string, key: string, value: string) =>
    (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $1 AND meta->>$2 = $3`, [event, key, value])).rows[0].n as number;

  it('while one copy of a job holds its lock, a second copy skips at once; a different job is not blocked', async () => {
    const job = 'test-hold-' + randomBytes(3).toString('hex');
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    // corrector B: was a fixed 150 ms sleep, guessing when the first copy holds the lock. Now the body says so itself.
    let entered!: () => void;
    const inside = new Promise<void>((r) => { entered = r; });
    const first = runOnce.runOnce('clinical', job, async () => { entered(); await held; return 'first'; });
    await inside; // the first copy is inside its transaction, holding the lock
    let copyRan = false;
    const t0 = Date.now();
    const copy = await runOnce.runOnce('clinical', job, async () => { copyRan = true; return 'copy'; });
    expect(copy.ran).toBe(false);
    expect(copyRan).toBe(false);
    expect(Date.now() - t0).toBeLessThan(2_000); // it skipped; it did not wait for the lock
    const other = await runOnce.runOnce('clinical', job + '-other', async () => 'other');
    expect(other).toEqual({ ran: true, result: 'other' });
    release();
    expect(await first).toEqual({ ran: true, result: 'first' });
    const after = await runOnce.runOnce('clinical', job, async () => 'again'); // released at commit
    expect(after.ran).toBe(true);
  });

  it('two deletion sweeps at once: the account is deleted ONCE, with ONE audit entry', async () => {
    const res = await id.signUp({ handle: 'RO_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    await rights.requestDeletion(res.accountId);
    const later = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
    const [a, b] = await Promise.all([rights.purgeDueDeletions(later), rights.purgeDueDeletions(later)]);
    expect([...a.purged, ...b.purged].filter((x) => x === res.accountId)).toHaveLength(1);
    expect(await audits('subject.deleted', 'accountRef', res.accountId)).toBe(1);
  });

  it('two timeout sweeps at once: each ticket falls back ONCE (one timeout event, one fallback event, one audit entry)', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [ticketId]);
    await Promise.all([triage.sweepTimeouts(), triage.sweepTimeouts(), triage.sweepTimeouts()]);
    const kinds = (await cl.query('SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1', [ticketId])).rows.map((r) => r.kind);
    expect(kinds.filter((k) => k === 'timeout')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'fallback')).toHaveLength(1);
    expect(await audits('ticket.timeout_fallback', 'ticketId', ticketId)).toBe(1);
  });

  it('a sweep that skips because another holds the lock still lets the help path work (it never touches it)', async () => {
    // the help path needs no job and no lock: raising a ticket while a sweep holds its lock is not delayed by it
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    let entered!: () => void;
    const inside = new Promise<void>((r) => { entered = r; });
    const sweeping = runOnce.runOnce('clinical', 'tier1-sweep', async () => { entered(); await held; return 0; });
    await inside; // corrector B: was a fixed 100 ms sleep; the sweep now holds its lock for certain
    const t0 = Date.now();
    const r = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(r.ticketId).toBeTruthy();
    expect(Date.now() - t0).toBeLessThan(2_000);
    release();
    await sweeping;
  });
});
