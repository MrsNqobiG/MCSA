import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { privateStore, wipeDb, wipeStale, wipeAllPrivate, onPrivateWipe, MARK, PRIVATE_DBS } from '../../src/lib/private-store.js';

/**
 * L658 (operator 6 Dec: "Yes, add fake-indexeddb"): the encrypted on-phone store (journal, goals), run against an
 * in-memory IndexedDB, so its real code paths are tested outside the browser too (the e2e specs journal, goals and
 * private-wipe still test it in real browsers). Test-only: nothing here ships to a phone.
 */
let store: Map<string, string>;
let blocked = false;
beforeEach(() => {
  (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory(); // a fresh, empty phone
  store = new Map();
  blocked = false;
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => { if (blocked) throw new Error('blocked'); return store.get(k) ?? null; },
    setItem: (k: string, v: string) => { if (blocked) throw new Error('blocked'); store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); }
  };
});
const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function raw(name: string) { return req(indexedDB.open(name)); }
async function names() { return (await indexedDB.databases()).map((d) => d.name).sort(); }

describe('the store keeps his words encrypted, on the phone only', () => {
  it('add, then list: the same values back, ids in order; at rest only an iv and ciphertext', async () => {
    const s = privateStore('mcsa-journal');
    const a = await s.add({ text: 'first private words' });
    const b = await s.add({ text: 'second' });
    expect(b).toBeGreaterThan(a);
    expect(await s.list()).toEqual({ records: [{ id: a, value: { text: 'first private words' } }, { id: b, value: { text: 'second' } }], unreadable: 0 });
    const db = await raw('mcsa-journal');
    const rows = await req(db.transaction('entries').objectStore('entries').getAll());
    db.close();
    expect(Object.keys(rows[0]).sort()).toEqual(['ct', 'id', 'iv']);
    expect(rows[0].iv).toHaveLength(12);
    expect(new TextDecoder().decode(rows[0].ct)).not.toContain('first private words');
  });
  it('the key is AES-GCM 256, cannot be exported, and is the same key every time', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ x: 1 });
    await s.add({ x: 2 });
    const db = await raw('mcsa-journal');
    const k = await req(db.transaction('keys').objectStore('keys').get('k')) as CryptoKey;
    db.close();
    expect(k.extractable).toBe(false);
    expect(k.algorithm).toMatchObject({ name: 'AES-GCM', length: 256 });
    expect([...k.usages].sort()).toEqual(['decrypt', 'encrypt']);
    expect((await s.list()).records.map((r) => r.value)).toEqual([{ x: 1 }, { x: 2 }]);
  });
  it('update changes what is stored now; a removed record is refused, never re-created', async () => {
    const s = privateStore('mcsa-goals');
    const id = await s.add({ n: 1, keep: 'yes' });
    await s.update(id, (cur) => ({ ...cur, n: (cur.n as number) + 1 }));
    expect((await s.list()).records).toEqual([{ id, value: { n: 2, keep: 'yes' } }]);
    await s.remove(id);
    expect((await s.list()).records).toEqual([]);
    await expect(s.update(id, (c) => c)).rejects.toThrow('gone');
    expect((await s.list()).records).toEqual([]);
  });
  it('a record that cannot be opened is skipped and counted, the rest still read', async () => {
    const s = privateStore('mcsa-journal');
    const good = await s.add({ ok: true });
    const bad = await s.add({ ok: false });
    const db = await raw('mcsa-journal');
    const row = await req(db.transaction('entries').objectStore('entries').get(bad));
    await req(db.transaction('entries', 'readwrite').objectStore('entries').put({ ...row, ct: new Uint8Array([1, 2, 3]) }));
    db.close();
    expect(await s.list()).toEqual({ records: [{ id: good, value: { ok: true } }], unreadable: 1 });
  });
  it('only the two known stores exist', () => {
    expect(PRIVATE_DBS).toEqual(['mcsa-journal', 'mcsa-goals']);
    expect(() => privateStore('mcsa-other')).toThrow('unknown private store: mcsa-other');
  });
});

describe('the log-out marker (a store from before a log-out is deleted on its next open)', () => {
  it('a new phone mark is made and stored with the store', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    const m = store.get(MARK);
    expect(m).toMatch(/^[0-9a-f-]{36}$/);
    const db = await raw('mcsa-journal');
    expect(await req(db.transaction('keys').objectStore('keys').get('mark'))).toBe(m);
    db.close();
    await privateStore('mcsa-journal').add({ a: 2 });
    expect(store.get(MARK), 'the same mark while he stays').toBe(m);
  });
  it('a different mark (localStorage wiped at log-out): the old records are deleted before anything is read', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ old: 'from the last person' });
    store.set(MARK, crypto.randomUUID());
    expect((await s.list()).records).toEqual([]);
    await s.add({ new: 'his' });
    expect((await s.list()).records.map((r) => r.value)).toEqual([{ new: 'his' }]);
  });
  it('the same mark: his records are kept', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ mine: 1 });
    expect((await s.list()).records.map((r) => r.value)).toEqual([{ mine: 1 }]);
  });
  it('storage blocked: no mark is possible, nothing is wiped, the store still works', async () => {
    const s = privateStore('mcsa-goals');
    blocked = true;
    await s.add({ b: 1 });
    expect((await s.list()).records.map((r) => r.value)).toEqual([{ b: 1 }]);
    const db = await raw('mcsa-goals');
    expect(await req(db.transaction('keys').objectStore('keys').get('mark'))).toBeUndefined();
    db.close();
  });
});

describe('wiping', () => {
  it('wipeDb deletes the store (true); wipeAllPrivate deletes both', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    await privateStore('mcsa-goals').add({ a: 1 });
    expect(await names()).toEqual(['mcsa-goals', 'mcsa-journal']);
    expect(await wipeDb('mcsa-journal')).toBe(true);
    expect(await names()).toEqual(['mcsa-goals']);
    await privateStore('mcsa-journal').add({ a: 2 });
    expect(await wipeAllPrivate()).toBe(true);
    expect(await names()).toEqual([]);
  });
  it('a connection that never lets go: the wipe gives up at its time limit and says false (never waits for ever)', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    const holder = await raw('mcsa-journal'); // no onversionchange: it blocks the delete
    vi.useFakeTimers();
    try {
      const w = wipeDb('mcsa-journal', 1000);
      await vi.advanceTimersByTimeAsync(1001);
      expect(await w).toBe(false);
    } finally { vi.useRealTimers(); holder.close(); }
  });
  it('wipeAllPrivate says false when one store could not be wiped', async () => {
    await privateStore('mcsa-goals').add({ a: 1 });
    const holder = await raw('mcsa-goals');
    vi.useFakeTimers();
    try {
      const w = wipeAllPrivate();
      await vi.advanceTimersByTimeAsync(5001);
      expect(await w).toBe(false);
    } finally { vi.useRealTimers(); holder.close(); }
  });
  it('wipeStale: an absent store stays absent; this life\'s store is kept; an older life\'s is deleted', async () => {
    expect(await wipeStale()).toBe(true);
    expect(await names(), 'nothing created by looking').toEqual([]);
    await privateStore('mcsa-journal').add({ mine: 1 });
    expect(await wipeStale()).toBe(true);
    expect(await names()).toEqual(['mcsa-journal']);
    store.set(MARK, crypto.randomUUID()); // a log-out cleared localStorage: the store is from before
    expect(await wipeStale()).toBe(true);
    expect(await names()).toEqual([]);
  });
  it('wipeStale: a store with no keys table (another version) is treated as old and deleted', async () => {
    const r = indexedDB.open('mcsa-goals', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('entries'); };
    (await req(r)).close();
    store.set(MARK, crypto.randomUUID());
    expect(await wipeStale()).toBe(true);
    expect(await names()).toEqual([]);
  });
  it('wipeStale with storage blocked: it does nothing and says so (false)', async () => {
    await privateStore('mcsa-journal').add({ a: 1 });
    blocked = true;
    expect(await wipeStale()).toBe(false);
    expect(await names()).toEqual(['mcsa-journal']);
  });
  it('another tab\'s wipe reaches this one; the returned function stops listening', async () => {
    const heard: number[] = [];
    const stop = onPrivateWipe(() => heard.push(1));
    const other = new BroadcastChannel('mcsa-private-wipe');
    other.postMessage('wipe');
    await new Promise((r) => setTimeout(r, 20));
    expect(heard).toEqual([1]);
    stop();
    other.postMessage('wipe');
    await new Promise((r) => setTimeout(r, 20));
    expect(heard, 'nothing after stop').toEqual([1]);
    other.close();
  });
  it('no BroadcastChannel: no error, a harmless stop', () => {
    const was = globalThis.BroadcastChannel;
    (globalThis as unknown as { BroadcastChannel: unknown }).BroadcastChannel = undefined;
    try { expect(() => onPrivateWipe(() => {})()).not.toThrow(); } finally { (globalThis as unknown as { BroadcastChannel: unknown }).BroadcastChannel = was; }
  });
  it('the store\'s own wipe deletes just that store', async () => {
    const j = privateStore('mcsa-journal');
    await j.add({ a: 1 });
    await privateStore('mcsa-goals').add({ a: 1 });
    expect(await j.wipe()).toBe(true);
    expect(await names()).toEqual(['mcsa-goals']);
  });
  it('an old store that cannot be cleared: the open fails plainly (never reads the old life\'s records) and lets go of its connection', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ old: 1 });
    store.set(MARK, crypto.randomUUID()); // a log-out happened
    const holder = await raw('mcsa-journal'); // something keeps the old store open
    try {
      // the real 5 s limit (the in-memory database schedules with timers too, so they cannot be faked here)
      await expect(s.list()).rejects.toThrow('could not clear an old store');
    } finally { holder.close(); }
    expect((await s.list()).records, 'once nothing holds it, the old records are cleared before anything is read').toEqual([]);
  });
  it('two first writes at once make ONE key between them, and both records read back', async () => {
    const s = privateStore('mcsa-goals');
    const [a, b] = await Promise.all([s.add({ n: 'a' }), s.add({ n: 'b' })]);
    const out = await s.list();
    expect(out.unreadable).toBe(0);
    expect(out.records.map((r) => r.id).sort()).toEqual([a, b].sort());
  });
  it('the database refusing outright: a wipe says false; a stale check treats the store as present and still deletes it', async () => {
    const real = indexedDB;
    const throwing = Object.create(real, { deleteDatabase: { value: () => { throw new Error('refused'); } } });
    (globalThis as unknown as { indexedDB: unknown }).indexedDB = throwing;
    try { expect(await wipeDb('mcsa-journal', 1000)).toBe(false); } finally { (globalThis as unknown as { indexedDB: unknown }).indexedDB = real; }
    await privateStore('mcsa-goals').add({ a: 1 });
    const noOpen = Object.create(real, { open: { value: () => { throw new Error('refused'); } }, deleteDatabase: { value: (n: string) => real.deleteDatabase(n) } });
    (globalThis as unknown as { indexedDB: unknown }).indexedDB = noOpen;
    try { expect(await wipeStale(), 'it could not read the mark, so it errs toward deleting').toBe(true); } finally { (globalThis as unknown as { indexedDB: unknown }).indexedDB = real; }
    expect(await names()).toEqual([]);
  });
  it('a wipe while this page is in the middle of using the store closes this page\'s own connection first, so it is never blocked by itself', async () => {
    const s = privateStore('mcsa-journal');
    await s.add({ a: 1 });
    const listing = s.list(); // holds its own connection while it runs
    await new Promise((r) => setTimeout(r, 0));
    expect(await wipeDb('mcsa-journal', 3000)).toBe(true);
    await listing.catch(() => {}); // the interrupted read may fail; the wipe is what matters
    expect(await names()).toEqual([]);
  });
  it('a stale store that something keeps open: the stale check says false (not cleared), after the wipe\'s time limit', async () => {
    await privateStore('mcsa-goals').add({ a: 1 });
    store.set(MARK, crypto.randomUUID());
    const holder = await raw('mcsa-goals');
    try { expect(await wipeStale()).toBe(false); } finally { holder.close(); }
  }, 15_000);
});
