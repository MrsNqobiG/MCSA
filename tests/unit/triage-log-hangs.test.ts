import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (fourteenth review): the audit store hangs. What a man or a professional asked for is stored, and the answer comes in a set time. */
const f = vi.hoisted(() => ({ q: vi.fn(), audit: vi.fn(), swept: vi.fn(), warn: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: f.q }) }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/run-once', () => ({ runOnce: async (...a: unknown[]) => { const result = f.swept(...a); return { ran: result !== null, result }; } }));
vi.mock('../../src/lib/server/log', () => ({ log: { warn: f.warn, info: vi.fn(), error: vi.fn() } }));
const { takeNameOff, recordProgress, claimTicket, handBackHeld, sweepTimeouts } = await import('../../src/lib/server/triage');
const T = crypto.randomUUID();
beforeEach(() => { vi.useFakeTimers(); f.q.mockReset().mockResolvedValue({ rows: [{ id: T }], rowCount: 1 }); f.audit.mockReset().mockImplementation(() => new Promise(() => {})); return () => { vi.useRealTimers(); }; });
const answered = async (work: Promise<unknown>, ms: number) => { let came: unknown = 'not yet'; void work.then((x) => { came = x; }); await vi.advanceTimersByTimeAsync(ms - 1); const early = came; await vi.advanceTimersByTimeAsync(1); return [early, came]; };
describe('the audit store hangs', () => {
  it('"I\'m not him": the name is off and he is told within a second and a half', async () => { expect(await answered(takeNameOff('ref', 'me'), 1500)).toEqual(['not yet', true]); expect(f.audit.mock.calls).toEqual([['anonymous', 'ticket.name_removed', { ticketId: T }]]); });
  it('a professional\'s "still with him", which comes before his reply is stored: a third of a second at most', async () => { expect(await answered(recordProgress(T, 'pro', 'still_with_him'), 300)).toEqual(['not yet', { ok: true }]); expect(f.audit.mock.calls).toEqual([['pro', 'ticket.progress', { ticketId: T }]]); });
  it('a claim: he is told within a third of a second, for its time runs already', async () => { expect(await answered(claimTicket(T, 'pro'), 300)).toEqual(['not yet', true]); expect(f.audit.mock.calls).toEqual([['pro', 'ticket.claimed', { ticketId: T }]]); });
  it('a claim handed back', async () => { expect(await answered(handBackHeld(T, 'pro'), 1500)).toEqual(['not yet', true]); expect(f.audit.mock.calls).toEqual([['system', 'ticket.lease_lapsed', { ticketId: T, reason: 'held' }]]); });
  const TEN = Array.from({ length: 10 }, (_, i) => ({ id: 't' + i })), FIVE = Array.from({ length: 5 }, (_, i) => ({ id: 'r' + i }));
  it('the sweep that a professional\'s queue waits for: one wait, however many men are in it, and the warnings come first', async () => {
    f.swept.mockReturnValue({ rows: TEN, returned: FIVE }); f.warn.mockReset(); const w = sweepTimeouts(); await vi.advanceTimersByTimeAsync(0); expect(f.warn.mock.calls).toEqual([['tier1_timeouts_swept', { count: 10 }], ['tier1_claims_returned', { count: 5 }]]);
    expect(await answered(w, 1500)).toEqual(['not yet', 15]); expect(f.audit.mock.calls).toEqual([['system', 'ticket.timeout_fallback', { ticketId: 't0' }]]);
  });
  it('a slow log: every line of that sweep is written once, in order, also after the page has gone on', async () => {
    f.swept.mockReturnValue({ rows: TEN, returned: FIVE }); f.audit.mockImplementation(() => new Promise<void>((r) => { setTimeout(r, 1000); })); expect(await answered(sweepTimeouts(), 1500)).toEqual(['not yet', 15]); expect(f.audit.mock.calls.length).toBeLessThan(4); await vi.advanceTimersByTimeAsync(30_000);
    expect(f.audit.mock.calls.every((c) => c[0] === 'system')).toBe(true); expect(f.audit.mock.calls.map((c) => [c[1], c[2].ticketId])).toEqual([...TEN.map((t) => ['ticket.timeout_fallback', t.id]), ...FIVE.flatMap((r) => [['ticket.lease_lapsed', r.id], ['ticket.returned', r.id]])]);
  });
});
describe('and when it answers', () => {
  beforeEach(() => { f.audit.mockResolvedValue(undefined); f.warn.mockReset(); });
  it('a claim handed back is two lines, with the reason; only one of the first tier is warned of; nothing handed back is nothing said', async () => {
    for (const [tier, warned] of [[1, [['tier1_claims_returned', { count: 1 }]]], [2, []]] as const) {
      f.q.mockResolvedValue({ rows: [{ id: T, severity_tier: tier }], rowCount: 1 }); f.audit.mockClear(); f.warn.mockReset(); expect(await handBackHeld(T, 'pro')).toBe(true);
      expect(f.audit.mock.calls).toEqual([['system', 'ticket.lease_lapsed', { ticketId: T, reason: 'held' }], ['system', 'ticket.returned', { ticketId: T, reason: 'held' }]]); expect(f.warn.mock.calls).toEqual(warned);
    }
    f.q.mockResolvedValue({ rows: [], rowCount: 0 }); f.audit.mockClear(); f.warn.mockReset(); expect(await handBackHeld(T, 'pro')).toBe(false); expect([f.audit.mock.calls, f.warn.mock.calls]).toEqual([[], []]);
  });
  it('a claim that another professional won is not his, and is written down by nobody', async () => { for (const rowCount of [0, null]) { f.q.mockResolvedValue({ rows: [], rowCount }); f.audit.mockClear(); expect(await claimTicket(T, 'pro')).toBe(false); expect(f.audit).not.toHaveBeenCalled(); } });
  it('a claim that is his is the first thing the ticket itself remembers, with his number', async () => { f.q.mockResolvedValue({ rows: [], rowCount: 1 }); f.q.mockClear(); expect(await claimTicket(T, 'pro')).toBe(true); expect(f.q.mock.calls[1]).toEqual([expect.stringMatching(/INSERT INTO clinical\.ticket_events .*'claimed'/), [T, JSON.stringify({ expertId: 'pro' })]]); });
  it('one sweep at a time for every server: the same store and the same name', async () => { f.swept.mockReset().mockReturnValue(null); await sweepTimeouts(); expect(f.swept.mock.calls).toEqual([['clinical', 'tier1-sweep', expect.any(Function)]]); });
  it('a sweep that finds nothing, or that another server is doing, warns of nothing and writes nothing', async () => {
    for (const found of [{ rows: [], returned: [] }, null]) { f.swept.mockReturnValue(found); f.audit.mockClear(); expect(await sweepTimeouts()).toBe(0); expect([f.warn.mock.calls, f.audit.mock.calls]).toEqual([[], []]); }
  });
});
it('his claim is gone, and the log is never asked: a request that went back to the queue is told from one that was never his', async () => {
  for (const [rowCount, reason] of [[1, 'returned'], [0, 'not_yours'], [null, 'not_yours']] as const) { f.q.mockReset().mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [], rowCount }); expect(await recordProgress(T, 'pro', 'still_with_him')).toEqual({ ok: false, reason }); }
  expect(await recordProgress(T, 'pro', 'nothing like it' as never)).toEqual({ ok: false, reason: 'bad_kind' }); expect(f.audit).not.toHaveBeenCalled();
});
