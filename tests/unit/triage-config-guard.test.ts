import { describe, it, expect, vi, afterEach } from 'vitest';
import real from '../../config/triage.v0.json';

/**
 * L402 gate 8 (#3): the admin close's minimum wait is never 0, never part of a minute, never missing. A bad value refuses
 * to start (the wait counts from the backup alert, so 0 would let an admin close an urgent request at once). The value
 * itself is ⟦CLINICIAN-UNSIGNED⟧ config; this proves only the guard.
 */
const withWait = async (v: unknown) => {
  vi.resetModules();
  vi.doMock('../../config/triage.v0.json', () => ({ default: { ...real, adminCloseMinWaitMinutes: v } }));
  return import('../../src/lib/server/triage');
};
afterEach(() => { vi.doUnmock('../../config/triage.v0.json'); vi.resetModules(); });

describe('adminCloseMinWaitMinutes', () => {
  it('0, a part minute, a negative, text or a missing value refuses to start, in plain words', async () => {
    for (const v of [0, 0.5, 1.5, -5, '60', undefined]) {
      await expect(withWait(v), String(v)).rejects.toThrow('REFUSING TO START: config/triage.v0.json adminCloseMinWaitMinutes must be a whole number of minutes, at least 1');
    }
  });
  it('1 minute, and the shipped value, start', async () => {
    await expect(withWait(1)).resolves.toBeTruthy();
    await expect(withWait(real.adminCloseMinWaitMinutes)).resolves.toBeTruthy();
  });
});
