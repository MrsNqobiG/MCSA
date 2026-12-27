import { describe, it, expect } from 'vitest';
import { helpAgesOf } from '../../src/lib/offline-queue.js';
import { untilNextBucket } from '../../src/lib/help-queue-age.js';

/** O6: which things kept on the phone count as a help request that is stuck, and for how long. */
const TICKET = '/api/crisis/tickets';
describe('helpAgesOf (pure)', () => {
  const now = 1_000_000;
  it('skips an item with no message, another path, or no usable time; a missing body falls back to when it was kept', () => {
    expect(helpAgesOf([
      { id: 1, msg: undefined as never },
      { id: 2, msg: { path: '/api/checkin', queuedAt: now - 1000 } },
      { id: 3, msg: { path: TICKET, queuedAt: now - 4000 } },
      { id: 4, msg: { path: TICKET, body: { tappedAt: -5 } } },
      { id: 5, msg: { path: TICKET, body: {}, queuedAt: 0 } },
      { id: 6, msg: { path: TICKET, body: { tappedAt: 'x' as never } } },
      { id: 7, msg: { path: TICKET, body: { tappedAt: now - 2000 } } }
    ] as Parameters<typeof helpAgesOf>[0], now)).toEqual([{ id: 3, ageSeconds: 4 }, { id: 7, ageSeconds: 2 }]);
  });
});

describe('when the next age step comes', () => {
  it.each([[0, 300], [299, 1], [300, 1500], [1800, 5400], [86_399, 1], [86_400, Infinity], [Number.NaN, Infinity]])('%s s: in %s s', (age, left) => {
    expect(untilNextBucket(age)).toBe(left);
  });
});
