/**
 * private-store.js — L430/L431, Better Man's private records kept ENCRYPTED on this phone (Better Me Journal spec §2 and
 * §4: "private, encrypted on the phone, works offline"; device storage policy, Gate 0.5). The same method as the offline
 * queue (offline-queue.js), in databases of its own so the crisis queue is never touched:
 *  - IndexedDB, each record AES-GCM encrypted under a NON-EXTRACTABLE WebCrypto key kept beside it;
 *  - nothing is ever sent: no network call in this file (tests/unit/journal.test.ts checks);
 *  - log-out and account deletion clear localStorage (MockupApp wipeDevice). A marker there ties each store to this
 *    phone's signed-in life: when the marker has changed (wiped) the store is deleted before anything is read, so the
 *    next person on a shared phone never sees it. wipeAllPrivate() deletes every store outright (for wipeDevice).
 * What it is NOT: protection from someone holding the unlocked phone (any script on this origin can use the key). It
 * keeps his words unreadable in the browser's files, backups and the dev tools' storage view. That is the whole claim.
 */
const RECORDS = 'entries';
const KEYS = 'keys';
export const MARK = 'mcsa.journal.mark.v1'; // one marker for every private store (its name is kept from L430)
/** every private store on this phone, for wipeAllPrivate */
export const PRIVATE_DBS = Object.freeze(['mcsa-journal', 'mcsa-goals']);

/** @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/** L635: every connection this page opened, so a wipe can close them first (a connection left open blocks the delete) */
/** @type {Set<IDBDatabase>} */
const OPEN_DBS = new Set();
/** L635 (operator 22 Nov, the supervisor's L630 plan): how long a wipe waits on a blocked delete before saying it failed */
export const WIPE_WAIT_MS = 5000;
/** L639 (gate): close a connection AND forget it, at every close (a normal close() fires no 'close' event) */
function closeDb(/** @type {IDBDatabase} */ db) { try { db.close(); } catch { /* already closed */ } OPEN_DBS.delete(db); }

/**
 * Delete one store and its key. true once it is really gone (or there was none); false if the browser refused or the
 * delete is still blocked after WIPE_WAIT_MS (another tab holding it open). Never hangs (L635). Our own connections are
 * closed first; another tab's close on onversionchange (below).
 * @param {string} name @param {number} [waitMs] @returns {Promise<boolean>}
 */
export function wipeDb(name, waitMs = WIPE_WAIT_MS) {
  for (const db of OPEN_DBS) if (db.name === name) closeDb(db);
  return new Promise((resolve) => {
    // a promise settles once: a late success after the timer said no changes nothing
    const end = (/** @type {boolean} */ ok) => { clearTimeout(timer); resolve(ok); };
    const timer = setTimeout(() => end(false), waitMs);
    try {
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = () => end(true);
      req.onerror = () => end(false);
      // blocked: another connection has not closed yet. Keep waiting (it may close on versionchange) until the timer says no.
      req.onblocked = () => { /* the timer decides */ };
    } catch { end(false); }
  });
}

/**
 * L639 (gate): the next-open retry after a wipe that did not finish. Deletes only stores left from an EARLIER signed-in
 * life: a store whose own mark is not this phone's current mark (or any store, when no mark is set yet in this life:
 * nothing has been written since). A journal written after a new sign-in carries the new mark and is never touched.
 * Storage blocked: no mark can be read, so nothing is judged and false is returned. @returns {Promise<boolean>}
 */
export async function wipeStale() {
  try { localStorage.getItem(MARK); } catch { return false; }
  // L646: never trust indexedDB.databases() here: it can lag behind a reload, and a store it missed would be skipped
  // while the marker was cleared. Each known store is opened by name instead.
  let all = true;
  for (const name of PRIVATE_DBS) {
    /** null: no store there; otherwise its own mark (undefined when it has none or it could not be read) */
    /** @type {{ mark?: unknown } | null} */
    const found = await new Promise((resolve) => {
      try {
        const req = indexedDB.open(name);
        // L651 (gate 3; L650): an open with no version CREATES an absent store, empty and with no tables, and a journal
        // opened in that moment met a store it could not use. Abort the creating upgrade: absent stays absent.
        let absent = false;
        req.onupgradeneeded = () => { absent = true; try { /** @type {IDBTransaction} */ (req.transaction).abort(); } catch { /* already ended */ } };
        req.onsuccess = () => {
          const db = req.result;
          const seen = (/** @type {unknown} */ mark) => { db.close(); resolve({ mark }); };
          if (!db.objectStoreNames.contains(KEYS)) return seen(undefined);
          const g = db.transaction(KEYS).objectStore(KEYS).get('mark');
          g.onsuccess = () => seen(g.result);
          g.onerror = () => seen(undefined);
        };
        req.onerror = () => resolve(absent ? null : {});
      } catch { resolve({}); }
    });
    if (!found) continue; // nothing there: nothing to delete, and nothing was created
    // L651 (gate 3): the mark is read again for EACH store, just before it is judged: the wipe of an earlier store can wait
    // seconds, and a store written meanwhile in the new signed-in life carries a mark the first read never saw.
    let current = null;
    try { current = localStorage.getItem(MARK); } catch { return false; }
    if (current && found.mark === current) continue; // this life's own store
    if (!(await wipeDb(name))) all = false;
  }
  return all;
}

/** Log-out and account deletion: every private store. @returns {Promise<boolean>} true if all are gone */
export async function wipeAllPrivate() {
  const r = await Promise.all(PRIVATE_DBS.map((name) => wipeDb(name))); // never .map(wipeDb): the index would become waitMs (L635)
  return r.every(Boolean);
}

/**
 * L654 (gate 4): a log-out or deletion in ONE tab cleared the stores, but another tab already showing his journal or
 * goals kept his decrypted words on screen. The wipe announces itself (MockupApp wipeDevice); a page that shows private
 * records calls this and blanks itself. No content travels: the message is one fixed word.
 * @param {() => void} onWipe @returns {() => void} stop listening
 */
export function onPrivateWipe(onWipe) {
  try {
    const ch = new BroadcastChannel('mcsa-private-wipe');
    ch.onmessage = () => onWipe();
    return () => ch.close();
  } catch { return () => {}; } // no BroadcastChannel: the stores are still gone at this tab's next open
}

/** this phone's marker (localStorage); null when storage is blocked */
function phoneMark() {
  try {
    let m = localStorage.getItem(MARK);
    if (!m) { m = crypto.randomUUID(); localStorage.setItem(MARK, m); }
    return m;
  } catch { /* storage blocked: no marker */ }
  return null;
}

/** @typedef {{ iv: Uint8Array<ArrayBuffer>, ct: Uint8Array<ArrayBuffer> }} Sealed */

/**
 * One encrypted store of JSON records.
 * @param {string} name one of PRIVATE_DBS
 */
export function privateStore(name) {
  if (!PRIVATE_DBS.includes(name)) throw new Error('unknown private store: ' + name);

  /** @returns {Promise<IDBDatabase>} */
  const rawOpen = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(RECORDS, { keyPath: 'id', autoIncrement: true });
      req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      const db = req.result;
      OPEN_DBS.add(db); // L635: a wipe in this page closes it first; every use ends in closeDb, which forgets it
      db.onversionchange = () => closeDb(db); // never block a wipe from another tab
      resolve(db);
    };
    req.onerror = () => reject(req.error);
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
        // wipeDb closes this page's own connections to it first
        if (!(await wipeDb(name))) throw new Error('could not clear an old store');
        db = await rawOpen();
      }
      if (mark) {
        try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).add(mark, 'mark')); } catch { /* already there */ }
      }
      return db;
    } catch (e) {
      closeDb(db);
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
        return /** @type {number} */ (await done(db.transaction(RECORDS, 'readwrite').objectStore(RECORDS).add(sealed)));
      } finally { closeDb(db); }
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
        const tx = db.transaction(RECORDS, 'readwrite');
        const os = tx.objectStore(RECORDS);
        if (!(await done(os.getKey(id)))) throw new Error('gone');
        await done(os.put({ id, ...sealed }));
      } finally { closeDb(db); }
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
      } finally { closeDb(db); }
    },
    /** @param {number} id */
    async remove(id) {
      const db = await open();
      try { await done(db.transaction(RECORDS, 'readwrite').objectStore(RECORDS).delete(id)); } finally { closeDb(db); }
    },
    /** delete this whole store @returns {Promise<boolean>} */
    wipe: () => wipeDb(name)
  };
}
