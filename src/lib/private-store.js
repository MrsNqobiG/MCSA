/**
 * private-store.js — L430/L431, Better Man's private records kept ENCRYPTED on this phone (Better Me Journal spec §2 and
 * §4: "private, encrypted on the phone, works offline"; device storage policy, Gate 0.5). The same method as the offline
 * queue (offline-queue.js), in databases of its own so the crisis queue is never touched:
 *  - IndexedDB, each record AES-GCM encrypted under a NON-EXTRACTABLE WebCrypto key kept beside it;
 *  - nothing is ever sent: no network call in this file (tests/unit/journal.test.ts checks);
 *  - log-out and account deletion clear localStorage (MockupApp wipeDevice). A marker there ties each store to this
 *    phone's signed-in life: when the marker has changed (wiped) the store is deleted before anything is read, so the
 *    next person on a shared phone never sees it. wipeAllPrivate() (private-wipe.js) deletes every store outright (MockupApp wipeDevice calls it at log-out and account deletion, K4).
 * What it is NOT: protection from someone holding the unlocked phone (any script on this origin can use the key). It
 * keeps his words unreadable in the browser's files, backups and the dev tools' storage view. That is the whole claim.
 */
import { PRIVATE_DBS, wipeDb } from './private-wipe.js';

const OPEN_MS = 2500;
const RECORDS = 'entries';
const KEYS = 'keys';
const MARK = 'mcsa.journal.mark.v1'; // one marker for every private store (its name is kept from L430)

/** Resolves when the change is really on the phone: a full phone can accept the request and still fail to keep it. @param {IDBTransaction} tx @returns {Promise<void>} */
const kept = (tx) => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('not kept')); });

/** One change at a time, across this phone's tabs where the browser can. @type {Map<string, Promise<unknown>>} */
const lines = new Map();
/** @template T @param {string} name @param {() => Promise<T>} job @returns {Promise<T>} */
export function inTurn(name, job) {
  if (navigator.locks) return /** @type {Promise<T>} */ (navigator.locks.request(name, job));
  const next = (lines.get(name) ?? Promise.resolve()).then(job);
  lines.set(name, next.catch(() => {}));
  return next;
}

/** @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/** this phone's marker (localStorage); null when storage is blocked */
function phoneMark() {
  try {
    let m = localStorage.getItem(MARK);
    if (!m) { m = crypto.randomUUID(); localStorage.setItem(MARK, m); }
    return m;
  } catch { return null; }
}

/** @typedef {{ iv: Uint8Array<ArrayBuffer>, ct: Uint8Array<ArrayBuffer> }} Sealed */

/**
 * One encrypted store of JSON records.
 * @param {string} name one of PRIVATE_DBS
 */
export function privateStore(name) {
  if (!PRIVATE_DBS.includes(name)) throw new Error('unknown private store: ' + name);

  /** A browser may never answer an open (Safari has done this after a reload): ask once more, then say so, so a page shows
   *  "can't open" and never waits for ever. Nothing has been written at this point. @returns {Promise<IDBDatabase>} */
  const rawOpen = async () => {
    try { return await openOnce(); }
    catch (e) { if (!(e instanceof Error) || e.message !== 'no answer') throw e; return openOnce(); }
  };
  /** @returns {Promise<IDBDatabase>} */
  const openOnce = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    let late = false;
    const timer = setTimeout(() => { late = true; reject(new Error('no answer')); }, OPEN_MS);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(RECORDS, { keyPath: 'id', autoIncrement: true });
      req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      if (late) { req.result.close(); return; } // nobody is waiting for this one any more
      req.result.onversionchange = () => req.result.close(); // never block a wipe
      resolve(req.result);
    };
    req.onerror = () => { clearTimeout(timer); reject(req.error); };
  });

  /** Open; first delete it if it was left from before a log-out (its marker changed). @returns {Promise<IDBDatabase>} */
  async function open() {
    const mark = phoneMark(); // null when storage is blocked: no marker check is possible (nor any log-out wipe of it)
    let db = await rawOpen();
    try {
      const stored = await done(db.transaction(KEYS).objectStore(KEYS).get('mark'));
      // a different marker means localStorage was wiped (log-out) since this store was made: delete it first.
      // (L430 review: two tabs opening at once share one marker, so the second never wipes the first's records.)
      if (mark && stored && stored !== mark) {
        db.close();
        if (!(await wipeDb(name))) throw new Error('could not clear an old store');
        db = await rawOpen();
      }
      if (mark) {
        try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).add(mark, 'mark')); } catch { /* already there */ }
      }
      return db;
    } catch (e) {
      db.close();
      throw e;
    }
  }

  /** the first key made wins (as offline-queue.js, L309 review) @param {IDBDatabase} db @returns {Promise<CryptoKey>} */
  async function key(db) {
    const existing = await done(db.transaction(KEYS).objectStore(KEYS).get('k'));
    if (existing) return existing;
    const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).add(k, 'k')); return k; }
    catch { return await done(db.transaction(KEYS).objectStore(KEYS).get('k')); }
  }

  /** @param {CryptoKey} k @param {unknown} value @returns {Promise<Sealed>} */
  async function seal(k, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(value))));
    return { iv, ct };
  }

  return {
    /** Keep a new record, encrypted. @param {unknown} value @returns {Promise<number>} its id */
    async add(value) {
      const db = await open();
      try {
        const sealed = await seal(await key(db), value);
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        const id = /** @type {number} */ (await done(tx.objectStore(RECORDS).add(sealed)));
        await safe;
        return id;
      } finally { db.close(); }
    },
    /**
     * Change record `id` from what is stored NOW (L431 review: never from a copy a page loaded earlier, which would undo
     * another tab's change). Refuses, never re-creates, a record deleted in the meantime. Between the read and the write a
     * crypto step runs outside any transaction (IndexedDB cannot await WebCrypto), so the write re-checks the record is
     * still there. @param {number} id @param {(current: Record<string, unknown>) => unknown} change
     */
    async update(id, change) {
      const db = await open();
      try {
        const k = await key(db);
        /** @type {({ id: number } & Sealed) | undefined} */
        const row = await done(db.transaction(RECORDS).objectStore(RECORDS).get(id));
        if (!row) throw new Error('gone');
        const current = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv }, k, row.ct)));
        const sealed = await seal(k, change(current));
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        const os = tx.objectStore(RECORDS);
        if (!(await done(os.getKey(id)))) throw new Error('gone');
        await done(os.put({ id, ...sealed }));
        await safe;
      } finally { db.close(); }
    },
    /** Every record, decrypted on the phone; one that cannot be opened is skipped and counted. @returns {Promise<{ records: { id: number, value: Record<string, unknown> }[], unreadable: number }>} */
    async list() {
      const db = await open();
      try {
        const k = await key(db);
        /** @type {({ id: number } & Sealed)[]} */
        const rows = await done(db.transaction(RECORDS).objectStore(RECORDS).getAll());
        const records = [];
        let unreadable = 0;
        for (const r of rows) {
          try { records.push({ id: r.id, value: JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, k, r.ct))) }); }
          catch { unreadable++; }
        }
        return { records, unreadable };
      } finally { db.close(); }
    },
    /** @param {number} id */
    async remove(id) {
      const db = await open();
      try {
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        await done(tx.objectStore(RECORDS).delete(id));
        await safe;
      } finally { db.close(); }
    },
    /** delete this whole store @returns {Promise<boolean>} */
    wipe: () => wipeDb(name)
  };
}
