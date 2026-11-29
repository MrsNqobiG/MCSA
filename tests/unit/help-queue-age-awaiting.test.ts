import { describe, it, expect } from 'vitest';
import { helpAgesOf } from '../../src/lib/offline-queue.js';

/**
 * O6 meets L324 (29 Nov). A kept help request refused for consent is held on the phone marked awaitingAnswer: it waits
 * for HIS Yes/No and is never resent on its own. It is not "stuck on the network", so it must never count toward the
 * help_queue_stuck beacon that pages staff. Other kept help requests are counted from his first tap.
 */
const now = 1_800_000_000_000;
const help = (o: Record<string, unknown>) => ({ path: '/api/crisis/tickets', body: { tappedAt: now - 600_000 }, ...o });

describe('which kept help requests count as stuck (O6 + L324)', () => {
  it('counts a kept help request by the time since his first tap', () => {
    expect(helpAgesOf([{ id: 1, msg: help({}) }], now)).toEqual([{ id: 1, ageSeconds: 600 }]);
  });
  it('never counts one waiting for his answer to the question', () => {
    expect(helpAgesOf([{ id: 1, msg: help({ awaitingAnswer: true }) }, { id: 2, msg: help({}) }], now)).toEqual([{ id: 2, ageSeconds: 600 }]);
  });
  it('never counts a check-in or a consent move, or an item with no time', () => {
    expect(helpAgesOf([{ id: 1, msg: { path: '/api/checkin', queuedAt: now - 1000 } }, { id: 2, msg: { path: '/api/crisis/tickets', body: {} } }], now)).toEqual([]);
  });
  it('falls back to the time it was kept when the tap time is missing', () => {
    expect(helpAgesOf([{ id: 3, msg: { path: '/api/crisis/tickets', body: {}, queuedAt: now - 30_000 } }], now)).toEqual([{ id: 3, ageSeconds: 30 }]);
  });
});
