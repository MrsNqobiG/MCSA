import { describe, it, expect } from 'vitest';
import { queuedByMismatch } from '../../src/lib/server/queued-by';

/** L94 — the server's half of "a queued write is never sent under another man's name" (pre-mortem B3). */
describe('queuedByMismatch', () => {
  it('a live write (no queuedBy) is never refused', () => {
    expect(queuedByMismatch(undefined, 'Thabo')).toBe(false);
    expect(queuedByMismatch(null, 'Thabo')).toBe(false);
  });
  it('his own queued write passes, whatever the case', () => {
    expect(queuedByMismatch('thabo', 'Thabo')).toBe(false);
    expect(queuedByMismatch(' THABO ', 'thabo')).toBe(false);
  });
  it('someone else\'s queued write, or one with no session to compare, is refused', () => {
    expect(queuedByMismatch('thabo', 'Sipho')).toBe(true);
    expect(queuedByMismatch('thabo', undefined)).toBe(true);
    expect(queuedByMismatch(42, 'thabo')).toBe(true);
  });
});
