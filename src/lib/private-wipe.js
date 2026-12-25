// Deleting the private stores (private-store.js), on its own so the home page, which only wipes at log-out, stays small.
/** every private store on this phone, for wipeAllPrivate */
export const PRIVATE_DBS = Object.freeze(['mcsa-journal', 'mcsa-goals', 'mcsa-courses', 'mcsa-growth', 'mcsa-messages', 'mcsa-week', 'mcsa-drafts', 'mcsa-safety-plan']);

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

export const WIPED = 'mcsa-wiped';
/** Log-out and account deletion: every private store. @returns {Promise<boolean>} true if all are gone */
export async function wipeAllPrivate() {
  const r = await Promise.all(PRIVATE_DBS.flatMap((name) => Array.from({ length: SLOTS }, (_, i) => wipeDb(slotName(name, i)))));
  globalThis.dispatchEvent?.(new Event(WIPED)); // F156: a page that stays open after its own log-out starts again (private-store.js)
  return r.every(Boolean);
}

/** F131: more than one man has signed in on this phone and may keep things here (private-store.js keeps one set per man). A log-out
 *  or an account deletion clears the whole phone (device storage policy), so he is told before he confirms. Never says who. */
export function otherMenHere() {
  try { const men = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{}').men; return Array.isArray(men) && men.filter(Boolean).length > 1; } catch { return false; }
}

/** F46: somebody on this phone turned on "Your week in check-ins", so a tap is worth loading week-store.js for. It says nothing about who. */
export const KEEPS_WEEK = 'mcsa.week.v1';
/** Do something to that week, if there is one; it never throws and nothing waits for it. @param {(m: typeof import('./week-store.js')) => unknown} job */
export async function toWeek(job) { try { if (localStorage.getItem(KEEPS_WEEK)) await job(await import('./week-store.js')); } catch { /* his check-in and his consent are safe without it */ } }
