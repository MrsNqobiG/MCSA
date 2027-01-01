// A second press can't be written beside the request: he is never answered with a fault for that, and the server's log says it without anything of his.
import { expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({ query: vi.fn(), error: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: f.query }) }));
vi.mock('../../src/lib/server/log', () => ({ log: { error: f.error, info: () => {}, warn: () => {} } }));
import { notePress } from '../../src/lib/server/triage';
import { snapshotAndReset } from '../../src/lib/server/metrics';

it('a second press that can not be written: no fault for him, one line in the log, with nothing of his in it, and a count that a person sees (background_failures)', async () => {
  snapshotAndReset();
  f.query.mockRejectedValue(new Error('down')); await expect(notePress('11111111-1111-4111-8111-111111111111', 40)).resolves.toBeUndefined();
  expect(f.error.mock.calls).toEqual([['press_not_noted', {}]]);
  f.query.mockResolvedValue({ rows: [] }); await notePress('11111111-1111-4111-8111-111111111111', 40); expect(f.error).toHaveBeenCalledTimes(1); expect(snapshotAndReset().failOpen.press_not_noted).toBe(1);
});

it('only the line about a second press never gets an answer from the database: the man waits one second for it at most, and the write still ends by itself and is counted', async () => {
  vi.useFakeTimers(); snapshotAndReset(); f.error.mockClear(); let fail = (_e: Error) => {}; f.query.mockReturnValue(new Promise((_ok, no) => { fail = no; })); let done = false; const p = notePress('11111111-1111-4111-8111-111111111111', 40).then(() => { done = true; });
  await vi.advanceTimersByTimeAsync(990); expect(done).toBe(false); await vi.advanceTimersByTimeAsync(20); expect(done).toBe(true); await p; expect(f.error).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  fail(new Error('Query read timeout')); await vi.advanceTimersByTimeAsync(0); expect(f.error.mock.calls).toEqual([['press_not_noted', {}]]); expect(snapshotAndReset().failOpen.press_not_noted).toBe(1); vi.useRealTimers();
});
