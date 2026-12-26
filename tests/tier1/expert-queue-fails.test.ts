import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import pg from 'pg';

/**
 * The expert page read the waiting list first, and one failure there took the whole page down: an expert could no longer see
 * the man he was already holding, or renew the claim, which then lapsed. Now the list fails alone, and says so.
 * Real database; only the sweep and the list's own read are made to fail. Synthetic ids.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 expert-queue-fails SKIPPED: database not configured. Not closable on a skip.');
const broken = vi.hoisted(() => ({ list: false, sweep: false }));
vi.mock('$lib/server/queue-watch', async (real) => { const m = await real<typeof import('../../src/lib/server/queue-watch')>(); return { ...m, queueMark: (...a: Parameters<typeof m.queueMark>) => (broken.list ? Promise.reject(new Error('down')) : m.queueMark(...a)) }; });
vi.mock('$lib/server/triage', async (real) => { const m = await real<typeof import('../../src/lib/server/triage')>(); return { ...m, sweepTimeouts: () => (broken.sweep ? Promise.reject(new Error('down')) : m.sweepTimeouts()) }; });
const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
const names = () => logged.mock.calls.map((c) => String(c[0])).filter((l) => /expert_queue_failed|sweep_failed/.test(l)).map((l) => (JSON.parse(l) as { msg: string }).msg);
const EXPERT = '00000000-0000-4000-8000-00000000e701';

describe.skipIf(!HAVE_DB)('the waiting list cannot be read (Tier 1)', () => {
  let cl: pg.Pool, held = '', waiting = '';
  let load: (e: unknown) => Promise<{ queueFailed: boolean; mine: { id: string }[]; tickets: { id: string }[]; mark: { open: number; latest: string | null }; queue: { total: number } }>;
  beforeAll(async () => {
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const triage = await import('../../src/lib/server/triage');
    load = (await import('../../src/routes/expert/+page.server')).load as never;
    held = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    waiting = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(held, EXPERT)).toBe(true);
  });
  afterAll(async () => {
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [[held, waiting].filter(Boolean)]);
    await cl.end();
  });
  const open = () => load({ url: new URL('http://x/expert'), setHeaders: () => {}, locals: { session: { id: 's', accountId: EXPERT, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } } });

  it('he still sees the man he holds, and the page knows the list failed; it never counts it as empty', async () => {
    broken.list = true;
    try {
      const d = await open();
      expect(d.mine.map((m) => m.id)).toEqual([held]);
      expect([d.queueFailed, d.tickets, d.mark, d.queue.total]).toEqual([true, [], { open: 0, latest: null }, 0]);
      expect(names(), 'the people running this are told').toContain('expert_queue_failed');
    } finally { broken.list = false; }
  });
  it('only the sweep failed: the list is there', async () => {
    broken.sweep = true;
    try {
      const d = await open();
      expect(d.queueFailed).toBe(false);
      expect(d.queue.total).toBeGreaterThan(0);
      expect(names()).toContain('sweep_failed');
    } finally { broken.sweep = false; }
  });
  it('nothing failed: the list and his own', async () => {
    const d = await open();
    expect([d.queueFailed, d.mine.map((m) => m.id)]).toEqual([false, [held]]);
    expect(d.mark.open).toBeGreaterThan(0);
  });
});
