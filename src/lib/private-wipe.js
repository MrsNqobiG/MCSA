// Deleting the private stores (private-store.js), on its own so the home page, which only wipes at log-out, stays small.
import { WHOSE, earlierMans, owe, owes } from './log-out-owed.js';
/** every private store on this phone, for wipeAllPrivate */
export const PRIVATE_DBS = Object.freeze(['mcsa-journal', 'mcsa-goals', 'mcsa-courses', 'mcsa-growth', 'mcsa-messages', 'mcsa-week']);

/** F37: up to this many men can sign in on one phone and each keep his own stores; `slot` 0 has the plain name */
export const SLOTS = 5;
/** @param {string} name @param {number} slot */
export const slotName = (name, slot) => (slot ? `${name}~${slot}` : name);

/**
 * Delete one store and its key. true once it is really gone (or there was none); false if the browser refused. A delete
 * another tab blocks is waited for (that tab closes its connection: onversionchange below).
 * @param {string} name @returns {Promise<boolean>}
 */
export function wipeDb(name) {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(name);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}

/** Account deletion, and a log-out where nobody else keeps anything here: every private store (place SLOTS is nobody's, F135). @returns {Promise<boolean>} true if all are gone */
export async function wipeAllPrivate() {
  const r = await Promise.all(PRIVATE_DBS.flatMap((name) => Array.from({ length: SLOTS + 1 }, (_, i) => wipeDb(slotName(name, i)))));
  return r.every(Boolean);
}

/** F46: somebody on this phone turned on "Your week in check-ins", so a tap is worth loading week-store.js for. It says nothing about who. */
export const KEEPS_WEEK = 'mcsa.week.v1';
export { WHOSE };
/** a short hash per man, never his handle @param {string} handle */
export const tagOf = async (handle) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mcsa-whose|' + handle.toLowerCase())))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
/** One man's set of stores, and the messages store (it only ever holds the man here now). False if the browser refuses. @param {number} slot */
const wipePlace = async (slot) => (await Promise.all(PRIVATE_DBS.map((n) => wipeDb(n === 'mcsa-messages' ? n : slotName(n, slot))))).every(Boolean);
/** @param {(w: { out?: string, gone?: number[] }) => void} change */
const note = (change) => { try { const w = JSON.parse(localStorage.getItem(WHOSE) ?? 'null'); if (w) { change(w); localStorage.setItem(WHOSE, JSON.stringify(w)); } } catch { /* storage is blocked: the whole phone is cleared instead */ } };
/** F135: he has asked to log out. Who is leaving is written down first, so the clearing below knows whose records go even if the app is closed in between. @param {string} handle */
export async function leavingMan(handle) { note((w) => { delete w.out; delete w.begun; }); if (!handle) return; try { const tag = await tagOf(handle); note((w) => { w.out = tag; }); } catch { /* not known: the whole phone is cleared, as before */ } }
/**
 * F135 (operator, 25 Dec 2026: "Clear only his"). Log-out clears everything in localStorage, as before, but where other men keep
 * records on this phone it keeps the list of whose is whose, with the leaving man taken off it. His place becomes nobody's and is
 * marked `gone` until its delete is known to have finished (private-store.js deletes a `gone` place before opening anything in it).
 * Whenever it cannot tell who is leaving, it keeps nothing: the whole phone is cleared, as before.
 * `begun` (L794): the clearing of a man who has left; it is his alone, whoever signs in before it has ended.
 * @param {boolean} keepOthers false for an account deletion @returns {number | null} the place to clear, or null for the whole phone
 */
export function clearLocal(keepOthers) {
  let slot = null, back = null, week = null;
  try {
    const w = keepOthers ? JSON.parse(localStorage.getItem(WHOSE) ?? 'null') : null;
    if (w && Array.isArray(w.men) && Array.isArray(w.used) && Number.isInteger(w.now) && w.now >= 0 && w.now <= SLOTS) {
      const men = w.men.slice(0, SLOTS).map((/** @type {unknown} */ m) => (typeof m === 'string' ? m : ''));
      // a log-out begun earlier and not finished left his place nobody's: the same place is cleared again
      let now = typeof w.out === 'string' ? men.indexOf(w.out) : !men[w.now] ? w.now : null;
      if (now !== null) {
        if (now < 0) now = men.length < SLOTS ? men.push('') - 1 : SLOTS; // he kept nothing here: a place of nobody's
        else if (now < SLOTS) men[now] = '';
        if (men.some(Boolean)) {
          slot = now; week = localStorage.getItem(KEEPS_WEEK);
          // the marker is renewed at every log-out, so the other men's sets are proved theirs by the markers they were made under
          const mark = localStorage.getItem('mcsa.journal.mark.v1');
          const marks = men.map((/** @type {string} */ m, /** @type {number} */ i) => (m ? [...new Set([...(w.marks?.[i] ?? []), ...(mark ? [mark] : [])])] : []));
          back = JSON.stringify({ begun: 1, now, men, used: w.used, marks, gone: [...new Set([...(Array.isArray(w.gone) ? w.gone : []), now])] });
        }
      }
    }
  } catch { /* unreadable: the whole phone */ }
  try { localStorage.clear(); sessionStorage.clear(); if (back) { localStorage.setItem(WHOSE, back); if (week) localStorage.setItem(KEEPS_WEEK, week); } }
  catch { slot = null; /* storage may be blocked */ }
  return slot;
}
/** The delete of that place has finished: it is no longer marked. @param {number} slot */
export const cleared = (slot) => note((w) => { w.gone = (Array.isArray(w.gone) ? w.gone : []).filter((g) => g !== slot); });
/** Log-out: his records, or every man's where that cannot be told apart. @param {number | null} slot from clearLocal */
export async function wipeAfter(slot) {
  if (slot === null) return wipeAllPrivate();
  const ok = await wipePlace(slot);
  if (ok) cleared(slot);
  return ok;
}
/**
 * L794: another man signed in before an earlier man's clearing had ended (earlierMans). Only the places that man left are deleted,
 * and his messages: that store is one for the phone, and opening it deletes what was kept before the last log-out. It used to
 * clear the whole phone again, the man who is here now included. Crossed off when it is done, now or later. Waits 3 s at most.
 */
export async function clearEarlier() {
  const clear = async () => {
    const w = JSON.parse(localStorage.getItem(WHOSE) ?? '{}'), left = (Array.isArray(w.gone) ? w.gone : []).filter((/** @type {number} */ s) => !w.men[s]);
    const gone = await Promise.all(left.map(async (/** @type {number} */ s) => {
      const ok = (await Promise.all(PRIVATE_DBS.filter((n) => n !== 'mcsa-messages').map((n) => wipeDb(slotName(n, s))))).every(Boolean);
      if (ok) cleared(s);
      return ok;
    }));
    await (await import('./private-store.js')).privateStore('mcsa-messages').list();
    if (gone.every(Boolean) && earlierMans()) owe(owes('o') ? 'o' : ''); // not if he has asked to log out himself meanwhile
  };
  await Promise.race([clear().catch(() => { /* still owed: the next page tries again */ }), new Promise((r) => setTimeout(r, 3000))]);
}

/** F131: more than one man has signed in on this phone and may keep things here (private-store.js keeps one set per man). An
 *  account deletion clears the whole phone (device storage policy), so he is told before he confirms. Never says who.
 *  (F135: a log-out clears only the leaving man's, and says nothing about anybody else.) */
export function otherMenHere() {
  try { const men = JSON.parse(localStorage.getItem(WHOSE) ?? '{}').men; return Array.isArray(men) && men.filter(Boolean).length > 1; } catch { return false; }
}

/** Do something to that week, if there is one; it never throws and nothing waits for it. @param {(m: typeof import('./week-store.js')) => unknown} job */
export async function toWeek(job) { try { if (localStorage.getItem(KEEPS_WEEK)) await job(await import('./week-store.js')); } catch { /* his check-in and his consent are safe without it */ } }
