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
  const held: string[] = []; // the one ticket he holds through the load tests
  const expert = randomUUID();
  const session = { id: randomUUID(), accountId: expert, handle: 'eqf', role: 'expert', expertStatus: 'verified', mfaEnrolled: true };
  const load = async (q = '', who: unknown = session) => {
    const page = await import('../../src/routes/expert/+page.server');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (page.load as any)({ locals: { session: who }, url: new URL('http://x/expert' + q), setHeaders: () => {} });
  };
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(t.ticketId, expert)).toBe(true);
    made.push(t.ticketId);
    held.push(t.ticketId);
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
    expect(data.mine.map((m: { id: string }) => m.id)).toEqual(held);
    expect(data.tickets).toEqual([]);
    expect(data.mark).toEqual({ open: 0, latest: null });
    expect(data.queue).toMatchObject({ total: 0, tier1: 0, page: 1, pages: 1 });
  });

  it('a healthy load reports no failure and lists his ticket as his', async () => {
    const waiting = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    made.push(waiting.ticketId);
    const data = await load();
    const w = data.tickets.find((t: { id: string }) => t.id === waiting.ticketId);
    expect(w, 'an unclaimed urgent request is on page 1').toBeTruthy();
    expect(typeof w.waiting_since).toBe('string');
    expect(typeof w.timeout_at).toBe('string');
    expect(data.queueFailed).toBe(false);
    expect(data.swept).toBe(true);
    expect(data.mine.map((m: { id: string }) => m.id)).toEqual(held);
    expect(data.tickets.some((t: { id: string }) => held.includes(t.id)), 'a claimed ticket is not in the waiting list').toBe(false);
  });

  it('a failure part-way through the read rolls back, keeps his tickets, and logs no error text (a thrown non-Error too)', async () => {
    const { getPool } = await import('../../src/lib/server/db');
    const pool = getPool('clinical');
    const real = pool.connect.bind(pool);
    const sql: string[] = [];
    const spy = vi.spyOn(pool, 'connect').mockImplementation(((cb?: unknown) => {
      if (typeof cb === 'function') return (real as (c: unknown) => void)(cb);
      return real().then((c: pg.PoolClient) => {
        const q = c.query.bind(c);
        // the queue's count fails with a thrown string; every other statement (the sweep's, the rollback) runs
        c.query = ((text: unknown, ...rest: unknown[]) => {
          sql.push(String(text).slice(0, 40));
          if (/count\(\*\)::int AS total/.test(String(text))) return Promise.reject('SECRET-WORDS (synthetic)');
          return (q as (...a: unknown[]) => unknown)(text, ...rest);
        }) as typeof c.query;
        // the client goes back to the pool unpatched, so no later test meets the failure
        const rel = c.release.bind(c);
        c.release = ((e?: unknown) => { c.query = q as typeof c.query; c.release = rel; return rel(e as Error); }) as typeof c.release;
        return c;
      });
    }) as unknown as typeof pool.connect);
    const lines: string[] = [];
    const err = vi.spyOn(console, 'error').mockImplementation((l: string) => { lines.push(String(l)); });
    let data;
    try { data = await load(); } finally { spy.mockRestore(); err.mockRestore(); }
    expect(data.queueFailed).toBe(true);
    expect(data.mine.map((m: { id: string }) => m.id)).toEqual(held);
    expect(sql).toContain('ROLLBACK');
    const failed = lines.map((l) => JSON.parse(l)).find((l) => l.msg === 'expert queue failed');
    expect(failed).toMatchObject({ route: '/expert', reason: 'unknown' });
    expect(lines.join('\n')).not.toContain('SECRET-WORDS');
  });

  it('any page he types lands on a real page; a pending expert is sent to the wall', async () => {
    for (const q of ['?page=abc', '?page=-3']) expect((await load(q)).queue.page, q).toBe(1);
    const last = await load('?page=99999'); // other suites may leave more than a page open: the last real page
    expect(last.queue.page).toBe(last.queue.pages);
    await expect(load('', { ...session, expertStatus: 'pending' })).rejects.toMatchObject({ status: 303, location: '/?screen=pro3' });
  });

  it('the claim and close actions: claim, claim again, close only after a confirm and only after first contact', async () => {
    const page = await import('../../src/routes/expert/+page.server');
    const post = (name: keyof typeof page.actions, o: Record<string, string>) => {
      const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (page.actions[name] as any)({ locals: { session }, request: new Request('http://x/expert', { method: 'POST', body: f }) });
    };
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    made.push(t.ticketId);
    expect(await post('claim', { ticketId: t.ticketId })).toEqual({ claimed: true, already: false, gone: false });
    expect(await post('claim', { ticketId: t.ticketId })).toEqual({ claimed: true, already: true, gone: false });
    const outcome = triage.CLOSE_OUTCOME_CHOICES[0].value;
    expect((await post('close', { ticketId: 'x', outcome })).status).toBe(400);
    // gate 8 #37: before contact even the asking step is refused, with the reason (never a confirm that then fails)
    const ask = await post('close', { ticketId: t.ticketId, outcome });
    expect([ask.status, ask.data]).toEqual([409, { message: 'Record first contact before closing: a ticket is never closed on a man nobody has reached.' }]);
    expect((await post('close', { ticketId: t.ticketId, outcome, confirm: 'yes' })).status, 'never closed on a man nobody reached').toBe(409);
    const before = (await (page.load as any)({ locals: { session }, url: new URL('http://x/expert'), setHeaders: () => {} })).mine.find((m: { id: string }) => m.id === t.ticketId); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(before.contacted, 'the page hides Close until contact').toBe(false);
    expect(await post('progress', { ticketId: t.ticketId, kind: 'contact' })).toEqual({ progress: 'contact' });
    expect((await (page.load as any)({ locals: { session }, url: new URL('http://x/expert'), setHeaders: () => {} })).mine.find((m: { id: string }) => m.id === t.ticketId).contacted).toBe(true); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(await post('close', { ticketId: t.ticketId, outcome })).toEqual({ confirmClose: { ticketId: t.ticketId, outcome } });
    expect(await post('close', { ticketId: t.ticketId, outcome, confirm: 'yes' })).toEqual({ closed: true });
    expect(await post('claim', { ticketId: t.ticketId })).toEqual({ claimed: false, already: false, gone: true });
  });
});
