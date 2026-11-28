import { describe, it, expect } from 'vitest';
import { flush, pending } from '../../src/lib/offline-queue.js';

/**
 * Q2 (session A handoff, 28 Nov): when the phone's queue cannot be opened (private window, storage blocked, a broken
 * IndexedDB), flush() answered { sent: 0, left: 0 } and pending() answered 0: "nothing is waiting", which is a claim the
 * phone cannot make. A kept help request may still be there. The count is now null: unknown, never zero.
 * Here Node has no indexedDB at all, so every open fails, as in a browser with storage blocked.
 */
describe('a queue that cannot be opened reports "unknown", never "nothing waiting"', () => {
  it('flush, signed in: nothing sent, left unknown (null), and send is never called', async () => {
    let calls = 0;
    const r = await flush(async () => { calls++; return 'sent'; }, 'some_handle');
    expect(r).toEqual({ sent: 0, left: null });
    expect(calls).toBe(0);
  });
  it('flush, signed out: left unknown (null)', async () => {
    expect(await flush(async () => 'sent', '')).toEqual({ sent: 0, left: null });
  });
  it('pending: unknown (null)', async () => {
    expect(await pending()).toBeNull();
  });
});
