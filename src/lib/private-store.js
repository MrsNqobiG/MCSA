/**
 * private-store.js — L430/L431, Better Man's private records kept ENCRYPTED on this phone (Better Me Journal spec §2 and
 * §4: "private, encrypted on the phone, works offline"; device storage policy, Gate 0.5). The same method as the offline
 * queue (offline-queue.js), in databases of its own so the crisis queue is never touched:
 *  - IndexedDB, each record AES-GCM encrypted under a NON-EXTRACTABLE WebCrypto key kept beside it;
 *  - nothing is ever sent: no network call in this file (tests/unit/journal.test.ts checks);
 *  - log-out and account deletion clear localStorage (MockupApp wipeDevice). A marker there ties each store to this
 *    phone's signed-in life: when the marker has changed (wiped) the store is deleted before anything is read, so the
 *    next person on a shared phone never sees it. private-wipe.js deletes the stores outright at log-out and account deletion (K4), each one once (L795).
 *  - F37: a session also ends by itself, and then nothing is cleared. So each man who signs in here has stores of his own: the
 *    next man never sees them, and the first finds his again when he is back. Until somebody else signs in, they stay with the last man.
 * What it is NOT: protection from someone holding the unlocked phone (any script on this origin can use the key). It
 * keeps his words unreadable in the browser's files, backups and the dev tools' storage view. That is the whole claim.
 */
import { leavePage } from './leave-page.js';
import { makeMark, markNow, NAMED, PRIVATE_DBS, SLOTS, WHOSE, cookieMan, dropWhole, finishClearing, inTurn, mustGo, openedAt, opening, placeOf, seenHere, settled, slotName, startAgain, tagOf, thisPage, whose, wipeDb, unchanged } from './private-wipe.js';
export { inTurn };

const OPEN_MS = 2500;
const RECORDS = 'entries';
const KEYS = 'keys';
const MARK = 'mcsa.journal.mark.v1'; // one marker for every private store (its name is kept from L430)

/** Resolves when the change is really on the phone: a full phone can accept the request and still fail to keep it. @param {IDBTransaction} tx @returns {Promise<void>} */
const kept = (tx) => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('not kept')); });

/** @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/** F37: whose stores these are: a short hash per man (never the handle), when he was last here, and who is here now. The messages store sorts its own (onlyFor). */
/** This page keeps to the stores it opened first: the record ids it holds mean nothing in another man's. @type {number | null} */
let bound = null;
/** @param {string} name */
const here = (name) => (name === 'mcsa-messages' ? name : slotName(name, bound ??= whose().now));
/** the phone's marker this page opened a store under; whose page it is: thisPage.man (private-wipe.js). @type {string | null} */
let under = null;
/** Is he still the man this page opened its stores for? The first man to sign in is: what was written before that is his. */
function still() {
  if (thisPage.left && !thisPage.man && location.pathname !== '/') return false; // F285: Home heard him log out and stayed; what he goes on to from there is still his page, not nobody's
  if (thisPage.man === null) return true;
  const w = whose(), now = cookieMan() ?? w.men[w.now] ?? ''; // he may have signed in and not be written down here yet: then his place is not known
  if ((bound !== null && (!cookieMan() || cookieMan() === w.men[w.now]) && w.now !== bound) || (thisPage.man && now !== thisPage.man)) return false;
  if (under) try { if (localStorage.getItem(MARK) !== under) return false; } catch { /* storage is blocked */ }
  thisPage.man = now; return true;
}
/** L795: he logged out in another tab, or another man is here now: what this page shows and holds is not for whoever is at the phone, so it goes. After a
 *  log-out it leaves for the first page; for another man it starts again as his. The app's own page keeps recovery codes and the help
 *  numbers up, so it is asked, and sees to itself. False: this page is still his. */
function moved() {
  if (still()) return false;
  const w = whose(), out = (() => { try { return !localStorage.getItem(MARK) || !(cookieMan() ?? w.men[w.now]); } catch { return false; } })();
  if (location.pathname === '/') { thisPage.man = under = bound = null; thisPage.left = out; if (out) dispatchEvent(new Event('mcsa:logged-out')); }
  else if (out) leavePage(() => location.replace('/')); else startAgain();
  return true;
}
if (typeof window !== 'undefined') {
  addEventListener('storage', (e) => { if (e.key === WHOSE || e.key === MARK || e.key === null) moved(); });
  addEventListener('mcsa:cleared', () => { under = bound = null; }); // F315: the app's page finished a log-out by itself (beginClearing)
  addEventListener('pageshow', (e) => { if (e.persisted) moved(); }); // brought back by the Back button: it heard nothing meanwhile
}

/** He is named at once, also while the phone is still deleting what was in his place: each store stays shut until its own old one is gone (open, below).
 *  @param {string} tag @param {() => boolean} stands asked when its turn comes: is he still the one to name? */
const isHere = (tag, stands) => inTurn(WHOSE, async () => {
  const w = whose(), was = w.now, nobodys = !w.men[was];
  if (w.men[was] !== tag && !stands()) throw new Error('logged out meanwhile'); // F281: while this waited its turn
  let now = w.men.indexOf(tag);
  // a new man takes the place nobody has (what was written here before anybody signed in goes to the first man who does), else a free one
  if (now < 0 && nobodys && was < SLOTS) now = was;
  if (now < 0) now = w.men.findIndex((m) => !m);
  if (now < 0 && w.men.length < SLOTS) now = w.men.length;
  // F135: a man who has his own place leaves nobody's place behind: what was written there signed out is not his to be given, nor the next man's
  if (nobodys && now !== was && w.men.some(Boolean)) mustGo(placeOf(was));
  // more men than sets: the one who has been away longest makes room
  if (now < 0) { now = w.used.map((at, i) => ({ at, i })).sort((a, b) => a.at - b.at)[0].i; mustGo(placeOf(now)); }
  if (w.men[now] !== tag && w.marks) w.marks[now] = []; // another man's place now: nothing made before is his
  w.men[now] = tag; w.used[now] = Date.now();
  localStorage.setItem(WHOSE, JSON.stringify({ ...w, now }));
  moved();
  void finishClearing();
});
/** The server has said who is signed in on this phone. What was written here before anybody signed in goes to the first man who does. @param {string} handle @param {() => boolean} stands F281: is that answer still true when its turn comes? */
export const belongsTo = async (handle, stands) => isHere(await tagOf(handle), stands);
/** F299: does the phone say that somebody else than him is here now? His sign-in ran out and another man has come in since, by whichever way.
 *  Where the phone names nobody it can't say so. @param {string} handle */
export const notHim = async (handle) => { const tag = await tagOf(handle), w = whose(), now = cookieMan() ?? w.men[w.now]; return now ? now !== tag : w.men.includes(tag); };
/** nobody has been named on this phone since these stores were made one set per man */
export const nobodyYet = () => !whose().men.length;
/** he has just signed in and this is the first store opened since */
async function named() {
  const tag = cookieMan();
  if (!tag) return;
  if (whose().men[whose().now] !== tag) await isHere(tag, () => cookieMan() === tag); // a log-out takes the cookie away first (log-out-owed.js owe)
  if (cookieMan() === tag) document.cookie = `${NAMED}=; path=/; max-age=0; secure; samesite=strict`;
}
/** His stores go, and nobody else's. True when he is the man here now, so the whole phone may be cleared instead. @param {string} handle */
export const forgetMan = async (handle) => {
  const tag = await tagOf(handle), w = whose(), slot = w.men.indexOf(tag);
  if (!w.men.length || slot === w.now) return true;
  if (slot >= 0) { mustGo(placeOf(slot)); await finishClearing(); }
  return false;
};

/** @typedef {{ iv: Uint8Array<ArrayBuffer>, ct: Uint8Array<ArrayBuffer> }} Sealed */

/**
 * One encrypted store of JSON records.
 * @param {string} name one of PRIVATE_DBS
 */
export function privateStore(name) {
  if (!PRIVATE_DBS.includes(name)) throw new Error('unknown private store: ' + name);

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
    const req = opening(here(name), indexedDB.open(here(name), 1));
    let late = false, none = false;
    const timer = setTimeout(() => { late = true; reject(new Error('no answer')); }, OPEN_MS);
    req.onupgradeneeded = () => {
      if (!make) { none = true; req.transaction?.abort(); return; } // the browser then keeps nothing
      const records = req.result.createObjectStore(RECORDS, { keyPath: 'id', autoIncrement: true });
      // F326: a store made anew goes on from a number no store here has had. From 1 again, a page still open would take his new record for its own old one, and delete it
      const from = Date.now(); records.add({ id: from }); records.delete(from);
      req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      if (late) { req.result.close(); return; } // nobody is waiting for this one any more
      // F133: a store with no tables is nobody's: a real one gets its tables in the step that makes it. Firefox has left such a
      // one after log-out; kept, it could never be read or written again. It goes: a look then finds nothing, a keep makes a whole one.
      if (!req.result.objectStoreNames.contains(RECORDS)) {
        req.result.close();
        // F198: then it is opened once more, by a look too: another tab may have put a whole one there meanwhile, with his words in it
        void clearEmpty().then((clear) => { if (clear && tries < 4) resolve(openOnce(make, tries + 1)); else if (make) reject(new Error('could not clear an empty store')); else resolve(null); }, reject);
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
        void indexedDB.databases().then((all) => { if (!all.some((d) => d.name === here(name))) resolve(); else void clearEmpty().then(() => resolve()); }, () => clearEmpty().then(() => resolve()));
        return;
      }
      void clearEmpty().then(() => resolve());
    } catch { resolve(); }
  });
  /** F198: one tab at a time, and each looks again when its turn comes: two tabs that both found the empty one must not both delete, or the second
   *  takes away the whole one the first has just made, with words in it that he was told are saved. L1405: a tab the phone has put to sleep may
   *  hold the turn, so nobody waits for it without end. False: not cleared in time. Never throws. @returns {Promise<boolean>} */
  const clearEmpty = () => Promise.race([inTurn('mcsa-repair|' + here(name), wipeIfEmpty).catch(() => false),
    new Promise((/** @type {(ok: boolean) => void} */ ok) => setTimeout(ok, 2 * OPEN_MS, false))]);
  /** Only in turn (above). True: no empty one is left here. @returns {Promise<boolean>} */
  const wipeIfEmpty = () => new Promise((resolve) => {
    try {
      const r = opening(here(name), indexedDB.open(here(name)));
      let over = false; // its turn is: an answer that comes later than this deletes nothing
      const t = setTimeout(() => { over = true; resolve(false); }, OPEN_MS);
      r.onerror = () => { clearTimeout(t); resolve(false); };
      r.onsuccess = () => {
        const db = r.result, empty = !db.objectStoreNames.length;
        clearTimeout(t); db.close();
        if (over) return;
        if (empty) void dropWhole(here(name), OPEN_MS).then(resolve); else resolve(true);
      };
    } catch { resolve(false); }
  });

  /** Open; first delete it if it was left from before a log-out (its marker changed). @param {boolean} make @returns {Promise<IDBDatabase | null>} */
  async function open(make) {
    let life = markNow();
    if (name !== 'mcsa-messages') { await named(); bound ??= whose().now; }
    if (thisPage.man === null) seenHere();
    if (location.pathname !== '/' && moved()) throw new Error('he is not here any more'); // L795: a page left open keeps nothing and makes no store after his log-out
    if (make) life ??= makeMark(); // F279: the first thing he ever keeps here needs a marker too, to compare below. Only after moved(), which takes a missing one for a log-out. A look makes none
    if (!(await settled(here(name)))) throw new Error('could not clear an old store'); // L795: what a log-out left goes before anything is read or kept
    let db = await rawOpen(make);
    if (!db) return null; // nothing here, and a visit leaves nothing on the phone, the marker included
    // F279: he logged out in another tab while this store was slow to open. The marker goes before any store does, so it is asked again
    // AFTER the store's own mark is read: still the same, then that mark is from before any clearing, and `unchanged` stops a later write.
    /** @param {IDBDatabase} d */
    const opened = async (d) => {
      marks.set(d, await openedAt(d));
      // a write with no marker: this phone had no room for one, or blocks it. If one can be made now, something made room, and a log-out does
      if (life ? markNow() !== life : make && makeMark()) throw new Error('logged out meanwhile');
    };
    try { await opened(db); } catch (e) { db.close(); throw e; }
    const mark = makeMark(); // null when storage is blocked: no marker check is possible (nor any log-out wipe of it)
    try {
      const stored = await done(db.transaction(KEYS).objectStore(KEYS).get('mark'));
      // a different marker means localStorage was wiped (log-out) since this store was made: delete it first.
      // (L430 review: two tabs opening at once share one marker, so the second never wipes the first's records.)
      // F135: a log-out renews the marker and keeps the other men's sets: one is still his when it was made under a marker that
      // log-out wrote down for his place. Anything else, a man's name on the place included, is left from before: it goes.
      const his = name !== 'mcsa-messages' && !!whose().marks?.[bound ?? whose().now]?.includes(stored);
      if (mark && stored && stored !== mark && !his) {
        db.close();
        if (!(await wipeDb(db.name))) throw new Error('could not clear an old store');
        db = await rawOpen(make);
        if (!db) return null;
        await opened(db);
      }
      if (mark) {
        const tx = db.transaction(KEYS, 'readwrite');
        await unchanged(tx, marks.get(db)); // F282: he logged out since: the old number does not go into the emptied store
        try { await done(tx.objectStore(KEYS).add(mark, 'mark')); } catch { /* already there */ }
      }
      under ??= mark;
      return db;
    } catch (e) {
      db?.close();
      throw e;
    }
  }

  /** the mark each open store had when it was opened: a write is kept only while it is the same @type {WeakMap<IDBDatabase, unknown>} */
  const marks = new WeakMap();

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
      const db = /** @type {IDBDatabase} */ (await open(true));
      try {
        const sealed = await seal(await key(db), value);
        const tx = db.transaction([RECORDS, KEYS], 'readwrite'), safe = kept(tx);
        await unchanged(tx, marks.get(db));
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
      const db = await open(false);
      if (!db) throw new Error('gone');
      try {
        const k = await key(db);
        /** @type {({ id: number } & Sealed) | undefined} */
        const row = await done(db.transaction(RECORDS).objectStore(RECORDS).get(id));
        if (!row) throw new Error('gone');
        const current = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv }, k, row.ct)));
        const sealed = await seal(k, change(current));
        const tx = db.transaction([RECORDS, KEYS], 'readwrite'), safe = kept(tx);
        await unchanged(tx, marks.get(db));
        const os = tx.objectStore(RECORDS);
        if (!(await done(os.getKey(id)))) throw new Error('gone');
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
    wipe: () => wipeDb(here(name))
  };
}
