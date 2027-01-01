import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (fourteenth review): the audit store hangs. What a man or a professional asked for is stored, and the answer comes in a set time. */
const f = vi.hoisted(() => ({ q: vi.fn(), audit: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: f.q }) }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
const { takeNameOff, recordProgress } = await import('../../src/lib/server/triage');
const T = crypto.randomUUID();
beforeEach(() => { vi.useFakeTimers(); f.q.mockReset().mockResolvedValue({ rows: [{ id: T }], rowCount: 1 }); f.audit.mockReset().mockImplementation(() => new Promise(() => {})); return () => { vi.useRealTimers(); }; });
const answered = async (work: Promise<unknown>, ms: number) => { let came: unknown = 'not yet'; void work.then((x) => { came = x; }); await vi.advanceTimersByTimeAsync(ms - 1); const early = came; await vi.advanceTimersByTimeAsync(1); return [early, came]; };
describe('the audit store hangs', () => {
  it('"I\'m not him": the name is off and he is told within a second and a half', async () => { expect(await answered(takeNameOff('ref', 'me'), 1500)).toEqual(['not yet', true]); expect(f.audit.mock.calls).toEqual([['anonymous', 'ticket.name_removed', { ticketId: T }]]); });
  it('a professional\'s "still with him", which comes before his reply is stored: a third of a second at most', async () => { expect(await answered(recordProgress(T, 'pro', 'still_with_him'), 300)).toEqual(['not yet', { ok: true }]); expect(f.audit.mock.calls).toEqual([['pro', 'ticket.progress', { ticketId: T }]]); });
});
it('his claim is gone, and the log is never asked: a request that went back to the queue is told from one that was never his', async () => {
  for (const [rowCount, reason] of [[1, 'returned'], [0, 'not_yours'], [null, 'not_yours']] as const) { f.q.mockReset().mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [], rowCount }); expect(await recordProgress(T, 'pro', 'still_with_him')).toEqual({ ok: false, reason }); }
  expect(await recordProgress(T, 'pro', 'nothing like it' as never)).toEqual({ ok: false, reason: 'bad_kind' }); expect(f.audit).not.toHaveBeenCalled();
});
