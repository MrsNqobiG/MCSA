import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
/**
 * F287 — when the note "someone was signed in here" is refused. The phone's marker is read before the queue is opened and again once it is
 * open. With none there one is made first, so a log-out meanwhile shows: the first Home after a sign-in has none. A phone that can't make
 * one (full, or storage is blocked) writes the note as before: nothing can be told there. The browser's stores are stood in for.
 */
const phone = vi.hoisted(() => ({ mark: null as string | null, full: false, meanwhile: () => {}, keys: new Map<string, unknown>() }));
vi.mock('../../src/lib/private-wipe.js', async (real) => ({ ...(await real<object>()), settled: async () => { phone.meanwhile(); return true; }, opening: (_: string, r: unknown) => r }));
type Tx = { oncomplete?: () => void }; type Req = { result?: unknown; transaction?: Tx; onsuccess?: () => void };
const ask = (f: () => unknown) => { const r: Req = { transaction: {} }; queueMicrotask(() => { r.result = f(); r.onsuccess?.(); r.transaction!.oncomplete?.(); }); return r; };
const store = { get: (k: string) => ask(() => phone.keys.get(k)), add: (v: unknown, k: string) => ask(() => void phone.keys.set(k, v)), put: (v: unknown, k: string) => ask(() => void phone.keys.set(k, v)) };
const db = { objectStoreNames: { contains: () => true }, transaction: () => ({ objectStore: () => store }), close() {} };
const g = globalThis as { indexedDB?: unknown; localStorage?: unknown }, had = [g.indexedDB, g.localStorage];
beforeAll(() => {
  g.indexedDB = { open: () => ask(() => db) };
  g.localStorage = { getItem: () => phone.mark, setItem: (_: string, v: string) => { if (phone.full) throw new Error('full'); phone.mark = v; } };
}); afterAll(() => { [g.indexedDB, g.localStorage] = had; });
beforeEach(() => { phone.keys.clear(); });

const out = () => { phone.mark = null; }, newMan = () => { phone.mark = 'new'; }, nothing = () => {};
it.each([
  ['the same marker', 'a', false, nothing, true],
  ['none before: one is made, and stays', null, false, nothing, true],
  ['none before, and he logs out meanwhile', null, false, out, false],
  ['none before, he logs out, and a new one is made', null, false, newMan, false],
  ['it was there and is gone: he logged out', 'a', false, out, false],
  ['it is another one: he logged out, and a new one was made', 'a', false, newMan, false],
  ['a phone that can keep no marker: nothing can be told', null, true, nothing, true],
  ['such a phone, and now there is one: something made room, as a log-out does', null, true, newMan, false]
] as const)('%s', async (_, before, full, meanwhile, written) => {
  const { rememberSignedIn } = await import('../../src/lib/offline-queue.js');
  Object.assign(phone, { mark: before, full, meanwhile });
  const wrote = await rememberSignedIn('a_man').then(() => true, () => false);
  expect(wrote).toBe(written);
  if (written) expect([...phone.keys.keys()]).toContain('hint');
  else expect([...phone.keys.keys()], 'refused: nothing at all is written, no key either').toEqual([]);
  if (written) expect(phone.mark === null).toBe(full);
});
