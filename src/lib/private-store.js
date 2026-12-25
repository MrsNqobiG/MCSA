/**
 * private-store.js — L430/L431, Better Man's private records kept ENCRYPTED on this phone (Better Me Journal spec §2 and
 * §4: "private, encrypted on the phone, works offline"; device storage policy, Gate 0.5). The same method as the offline
 * queue (offline-queue.js), in databases of its own so the crisis queue is never touched:
 *  - IndexedDB, each record AES-GCM encrypted under a NON-EXTRACTABLE WebCrypto key kept beside it;
 *  - nothing is ever sent: no network call in this file (tests/unit/journal.test.ts checks);
 *  - log-out and account deletion clear localStorage (MockupApp wipeDevice). A marker there ties each store to this
 *    phone's signed-in life: when the marker has changed (wiped) the store is deleted before anything is read, so the
 *    next person on a shared phone never sees it. wipeAllPrivate() (private-wipe.js) deletes every store outright (MockupApp wipeDevice calls it at log-out and account deletion, K4).
 *  - F37: a session also ends by itself, and then nothing is cleared. So each man who signs in here has stores of his own: the
 *    next man never sees them, and the first finds his again when he is back. Until somebody else signs in, they stay with the last man.
 * What it is NOT: protection from someone holding the unlocked phone (any script on this origin can use the key). It
 * keeps his words unreadable in the browser's files, backups and the dev tools' storage view. That is the whole claim.
 */
import { PRIVATE_DBS, SLOTS, slotName, wipeDb, WIPED } from './private-wipe.js';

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

/** F37: whose stores these are: a short hash per man (never the handle), when he was last here, and who is here now. The messages store sorts its own (onlyFor). */
const WHOSE = 'mcsa.whose.v1';
/** set by the server as he signs in (/signin/next): the same short hash, so every way of signing in names him before a store is opened */
const NAMED = 'mcsa_named';
/** @returns {{ now: number, men: string[], used: number[] }} */
function whose() {
  try {
    const w = JSON.parse(localStorage.getItem(WHOSE) ?? '');
    if (Array.isArray(w.men) && Array.isArray(w.used) && Number.isInteger(w.now) && w.now >= 0 && w.now < SLOTS) return w;
  } catch { /* nobody yet, or storage is blocked */ }
  return { now: 0, men: [], used: [] };
}
/** This page keeps to the stores it opened first: the record ids it holds mean nothing in another man's. @type {number | null} */
let bound = null;
/**
 * F156: he can log out in one tab while a page of his is open in another. That page may never write again: the store it
 * would make is the one the next man gets. So a page belongs to one signed-in life, and asks at every opening whether that life
 * is still the phone's: `life` is the marker log-out clears, `owner` the man whose set it opened, `over` that it heard the clearing.
 * Only the server naming a man again to a question asked after the log-out ends it, and only on the app's own page (belongsTo).
 * The messages store has the same rule of its own (message-store.ts).
 */
const markNow = () => { try { return localStorage.getItem(MARK); } catch { return null; } };
let life = markNow();
/** @type {string | undefined} */
let owner;
let over = false, times = 0;
const ended = () => over || (life !== null && markNow() !== life) || (owner !== undefined && whose().men[bound ?? 0] !== owner);
/** Taken before a question goes to the server: an answer that comes after a log-out names nobody here. */
export const lifeNow = () => `${times}|${ended()}`;
/** @param {string} name */
const here = (name) => {
  if (name === 'mcsa-messages') return name;
  if (bound === null) { const w = whose(); bound = w.now; owner = w.men[w.now]; }
  return slotName(name, bound);
};
/** The page starts again, with nothing in its boxes: Firefox puts what was typed back into a page that loads again. */
const restart = () => {
  for (const el of document.querySelectorAll('textarea, input:not([type=hidden], [type=checkbox], [type=radio])')) /** @type {HTMLInputElement} */ (el).value = '';
  location.reload();
};
/** Another man is here now. The app's own page (it may be showing recovery codes) moves on by itself; any other starts again. @param {number} now */
const moved = (now) => { if (bound === null || (bound === now && !ended())) return; if (location.pathname === '/') { bound = null; owner = undefined; } else restart(); };
/** He logged out in another tab: this page is over, and what he wrote goes off the screen. The app's own page stays and asks who is here. */
const cleared = () => { if (location.pathname === '/') afresh(); else { times++; over = true; restart(); } };
/** The app's own page goes on after a log-out, also one it did itself: from here it is a phone nobody has used. */
const afresh = () => { times++; over = false; bound = null; owner = undefined; life = markNow(); };
if (typeof window !== 'undefined') {
  addEventListener('storage', (e) => { if (e.key === null) cleared(); else if (e.key === WHOSE && e.newValue) moved(whose().now); });
  addEventListener(WIPED, afresh);
  addEventListener('pageshow', (e) => { if (!e.persisted) return; if (ended()) cleared(); else moved(whose().now); }); // brought back by the Back button: it heard nothing meanwhile
}

/** @param {string} handle */
const tagOf = async (handle) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mcsa-whose|' + handle.toLowerCase())))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
/** False if the browser refuses, or does not answer in time. @param {number} slot */
const wipeSlot = (slot) => Promise.race([
  Promise.all(PRIVATE_DBS.filter((n) => n !== 'mcsa-messages').map((n) => wipeDb(slotName(n, slot)))).then((r) => r.every(Boolean)),
  new Promise((ok) => setTimeout(ok, 3000, false))
]);

/** @param {string} tag @param {string | null} [mark] the marker when this was asked */
const isHere = (tag, mark = markNow()) => inTurn(WHOSE, async () => {
  if (mark !== null && markNow() !== mark) throw new Error('logged out'); // while it waited for its turn
  const w = whose();
  let now = w.men.indexOf(tag);
  if (now < 0) now = w.men.length < SLOTS ? w.men.length : -1;
  // more men than sets: the one who has been away longest makes room
  if (now < 0) for (const old of w.used.map((at, i) => ({ at, i })).sort((a, b) => a.at - b.at)) if (await wipeSlot(old.i)) { now = old.i; break; }
  if (now < 0) throw new Error('could not clear an old store');
  w.men[now] = tag; w.used[now] = Date.now();
  localStorage.setItem(WHOSE, JSON.stringify({ ...w, now }));
  life = phoneMark(); over = false; // from here a log-out can always be told, also before anything is kept
  if (bound === now) owner = tag;
  moved(now);
});
/** The server has said who is signed in on this phone. What was written here before anybody signed in goes to the first man who does.
 *  @param {string} handle @param {string} [asked] lifeNow() from before the question went */
export const belongsTo = async (handle, asked) => {
  const tag = await tagOf(handle);
  if ((asked !== undefined && asked !== lifeNow()) || (ended() && location.pathname !== '/')) throw new Error('logged out');
  if (ended()) { bound = null; owner = undefined; }
  await isHere(tag);
};
/** nobody has been named on this phone since these stores were made one set per man */
export const nobodyYet = () => !whose().men.length;
/** he has just signed in and this is the first store opened since */
async function named() {
  const tag = new RegExp(`(?:^|; )${NAMED}=([0-9a-f]{16})(?:;|$)`).exec(document.cookie)?.[1];
  if (!tag) return;
  if (whose().men[whose().now] !== tag) await isHere(tag);
  document.cookie = `${NAMED}=; path=/; max-age=0; secure; samesite=strict`;
}
/** His stores go, and nobody else's. True when he is the man here now, so the whole phone may be cleared instead. @param {string} handle */
export const forgetMan = async (handle) => {
  const tag = await tagOf(handle), w = whose(), slot = w.men.indexOf(tag);
  if (!w.men.length || slot === w.now) return true;
  if (slot >= 0) await inTurn(WHOSE, () => wipeSlot(slot));
  return false;
};

/** @typedef {{ iv: Uint8Array<ArrayBuffer>, ct: Uint8Array<ArrayBuffer> }} Sealed */

/**
 * One encrypted store of JSON records.
 * @param {string} name one of PRIVATE_DBS
 */
export function privateStore(name) {
  if (!PRIVATE_DBS.includes(name)) throw new Error('unknown private store: ' + name);
  const mine = name !== 'mcsa-messages'; // that one has its own gate

  // Only keeping something may make the store (`make`): a page that was still looking when he logged out must not bring it
  // back, empty, just after the wipe. Without it, no store is null.
  /** A browser may never answer an open (Safari has done this after a reload): ask once more, then say so, so a page shows
   *  "can't open" and never waits for ever. Nothing has been written at this point. @param {boolean} make @returns {Promise<IDBDatabase | null>} */
  const rawOpen = async (make) => {
    // F116: a look (`make` false) does not open a store the browser says is not there. The open below gives a new store up
    // again, and here that leaves nothing in Chromium, Safari and Firefox; yet Firefox in CI twice listed an empty
    // "mcsa-messages" / "mcsa-week" (version 1, no stores) after log-out, and a look is the only thing that can make one.
    // Where the browser cannot list its stores, the look opens as before.
    if (!make) {
      try { if (typeof indexedDB.databases === 'function' && !(await indexedDB.databases()).some((d) => d.name === here(name))) return null; }
      catch { /* cannot list: open and give it up, as before */ }
    }
    try { return await openOnce(make); }
    catch (e) { if (!(e instanceof Error) || e.message !== 'no answer') throw e; return openOnce(make); }
  };
  /** @param {boolean} make @param {number} [tries] how often an empty store was cleared for this open @returns {Promise<IDBDatabase | null>} */
  const openOnce = (make, tries = 0) => new Promise((resolve, reject) => {
    const req = indexedDB.open(here(name), 1);
    let late = false, none = false;
    const timer = setTimeout(() => { late = true; reject(new Error('no answer')); }, OPEN_MS);
    req.onupgradeneeded = () => {
      if (!make) { none = true; req.transaction?.abort(); return; } // the browser then keeps nothing
      req.result.createObjectStore(RECORDS, { keyPath: 'id', autoIncrement: true });
      req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      if (late) { req.result.close(); return; } // nobody is waiting for this one any more
      // F133: a store with no tables is nobody's: a real one gets its tables in the step that makes it. Firefox has left such a
      // one after log-out; kept, it could never be read or written again. It goes: a look then finds nothing, a keep makes a whole one.
      if (!req.result.objectStoreNames.contains(RECORDS)) {
        req.result.close();
        // F198: then look once more, for a look too: another tab may have put a whole one there meanwhile, with his words in it
        void clearEmpty().then(() => { if (tries < 4) resolve(openOnce(make, tries + 1)); // a tab that only looks can leave another empty one just then
           else if (make) reject(new Error('could not clear an empty store')); else resolve(null); });
        return;
      }
      req.result.onversionchange = () => req.result.close(); // never block a wipe
      resolve(req.result);
    };
    req.onerror = () => { clearTimeout(timer); if (none) void dropEmpty().then(() => resolve(null)); else reject(req.error); };
  });
  /** F125: a look that found no store gave the new one up (abort above). Chromium and Safari then keep nothing; Firefox can
   *  keep an empty version 1 with no tables, which a log-out check then finds "still there". So look once more: a store
   *  with no tables is nobody's (a real one gets its tables in the same step it is made), and it is deleted. One with tables
   *  was made by another tab meanwhile and is left alone. Never throws. @returns {Promise<void>} */
  const dropEmpty = () => new Promise((resolve) => {
    try {
      // F133: where the browser can list its stores, one that is not listed is not opened (the open would make it, and a page
      // that is leaving, as at log-out, might never get to delete it again)
      if (typeof indexedDB.databases === 'function') {
        void indexedDB.databases().then((all) => { if (!all.some((d) => d.name === here(name))) resolve(); else void clearEmpty().then(resolve); }, () => clearEmpty().then(resolve));
        return;
      }
      void clearEmpty().then(resolve);
    } catch { resolve(); }
  });
  /** F198: one tab at a time, and each looks again when its turn comes: two tabs that both found the empty one must not both delete, or the
   *  second takes away the whole one the first has just made (it closed that tab's store in the middle of a save). @returns {Promise<void>} */
  const clearEmpty = () => inTurn('mcsa-repair|' + here(name), wipeIfEmpty);
  /** @returns {Promise<void>} */
  const wipeIfEmpty = () => new Promise((resolve) => {
    try {
      const r = indexedDB.open(here(name));
      const t = setTimeout(() => resolve(), OPEN_MS);
      r.onerror = () => { clearTimeout(t); resolve(); };
      r.onsuccess = () => {
        const db = r.result, empty = !db.objectStoreNames.length;
        db.close();
        if (!empty) { clearTimeout(t); resolve(); return; }
        const d = indexedDB.deleteDatabase(here(name));
        d.onsuccess = d.onerror = () => { clearTimeout(t); resolve(); };
      };
    } catch { resolve(); }
  });

  /** Open; first delete it if it was left from before a log-out (its marker changed). @param {boolean} make @returns {Promise<IDBDatabase | null>} */
  async function open(make) {
    if (mine && ended()) { if (make) throw new Error('logged out'); return null; } // F156
    if (mine) await named();
    let db = await rawOpen(make);
    if (!db) return null; // nothing here, and a visit leaves nothing on the phone, the marker included
    if (mine && life === null && !over) life = phoneMark();
    const mark = phoneMark(); // null when storage is blocked: no marker check is possible (nor any log-out wipe of it)
    try {
      const stored = await done(db.transaction(KEYS).objectStore(KEYS).get('mark'));
      // a different marker means localStorage was wiped (log-out) since this store was made: delete it first.
      // (L430 review: two tabs opening at once share one marker, so the second never wipes the first's records.)
      if (mark && stored && stored !== mark) {
        db.close();
        if (!(await wipeDb(db.name))) throw new Error('could not clear an old store');
        db = await rawOpen(make);
        if (!db) return null;
      }
      if (mark) {
        try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).add(mark, 'mark')); } catch { /* already there */ }
      }
      return db;
    } catch (e) {
      db?.close();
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

  /** F156: what this page opened after the log-out goes if it holds nothing. @param {IDBDatabase} db */
  const leave = async (db) => { if (!(await done(db.transaction(RECORDS).objectStore(RECORDS).count()))) { db.close(); await wipeDb(db.name); } };

  return {
    /** Keep a new record, encrypted. @param {unknown} value @returns {Promise<number>} its id */
    async add(value) {
      const db = /** @type {IDBDatabase} */ (await open(true));
      try {
        const sealed = await seal(await key(db), value);
        if (mine && ended()) { await leave(db); throw new Error('logged out'); }
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        const id = /** @type {number} */ (await done(tx.objectStore(RECORDS).add(sealed)));
        await safe;
        // the log-out came while this was written: it goes again, and only it (another man may be here already)
        if (mine && ended()) { await done(db.transaction(RECORDS, 'readwrite').objectStore(RECORDS).delete(id)); await leave(db); throw new Error('logged out'); }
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
      const db = await open(false);
      if (!db) throw new Error('gone');
      try {
        const k = await key(db);
        /** @type {({ id: number } & Sealed) | undefined} */
        const row = await done(db.transaction(RECORDS).objectStore(RECORDS).get(id));
        if (!row) throw new Error('gone');
        const current = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv }, k, row.ct)));
        const sealed = await seal(k, change(current));
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        const os = tx.objectStore(RECORDS);
        if (!(await done(os.getKey(id))) || (mine && ended())) throw new Error('gone');
        await done(os.put({ id, ...sealed }));
        await safe;
      } finally { db.close(); }
    },
    /** Every record, decrypted on the phone; one that cannot be opened is skipped and counted. @returns {Promise<{ records: { id: number, value: Record<string, unknown> }[], unreadable: number }>} */
    async list() {
      const db = await open(false);
      if (!db) return { records: [], unreadable: 0 };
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
      const db = await open(false);
      if (!db) return;
      try {
        const tx = db.transaction(RECORDS, 'readwrite'), safe = kept(tx);
        await done(tx.objectStore(RECORDS).delete(id));
        await safe;
      } finally { db.close(); }
    },
    /** delete this whole store @returns {Promise<boolean>} */
    wipe: async () => (mine && ended() ? false : wipeDb(here(name)))
  };
}
