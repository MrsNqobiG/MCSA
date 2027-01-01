// Deleting the private stores (private-store.js), on its own so the home page, which only wipes at log-out, stays small.
import { leavePage } from './leave-page.js';
/** every private store on this phone */
export const PRIVATE_DBS = Object.freeze(['mcsa-journal', 'mcsa-goals', 'mcsa-courses', 'mcsa-growth', 'mcsa-messages', 'mcsa-week']);

/** F37: up to this many men can sign in on one phone and each keep his own stores; `slot` 0 has the plain name */
export const SLOTS = 5;
/** @param {string} name @param {number} slot */
export const slotName = (name, slot) => (slot ? `${name}~${slot}` : name);

/**
 * Firefox: a store that was still being opened when its page went away stays open to that dead page until Firefox tidies up (seen: 5 s to
 * over 40 s, or when the tab closes). A delete then waits, and everything after it waits behind the delete; a new open works at once. So
 * each page writes down, for this tab, what it left unanswered, and such a store is emptied, its key too, instead of deleted.
 * L1092: he may log out in another tab, so it is written down for the whole phone too: one key for each store, so two tabs never lose each
 * other's. A store's name and nothing else; they go when a clearing is over.
 */
const LEFT_OPEN = 'mcsa.leftopen.v1', HALF = 'mcsa.half.';
/** @type {Map<string, number>} */
const unanswered = new Map();
/** @type {Set<string>} */
let stuck = new Set();
if (typeof window !== 'undefined' && navigator.userAgent.includes('Firefox/')) {
  try { stuck = new Set(JSON.parse(sessionStorage.getItem(LEFT_OPEN) ?? '[]')); } catch { /* storage is blocked, or unreadable */ }
  addEventListener('pagehide', () => {
    try { if (unanswered.size) sessionStorage.setItem(LEFT_OPEN, JSON.stringify([...new Set([...stuck, ...unanswered.keys()])])); } catch { /* storage is blocked */ }
    try { for (const n of unanswered.keys()) localStorage.setItem(HALF + n, '1'); } catch { /* full or blocked: only this tab knows */ }
  });
}
/** some tab left it half open @param {string} name */
const halfOpen = (name) => { try { return stuck.has(name) || !!localStorage.getItem(HALF + name); } catch { return stuck.has(name); } };
/** Every open of a store goes through here. @param {string} name @param {IDBOpenDBRequest} req */
export function opening(name, req) {
  unanswered.set(name, (unanswered.get(name) ?? 0) + 1);
  const answered = () => { const n = (unanswered.get(name) ?? 1) - 1; if (n) unanswered.set(name, n); else unanswered.delete(name); };
  try { req.addEventListener('success', answered); req.addEventListener('error', answered); } catch { /* a browser that hands back nothing to listen to: it stays unanswered */ }
  return req;
}
/** Every store keeps its keys in a table of this name. Emptying writes this mark there: another tab may still hold the store open, which a
 *  delete would have ended, so what it writes is only kept if the mark is the one it opened with (openedAt, unchanged). */
const KEYS = 'keys', EMPTIED = 'emptied';
/** @param {IDBTransaction} tx @returns {Promise<unknown>} */
const markIn = (tx) => new Promise((resolve, reject) => { const r = tx.objectStore(KEYS).get(EMPTIED); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
/** @param {IDBDatabase} db */
export const openedAt = (db) => markIn(db.transaction(KEYS));
/** In the same step as the write: throws, and nothing is written, if the store was emptied since. @param {IDBTransaction} tx @param {unknown} was */
export async function unchanged(tx, was) { if ((await markIn(tx)) !== was) throw new Error('emptied meanwhile'); }
/** Everything in it goes, in one step; the empty store stays, and one that is not there is not made. One with no tables holds nothing. @param {string} name @returns {Promise<boolean>} */
async function emptyDb(name) {
  try { if (typeof indexedDB.databases === 'function' && !(await indexedDB.databases()).some((d) => d.name === name)) return true; } catch { /* it can't list them */ }
  return new Promise((resolve) => {
    // whatever happens there is an answer: without one the lock would stay held
    try {
      const req = opening(name, indexedDB.open(name));
      let none = false;
      req.onupgradeneeded = () => { none = true; req.transaction?.abort(); };
      req.onerror = () => resolve(none);
      req.onsuccess = () => {
        const db = req.result, end = (/** @type {boolean} */ ok) => { db.close(); resolve(ok); };
        try {
          const all = [...db.objectStoreNames];
          if (!all.length) { end(true); return; }
          const tx = db.transaction(all, 'readwrite');
          tx.oncomplete = () => end(true); tx.onabort = () => end(false);
          for (const s of all) tx.objectStore(s).clear();
          if (all.includes(KEYS)) tx.objectStore(KEYS).put(crypto.randomUUID(), EMPTIED);
        } catch { end(false); }
      };
    } catch { resolve(false); }
  });
}
/** A store with no tables can keep nothing, so it is really deleted, also when it was left open; not waited for longer than `ms`.
 *  A delete that is done proves that nobody holds it any more. @param {string} name @param {number} ms @returns {Promise<boolean>} */
export const dropWhole = (name, ms) => new Promise((resolve) => {
  try {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => { stuck.delete(name); try { localStorage.removeItem(HALF + name); sessionStorage.setItem(LEFT_OPEN, JSON.stringify([...stuck])); } catch { /* storage is blocked */ } resolve(true); };
    req.onerror = () => resolve(false);
  } catch { resolve(false); }
  setTimeout(resolve, ms, false);
});

/**
 * Delete one store and its key. true once it is really gone (or there was none); false if the browser refused. A delete
 * another tab blocks is waited for (that tab closes its connection: onversionchange below).
 * @param {string} name @returns {Promise<boolean>}
 */
export function wipeDb(name) {
  return new Promise((resolve) => {
    try {
      if (halfOpen(name)) { resolve(emptyDb(name)); return; }
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}

/** One change at a time, across this phone's tabs where the browser can. @type {Map<string, Promise<unknown>>} */
const lines = new Map();
/** @template T @param {string} name @param {() => Promise<T>} job @returns {Promise<T>} */
export function inTurn(name, job) {
  if (navigator.locks) return /** @type {Promise<T>} */ (navigator.locks.request(name, job));
  const next = (lines.get(name) ?? Promise.resolve()).then(job);
  lines.set(name, next.catch(() => {}));
  return next;
}

/**
 * L795: the stores that must go are written down BY NAME, one key each, and each is deleted once, always before anybody opens it again.
 * So a clearing that is still owed can never reach what a man keeps here after it began. The key's value says which clearing it was.
 */
const LEFT = 'mcsa.left.', OUT = 'mcsa.out.v1';
/** this clearing has begun: localStorage is done, and only the stores written down are left */
const BEGUN = 'mcsa.begun.v1';
export const QUEUE = 'mcsa-queue';
/** L826: where static/early-help.js keeps its note while the last man's queue is still being deleted. The name says nothing about what it is for. */
export const SPARE = 'mcsa-queue~1';
const MESSAGES = 'mcsa-messages';
/** one man's own stores @param {number} slot */
export const placeOf = (slot) => PRIVATE_DBS.filter((n) => n !== MESSAGES).map((n) => slotName(n, slot));
/** the last one is gone: the clearing is over */
const over = () => {
  if (!localStorage.getItem(BEGUN) || leftNames().length) return;
  const v = localStorage.getItem(OUT)?.replace('w', '');
  if (v) localStorage.setItem(OUT, v); else localStorage.removeItem(OUT);
  localStorage.removeItem(BEGUN);
  for (const k of Object.keys(localStorage)) if (k.startsWith(HALF)) localStorage.removeItem(k);
};
const leftNames = () => Object.keys(localStorage).filter((k) => k.startsWith(LEFT)).map((k) => k.slice(LEFT.length));
/** @param {string[]} names */
export const mustGo = (names) => { const id = crypto.randomUUID(); for (const n of names) localStorage.setItem(LEFT + n, id); };
/** @param {string} name */
const owedId = (name) => { try { return localStorage.getItem(LEFT + name); } catch { return null; } };
/** This page's delete of each store that has not finished yet. @type {Map<string, Promise<boolean>>} */
const going = new Map();
/**
 * True once nothing old is left in this store, so it may be opened. False if the phone has not deleted it in time: it stays shut.
 * The delete goes on meanwhile, and the lock is kept until it is over: whoever finds the store struck off knows no delete is still coming.
 * @param {string} name @param {number} [ms] @returns {Promise<boolean>}
 */
export async function settled(name, ms = 3000) {
  if (!owedId(name)) return true;
  let run = going.get(name);
  if (!run) {
    run = inTurn('mcsa-left:' + name, async () => {
      for (let id = owedId(name); id; id = owedId(name)) { // none: another page has done it; a new one: he logged out again meanwhile
        if (!(await wipeDb(name))) return false;
        if (owedId(name) === id) localStorage.removeItem(LEFT + name);
      }
      over();
      return true;
    }).catch(() => false).finally(() => going.delete(name));
    going.set(name, run);
  }
  return Promise.race([run, new Promise((/** @type {(ok: boolean) => void} */ ok) => setTimeout(ok, ms, false))]);
}
/** Delete what is still written down. Every page starts this as it opens; nothing waits for it. @returns {Promise<boolean>} */
export async function finishClearing() {
  try {
    const w = JSON.parse(localStorage.getItem(WHOSE) ?? 'null');
    if (Array.isArray(w?.gone) && w.gone.length) { mustGo(w.gone.flatMap(placeOf)); localStorage.setItem(WHOSE, JSON.stringify({ ...w, gone: [] })); } // from before L795: the places a log-out emptied
  } catch { /* unreadable, or storage is blocked */ }
  try { over(); return (await Promise.all(leftNames().map((n) => settled(n)))).every(Boolean); } catch { return false; }
}

/** F46: somebody on this phone turned on "Your week in check-ins", so a tap is worth loading week-store.js for. It says nothing about who. */
export const KEEPS_WEEK = 'mcsa.week.v1';
/** whose stores these are (private-store.js reads and writes it) */
export const WHOSE = 'mcsa.whose.v1';
/** set by the server as he signs in (/signin/next): the same short hash, so every way of signing in names him before a store is opened */
export const NAMED = 'mcsa_named';
/** F135: `now` may be SLOTS, a place of nobody's, after a log-out by a man who kept nothing here while every set was another man's.
 *  `marks`: for each place, the markers its man's stores were made under before somebody else logged out.
 *  @returns {{ now: number, men: string[], used: number[], out?: string, marks?: string[][] }} */
export function whose() {
  try {
    const w = JSON.parse(localStorage.getItem(WHOSE) ?? '');
    if (Array.isArray(w.men) && Array.isArray(w.used) && Number.isInteger(w.now) && w.now >= 0 && w.now <= SLOTS) return w;
  } catch { /* nobody yet, or storage is blocked */ }
  return { now: 0, men: [], used: [] };
}
export const cookieMan = () => new RegExp(`(?:^|; )${NAMED}=([0-9a-f]{16})(?:;|$)`).exec(document.cookie)?.[1];
/** Whose page this is: his hash ('': nobody has signed in yet, null: not known yet). One for the whole page, whichever store it opens. `left`: a log-out was heard here on Home, and nobody has come since (F285). @type {{ man: string | null, left: boolean }} */
export const thisPage = { man: null, left: false };
/** F280: written down as a page opens (+layout.svelte), not at its first word with a store: that word can be a save, long after he logged out in another tab. */
export const seenHere = () => { thisPage.man ??= cookieMan() ?? whose().men[whose().now] ?? ''; };
/** F320: this page again, for another man. Not reload(): Firefox then puts back what the man before him had typed in it */
export const startAgain = () => leavePage(() => location.replace(location.pathname + location.search)); // F902: every caller, so the page asks once
/** F299: one per handle and page, shared while it is still being worked out: a slow phone pays for it once, not at every look. In memory only.
 *  Who is here now is never kept with it; that is read from the phone each time (private-store.js notHim). @type {Map<string, Promise<string>>} */
const tags = new Map();
/** @param {string} handle */
const makeTag = async (handle) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mcsa-whose|' + handle)))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
/** a short hash per man, never his handle @param {string} handle @returns {Promise<string>} */
export function tagOf(handle) {
  const h = handle.toLowerCase(), had = tags.get(h);
  if (had) return had;
  const now = makeTag(h);
  tags.set(h, now); now.catch(() => tags.delete(h)); // one that failed is tried again
  return now;
}
/** this tab's own notes go; which stores a page left open stays, it names nobody */
const clearTab = () => { sessionStorage.clear(); if (stuck.size) sessionStorage.setItem(LEFT_OPEN, JSON.stringify([...stuck])); };
/** F135: he has asked to log out. Who is leaving is written down first, so the clearing below knows whose records go even if the app is
 *  closed in between. '' is a page opened with no signal: then the phone's own note
 *  of who is here says it. '' is kept only where the phone can't say either. A clearing begun earlier keeps its list; this one has not begun.
 *  @param {string} handle @param {string} named who his name cookie said he is, read before the log-out takes it away: a second try must not take him for the last man (F321)
 *  @returns {Promise<boolean>} false: this phone could not keep it (its storage is full or blocked) */
export async function leavingMan(handle, named) {
  let tag = handle ? await tagOf(handle).catch(() => '') : '';
  try {
    // a slow phone may not have written down yet whose records these are, and may still do so after this: who is leaving is kept all the same
    let w = null;
    try { w = JSON.parse(localStorage.getItem(WHOSE) ?? 'null'); } catch { /* unreadable: nobody's */ }
    tag ||= named || (w?.men?.[w.now] || '');
    localStorage.setItem(WHOSE, JSON.stringify({ now: 0, men: [], used: [], ...w, out: tag }));
    localStorage.removeItem(BEGUN); localStorage.setItem(OUT, 'ow');
    return JSON.parse(localStorage.getItem(WHOSE) ?? '{}').out === tag;
  } catch { return false; }
}
const MARK = 'mcsa.journal.mark.v1'; // private-store.js: which stores were made under this phone's present life
/** the marker as it is now: none is made. null: none, or storage is blocked */
export const markNow = () => { try { return localStorage.getItem(MARK); } catch { return null; } };
/** the marker, made if there is none: only for a man the server or his name cookie says is signed in, or who keeps something here. Read back, since another
 *  tab may just have made one. null: this phone is full, or blocks storage */
export const makeMark = () => { try { if (!localStorage.getItem(MARK)) localStorage.setItem(MARK, crypto.randomUUID()); } catch { /* none can be made */ } return markNow(); };
/** A full phone: what goes at every log-out anyway goes first, so there is room to write down whose stores must go. False: storage is blocked.
 *  @param {boolean} [everything] an account deletion: its own note (leave-check.ts) stays until the clearing is written down */
export function makeRoom(everything = false) {
  try { for (const k of Object.keys(localStorage)) if (!k.startsWith(LEFT) && !k.startsWith(HALF) && ![WHOSE, OUT, BEGUN, MARK, KEEPS_WEEK, ...(everything ? ['mcsa.leaving.v1'] : [])].includes(k)) localStorage.removeItem(k); return true; } catch { return false; }
}
/** the log-out this phone wrote down has not cleared anything yet: a clearing takes the leaving man off the list */
export const notCleared = () => { try { return typeof JSON.parse(localStorage.getItem(WHOSE) ?? 'null')?.out === 'string'; } catch { return false; } };
/** This log-out's clearing has begun, here or in another tab: his name is off the list, and what must go is written down. What an earlier man's clearing
 *  still has to delete is no proof: this man's name is then still on the list. That holds only if his name could be written down. On a phone too
 *  full for it, an earlier delete that is still waiting looks like his own clearing (F275's limits). A name that never got on the list, with
 *  nothing left to delete, is rightly no proof. */
export const clearingBegun = () => { try { return !notCleared() && (!!localStorage.getItem(BEGUN) || leftNames().length > 0); } catch { return false; } };
/**
 * The first step of a clearing, done once and in one go: localStorage is cleared, and what else must go is written down (above).
 * F135 (operator, 25 Dec 2026: "Clear only his"): where other men keep records on this phone, the list of whose is whose stays, with the
 * leaving man taken off it, and only his place and what is shared (the messages, the queue) go. A man this phone can't name wrote in the place
 * that is open now: that one goes. The whole phone only where nobody else keeps anything.
 * L795: a clearing left from an earlier visit is done the same way, unless it can't be told whose it is: then nothing of anybody's is deleted.
 * A log-out stopped for a request for a person ('s', MockupApp.svelte): once his sign-in is over (`ended`) or another man is here it is finished.
 * @param {boolean} [everything] an account deletion: the whole phone, whoever keeps things here @returns {boolean | null} true: this page began it now; null: this phone would not keep the list
 * @param {boolean} [ended] the server says nobody is signed in: his kept request stays, for him alone (offline-queue.js: another man's sign-in deletes it)
 */
export function beginClearing(everything = false, ended = false) {
  try {
    let owed = localStorage.getItem(OUT) ?? '';
    if (owed === 's' && cookieMan()) {
      let out; try { out = JSON.parse(localStorage.getItem(WHOSE) ?? 'null')?.out; } catch { /* unreadable */ }
      if (!out || out === cookieMan()) { localStorage.removeItem(OUT); owed = ''; } // he is back himself: it stays stopped
      else { owed = 'w'; localStorage.setItem(OUT, owed); ended = false; } // his is over, and somebody else is here
    }
    ended &&= owed === 's';
    if (ended) owed = 'w';
    if (!everything && (!owed.includes('w') || localStorage.getItem(BEGUN))) return false;
    let w = null;
    try { w = JSON.parse(localStorage.getItem(WHOSE) ?? 'null'); } catch { /* unreadable: nobody's */ }
    if (!(w && Array.isArray(w.men) && Array.isArray(w.used) && Number.isInteger(w.now) && w.now >= 0 && w.now <= SLOTS)) w = null;
    if (!everything && w && (typeof w.out !== 'string' || (!w.out && document.cookie.includes('mcsa_named=')))) { localStorage.setItem(BEGUN, '1'); if (ended) localStorage.setItem(OUT, owed); return false; } // whose? finishClearing crosses it off
    makeRoom(everything);
    let names = Array.from({ length: SLOTS + 1 }, (_, i) => placeOf(i)).flat(), back = null;
    const keep = [OUT, BEGUN];
    if (!everything && w && (w.out || w.men.some(Boolean))) {
      const men = w.men.slice(0, SLOTS).map((/** @type {unknown} */ m) => (typeof m === 'string' ? m : ''));
      let now = w.out ? men.indexOf(w.out) : w.now;
      if (now >= men.length) now = -1;
      if (now < 0) now = men.length < SLOTS ? men.push('') - 1 : SLOTS; // he kept nothing here: a place of nobody's
      else men[now] = '';
      if (men.some(Boolean)) {
        // the marker is renewed at every log-out, so the other men's sets are proved theirs by the markers they were made under
        const mark = localStorage.getItem(MARK);
        const marks = w.men.slice(0, SLOTS).map((/** @type {string} */ m, /** @type {number} */ i) => (m ? [...new Set([...(w.marks?.[i] ?? []), ...(mark ? [mark] : [])])] : []));
        // written down before the marker goes (the loop below): done again from the start, this step still knows the other men's sets as theirs
        localStorage.setItem(WHOSE, JSON.stringify({ ...w, marks }));
        back = JSON.stringify({ now, men, used: w.used.map((/** @type {number} */ at, /** @type {number} */ i) => (men[i] ? at : 0)), marks: marks.map((m, i) => (men[i] ? m : [])) }); names = placeOf(now); keep.push(KEEPS_WEEK);
      }
    }
    // the list first: if the app is closed half-way, this step is done again from the start and nothing has been forgotten
    mustGo([...names, MESSAGES, SPARE, ...(ended ? [] : [QUEUE])]);
    if (everything) localStorage.setItem(OUT, 'w');
    for (const k of Object.keys(localStorage)) if (!k.startsWith(LEFT) && !k.startsWith(HALF) && k !== WHOSE && !keep.includes(k)) localStorage.removeItem(k);
    if (back) localStorage.setItem(WHOSE, back); else localStorage.removeItem(WHOSE);
    localStorage.setItem(BEGUN, '1');
    if (ended && location.pathname === '/') { thisPage.man = null; dispatchEvent(new Event('mcsa:cleared')); } // F315: nobody's page from here: a later check must not take whoever is joining for the man who left. Only here: his journal, opened from this page before the answer, is still sent away (moved)
    if (ended) localStorage.setItem(OUT, 'w'); // last: closed before this, it is done again and his request still stays
    clearTab();
    return true;
  } catch { return null; }
}
/** The second step, for the man who is leaving now. True once everything is gone. @param {boolean | null} listed from beginClearing */
export async function clearRest(listed) {
  if (listed !== null) return finishClearing();
  // the list can't be kept (storage is blocked or full): the whole phone is cleared there and then, as before
  try { localStorage.clear(); clearTab(); } catch { /* storage is blocked */ }
  return (await Promise.all([...Array.from({ length: SLOTS + 1 }, (_, i) => placeOf(i)).flat(), MESSAGES, QUEUE, SPARE].map(wipeDb))).every(Boolean);
}

/** F131: more than one man has signed in on this phone and may keep things here (private-store.js keeps one set per man). An
 *  account deletion clears the whole phone (device storage policy), so he is told before he confirms. Never says who.
 *  (F135: a log-out clears only the leaving man's, and says nothing about anybody else.) */
export function otherMenHere() {
  try { const men = JSON.parse(localStorage.getItem(WHOSE) ?? '{}').men; return Array.isArray(men) && men.filter(Boolean).length > 1; } catch { return false; }
}

/** Do something to that week, if there is one; it never throws and nothing waits for it. @param {(m: typeof import('./week-store.js')) => unknown} job */
export async function toWeek(job) { try { if (localStorage.getItem(KEEPS_WEEK)) await job(await import('./week-store.js')); } catch { /* his check-in and his consent are safe without it */ } }
