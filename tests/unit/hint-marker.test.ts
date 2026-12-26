import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
/**
 * F287 — when the note "someone was signed in here" is refused. The phone's marker is read before the queue is opened and again once it is
 * open. Only a marker that was there and has changed or gone means a log-out. None before proves nothing (another page may just have made
 * one): then the note is written, or his own "I'm not safe" could not be kept with no signal. The browser's store is stood in for.
 */
const phone = vi.hoisted(() => ({ marks: [] as (string | null)[], keys: new Map<string, unknown>() }));
vi.mock('../../src/lib/private-wipe.js', async (real) => ({ ...(await real<object>()), markNow: () => (phone.marks.length > 1 ? phone.marks.shift() : phone.marks[0]), settled: async () => true, opening: (_: string, r: unknown) => r }));
type Req = { result?: unknown; onsuccess?: () => void };
const ask = (f: () => unknown) => { const r: Req = {}; queueMicrotask(() => { r.result = f(); r.onsuccess?.(); }); return r; };
const store = { get: (k: string) => ask(() => phone.keys.get(k)), add: (v: unknown, k: string) => ask(() => void phone.keys.set(k, v)), put: (v: unknown, k: string) => ask(() => void phone.keys.set(k, v)) };
const db = { objectStoreNames: { contains: () => true }, transaction: () => ({ objectStore: () => store }), close() {} };
const g = globalThis as { indexedDB?: unknown }, had = g.indexedDB;
beforeAll(() => { g.indexedDB = { open: () => ask(() => db) }; }); afterAll(() => { g.indexedDB = had; });
beforeEach(() => { phone.keys.clear(); });

it.each([
  ['the same marker', 'a', 'a', true],
  ['none before, and none after', null, null, true],
  ['none before, and another page has just made one', null, 'b', true],
  ['it was there and is gone: he logged out', 'a', null, false],
  ['it is another one: he logged out, and a new one was made', 'a', 'b', false]
])('%s', async (_, before, after, written) => {
  const { rememberSignedIn } = await import('../../src/lib/offline-queue.js');
  phone.marks = [before, after];
  const wrote = await rememberSignedIn('a_man').then(() => true, () => false);
  expect(wrote).toBe(written);
  if (written) expect([...phone.keys.keys()]).toContain('hint');
  else expect([...phone.keys.keys()], 'refused: nothing at all is written, no key either').toEqual([]);
});
