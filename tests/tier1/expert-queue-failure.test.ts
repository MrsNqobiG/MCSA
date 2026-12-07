import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L402 gate 7, finding 55: the /expert load read the waiting list and HIS claimed tickets in one go, so a failed
 * queue read failed the whole page and hid the men he was already holding. Now the list is read on its own: when it
 * fails he still sees his claimed tickets, the page says plainly the list did not load (never "No open tickets"), and
 * a healthy load says nothing of the kind. Real database; synthetic ids. Written before the fix (it failed: the load threw).
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 expert-queue-failure SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('/expert: a queue failure never hides his claimed tickets (Tier 1, L402 #55)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let cl: pg.Pool;
  const made: string[] = [];
  const expert = randomUUID();
  const session = { id: randomUUID(), accountId: expert, handle: 'eqf', role: 'expert', expertStatus: 'verified', mfaEnrolled: true };
  const load = async () => {
    const page = await import('../../src/routes/expert/+page.server');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (page.load as any)({ locals: { session }, url: new URL('http://x/expert'), setHeaders: () => {} });
  };
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, expert)).toBe(true);
    made.push(t.ticketId);
  });
  afterAll(async () => {
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[]) AND status <> 'closed'`, [made]);
    await cl.end();
  });

  it('when the waiting list cannot be read, his claimed ticket is still there and the page says the list failed', async () => {
    const { getPool } = await import('../../src/lib/server/db');
    const pool = getPool('clinical');
    const real = pool.connect.bind(pool);
    // only the promise form fails (the queue snapshot and the sweep); pool.query uses the callback form inside pg
    const spy = vi.spyOn(pool, 'connect').mockImplementation(((cb?: unknown) => {
      if (typeof cb === 'function') return (real as (c: unknown) => void)(cb);
      return Promise.reject(new Error('pool exhausted (synthetic)'));
    }) as unknown as typeof pool.connect);
    let data;
    try { data = await load(); } finally { spy.mockRestore(); }
    expect(data.queueFailed).toBe(true);
    expect(data.mine.map((m: { id: string }) => m.id)).toEqual(made);
    expect(data.tickets).toEqual([]);
    expect(data.mark).toEqual({ open: 0, latest: null });
    expect(data.queue).toMatchObject({ total: 0, tier1: 0, page: 1, pages: 1 });
  });

  it('a healthy load reports no failure and lists his ticket as his', async () => {
    const data = await load();
    expect(data.queueFailed).toBe(false);
    expect(data.swept).toBe(true);
    expect(data.mine.map((m: { id: string }) => m.id)).toEqual(made);
    expect(data.tickets.some((t: { id: string }) => made.includes(t.id)), 'a claimed ticket is not in the waiting list').toBe(false);
  });
});
