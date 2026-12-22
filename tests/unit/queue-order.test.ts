import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS module
import { orderForFlush, PRIORITY, QUEUEABLE } from '../../src/lib/offline-queue.js';

/**
 * L92 — Step-up item 2, queue order (operator 29 Oct, canonical Finding C8; canonical 7 Nov "the queue order
 * (crisis → consent → check-in) … unchanged"; pre-mortem A10). Written BEFORE the change. When signal returns,
 * what waited on the phone goes in this order: a help request first, then consent changes, then check-ins; within
 * one kind, oldest first. Why consent before check-ins: a check-in is refused without the consent he gave while
 * offline, so sending it first would lose it.
 */
type Item = { id: number; path: string };
const paths = (xs: Item[]) => orderForFlush(xs).map((x: Item) => `${x.path}#${x.id}`);

describe('offline queue: flush order', () => {
  it('crisis first, then consent, then check-in, whatever order they were queued in', () => {
    const queued: Item[] = [
      { id: 1, path: '/api/checkin' },
      { id: 2, path: '/api/consent' },
      { id: 3, path: '/api/crisis/tickets' },
      { id: 4, path: '/api/checkin' },
      { id: 5, path: '/api/consent' },
    ];
    expect(paths(queued)).toEqual(['/api/crisis/tickets#3', '/api/consent#2', '/api/consent#5', '/api/checkin#1', '/api/checkin#4']);
  });

  it('within one kind the oldest goes first', () => {
    expect(paths([{ id: 9, path: '/api/checkin' }, { id: 2, path: '/api/checkin' }, { id: 5, path: '/api/checkin' }]))
      .toEqual(['/api/checkin#2', '/api/checkin#5', '/api/checkin#9']);
  });

  it('every queueable path has a rank, and the help request outranks everything', () => {
    for (const p of QUEUEABLE) expect(typeof PRIORITY[p], p).toBe('number');
    expect(PRIORITY['/api/crisis/tickets']).toBeLessThan(Math.min(...Object.entries(PRIORITY).filter(([k]) => k !== '/api/crisis/tickets').map(([, v]) => v as number)));
    expect(PRIORITY['/api/consent']).toBeLessThan(PRIORITY['/api/checkin']);
  });

  it('an unknown path sorts last (and is dropped by the flush itself, never resent)', () => {
    expect(paths([{ id: 1, path: '/api/other' }, { id: 2, path: '/api/checkin' }])).toEqual(['/api/checkin#2', '/api/other#1']);
  });

  it('does not reorder the caller\'s array in place', () => {
    const xs: Item[] = [{ id: 1, path: '/api/checkin' }, { id: 2, path: '/api/consent' }];
    orderForFlush(xs);
    expect(xs.map((x) => x.id)).toEqual([1, 2]);
  });
});
