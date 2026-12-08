import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { IDBFactory, IDBDatabase, IDBObjectStore } from 'fake-indexeddb';
import { privateStore, wipeDb, wipeStale, MARK, PRIVATE_DBS } from '../../src/lib/private-store.js';

/**
 * L402 pre-gate (mutation testing on private-store.js): the edges the main suite (private-store-idb.test.ts) did not
 * pin down. Every use lets go of its connection; one key is ever made; a wipe closes this page's own connections at
 * once, and only that store's; another tab's delete is never blocked by a connection this page holds; a refused or
 * failed delete says no at once instead of waiting out its limit; the stale check's own failure paths; an open that
 * fails part-way lets go; a record removed mid-update is refused. In-memory IndexedDB; synthetic values only.
 */
let store: Map<string, string>;
let blocked: () => boolean;
const g = globalThis as unknown as { indexedDB: IDBFactory; localStorage: unknown };
beforeEach(() => {
  g.indexedDB = new IDBFactory();
  store = new Map();
  blocked = () => false;
  g.localStorage = {
    getItem: (k: string) => { if (blocked()) throw new Error('blocked'); return store.get(k) ?? null; },
    setItem: (k: string, v: string) => { if (blocked()) throw new Error('blocked'); store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); }
  };
});
afterEach(() => { vi.restoreAllMocks(); });
const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const names = async () => (await indexedDB.databases()).map((d) => d.name).sort();
const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<'too slow'>((r) => setTimeout(() => r('too slow'), ms))]);
/** closes seen, by store name */
const closes = () => { const seen: string[] = []; const real = IDBDatabase.prototype.close; vi.spyOn(IDBDatabase.prototype, 'close').mockImplementation(function (this: IDBDatabase) { seen.push(this.name); return real.call(this); }); return seen; };
/** encrypt waits until released: a use of the store is held open in the middle */
function holdEncrypt() {
  const real = crypto.subtle.encrypt.bind(crypto.subtle);
  const gates: (() => void)[] = [];
  vi.spyOn(crypto.subtle, 'encrypt').mockImplementation(((...a: Parameters<SubtleCrypto['encrypt']>) => new Promise<void>((r) => gates.push(r)).then(() => real(...a))) as SubtleCrypto['encrypt']);
  return { waiting: () => gates.length, release: () => gates.splice(0).forEach((r) => r()) };
}
const until = async (f: () => boolean) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); expect(f()).toBe(true); };

describe('the store lets go of what it opens and makes one key', () => {
  it('the phone mark is kept under its documented name (a store from an earlier build reads the same mark)', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    expect(MARK).toBe('mcsa.journal.mark.v1');
    expect(store.get('mcsa.journal.mark.v1')).toMatch(/^[0-9a-f-]{36}$/);
  });
  it('add, update, list and remove each close the connection they opened', async () => {
    const s = privateStore('mcsa-goals');
    const seen = closes();
    const id = await s.add({ n: 1 });
    expect(seen, 'add').toEqual(['mcsa-goals']);
    await s.update(id, (c) => c);
    expect(seen, 'update').toEqual(['mcsa-goals', 'mcsa-goals']);
    await s.list();
    expect(seen, 'list').toHaveLength(3);
    await s.remove(id);
    expect(seen, 'remove').toHaveLength(4);
  });
  it('one key is made, ever: later uses find it', async () => {
    const gen = vi.spyOn(crypto.subtle, 'generateKey');
    const s = privateStore('mcsa-journal');
    await s.add({ a: 1 });
    await s.add({ a: 2 });
    await s.list();
    expect(gen).toHaveBeenCalledTimes(1);
  });
});

describe('a wipe and a held connection', () => {
  it('a wipe closes this page\'s connection to THAT store before it asks for the delete, and leaves the other store\'s open', async () => {
    const h = holdEncrypt();
    const j = privateStore('mcsa-journal').add({ a: 1 }).catch(() => 'stopped');
    const gl = privateStore('mcsa-goals').add({ b: 1 }).catch(() => 'stopped');
    await until(() => h.waiting() === 2);
    const seen = closes();
    const wiping = wipeDb('mcsa-journal', 3000);
    expect(seen, 'closed before the first await, only the journal').toEqual(['mcsa-journal']);
    expect(await wiping).toBe(true);
    h.release();
    expect(await gl).toEqual(expect.any(Number));
    await j;
    expect(await names()).toEqual(['mcsa-goals']);
  });
  it('another tab\'s delete is never blocked by a connection this page is holding', async () => {
    const h = holdEncrypt();
    const j = privateStore('mcsa-journal').add({ a: 1 }).catch(() => 'stopped');
    await until(() => h.waiting() === 1);
    let blockedFired = false;
    const r = indexedDB.deleteDatabase('mcsa-journal');
    r.onblocked = () => { blockedFired = true; };
    expect(await within(req(r).then(() => 'deleted'), 1500)).toBe('deleted');
    expect(blockedFired).toBe(false);
    h.release();
    await j;
  });
  it('a delete that fails says false at once, not after its time limit; a success clears its timer', async () => {
    const real = indexedDB;
    const failing = Object.create(real, { deleteDatabase: { value: () => { const r: { onerror?: () => void } = {}; setTimeout(() => r.onerror?.(), 0); return r; } } });
    g.indexedDB = failing;
    try { expect(await within(wipeDb('mcsa-journal', 60_000), 1500)).toBe(false); } finally { g.indexedDB = real; }
    const throwing = Object.create(real, { deleteDatabase: { value: () => { throw new Error('refused'); } } });
    g.indexedDB = throwing;
    try { expect(await within(wipeDb('mcsa-journal', 60_000), 1500)).toBe(false); } finally { g.indexedDB = real; }
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    expect(await wipeDb('mcsa-journal', 60_000)).toBe(true);
    expect(clear).toHaveBeenCalled();
  });
});

describe('wipeStale: its failure paths', () => {
  it('storage blocked: no store is even opened', async () => {
    blocked = () => true;
    const open = vi.spyOn(indexedDB, 'open');
    expect(await wipeStale()).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
  it('absent stores: no delete is asked for', async () => {
    store.set(MARK, crypto.randomUUID());
    const del = vi.spyOn(indexedDB, 'deleteDatabase');
    expect(await wipeStale()).toBe(true);
    expect(del).not.toHaveBeenCalled();
  });
  it('an open that fails (not an absent store): the store is treated as there and deleted', async () => {
    store.set(MARK, crypto.randomUUID());
    const real = indexedDB;
    const del: string[] = [];
    g.indexedDB = Object.create(real, {
      open: { value: () => { const r: { onerror?: () => void } = {}; setTimeout(() => r.onerror?.(), 0); return r; } },
      deleteDatabase: { value: (n: string) => { del.push(n); return real.deleteDatabase(n); } }
    });
    try { expect(await wipeStale()).toBe(true); } finally { g.indexedDB = real; }
    expect(del.sort()).toEqual([...PRIVATE_DBS].sort());
  });
  it('the mark cannot be read when it is judged: false, and nothing is deleted', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    store.set(MARK, crypto.randomUUID());
    let reads = 0;
    blocked = () => ++reads > 1; // the first read works, the judging read is refused
    const del = vi.spyOn(indexedDB, 'deleteDatabase');
    expect(await wipeStale()).toBe(false);
    expect(del).not.toHaveBeenCalled();
    blocked = () => false;
    expect(await names()).toEqual(['mcsa-journal']);
  });
  it('a store whose mark cannot be read is treated as an older life\'s and deleted (never hangs)', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    const real = IDBObjectStore.prototype.get;
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(function (this: IDBObjectStore, k: IDBValidKey | IDBKeyRange) {
      if (k !== 'mark') return real.call(this, k);
      const r = { onerror: null as null | (() => void) } as unknown as IDBRequest; setTimeout(() => (r.onerror as () => void)?.(), 0); return r;
    });
    expect(await within(wipeStale(), 3000)).toBe(true);
    expect(await names()).toEqual([]);
  });
});

describe('opening the store', () => {
  it('the database refusing the open: the use fails plainly', async () => {
    const real = indexedDB;
    const err = new Error('refused (synthetic)');
    g.indexedDB = Object.create(real, { open: { value: () => { const r: { onerror?: () => void; error?: Error } = { error: err }; setTimeout(() => r.onerror?.(), 0); return r; } } });
    try { expect(await within(privateStore('mcsa-journal').add({ a: 1 }).catch((e) => e), 1500)).toBe(err); } finally { g.indexedDB = real; }
  });
  it('storage blocked AFTER his records were written: they are kept and read (no mark, no judging)', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ kept: 1 });
    blocked = () => true;
    expect((await s.list()).records.map((r) => r.value)).toEqual([{ kept: 1 }]);
  });
  it('an open that fails part-way lets go of its connection', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementationOnce(() => { throw new Error('read failed (synthetic)'); });
    const seen = closes();
    await expect(privateStore('mcsa-journal').list()).rejects.toThrow('read failed');
    expect(seen).toEqual(['mcsa-journal']);
  });
  it('a record removed while an update is sealing it is refused, never re-created', async () => {
    const s = privateStore('mcsa-goals');
    const id = await s.add({ n: 1 });
    const real = crypto.subtle.encrypt.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, 'encrypt').mockImplementationOnce((async (...a: Parameters<SubtleCrypto['encrypt']>) => { await s.remove(id); return real(...a); }) as SubtleCrypto['encrypt']);
    await expect(s.update(id, (c) => ({ ...c, n: 2 }))).rejects.toThrow(/^gone$/);
    expect((await s.list()).records).toEqual([]);
  });
});
