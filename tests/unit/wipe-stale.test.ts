import { describe, it, expect, afterEach, vi } from 'vitest';

/**
 * Gate 3 (29 Nov) on L639/L646 — wipeStale, the next-open retry of a wipe that did not finish:
 *  (1) it must never CREATE a store while checking for one (an open with no version creates an empty store with no tables;
 *      a journal opened in that moment met a store it could not use; L650 saw this as a hung test);
 *  (2) it must read this phone's mark again for EACH store: a wipe of the first store can wait seconds, and a journal
 *      written meanwhile in the new signed-in life carries a mark the first read never saw.
 * A small stand-in for IndexedDB (node has none); the browser behaviour is covered in tests/e2e/private-wipe.spec.ts.
 */
type Req = { onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void; onblocked?: () => void; result?: unknown; transaction?: { abort: () => void } };

function fakeIdb(stores: Record<string, string | undefined>, log: string[]) {
  return {
    open(name: string) {
      const req: Req = {};
      queueMicrotask(() => {
        if (!(name in stores)) {
          // absent: the browser would create it now, unless the upgrade is aborted
          let aborted = false;
          req.transaction = { abort: () => { aborted = true; } };
          req.onupgradeneeded?.();
          if (aborted) { log.push(`absent ${name}: not created`); req.onerror?.(); return; }
          log.push(`CREATED EMPTY ${name}`);
          req.result = { objectStoreNames: { contains: () => false }, close() {} };
          req.onsuccess?.();
          return;
        }
        const get: Req = {};
        req.result = { objectStoreNames: { contains: () => true }, close() {}, transaction: () => ({ objectStore: () => ({ get: () => { queueMicrotask(() => { get.result = stores[name]; get.onsuccess?.(); }); return get; } }) }) };
        req.onsuccess?.();
      });
      return req;
    },
    deleteDatabase(name: string) {
      const req: Req = {};
      log.push(`delete ${name}`);
      queueMicrotask(() => { delete stores[name]; req.onsuccess?.(); });
      return req;
    }
  };
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('wipeStale', () => {
  it('never creates a store that was not there', async () => {
    const log: string[] = [];
    vi.stubGlobal('indexedDB', fakeIdb({}, log));
    vi.stubGlobal('localStorage', { getItem: () => null });
    const { wipeStale } = await import('../../src/lib/private-store.js');
    expect(await wipeStale()).toBe(true);
    expect(log.filter((l) => l.startsWith('CREATED'))).toEqual([]);
    expect(log.filter((l) => l.startsWith('delete'))).toEqual([]); // nothing there: nothing to delete
  });

  it('reads the mark again for each store: a journal written in the new life while the first wipe ran is kept', async () => {
    const log: string[] = [];
    // an old journal (earlier life), and goals written just now under the NEW mark
    const stores: Record<string, string | undefined> = { 'mcsa-journal': 'OLD', 'mcsa-goals': 'NEW' };
    vi.stubGlobal('indexedDB', fakeIdb(stores, log));
    let reads = 0;
    // read 0 is wipeStale's guard; read 1 judges the journal (no mark yet in this life); from read 2 on, the new life's mark
    // exists, set while the journal's wipe ran (gate 5: the old fake changed it before the first store, so it proved nothing)
    vi.stubGlobal('localStorage', { getItem: () => (reads++ <= 1 ? null : 'NEW') });
    const { wipeStale } = await import('../../src/lib/private-store.js');
    expect(await wipeStale()).toBe(true);
    expect(log).toContain('delete mcsa-journal');
    expect(log).not.toContain('delete mcsa-goals');
  });
});
