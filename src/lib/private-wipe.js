// Deleting the private stores (private-store.js), on its own so the home page, which only wipes at log-out, stays small.
/** every private store on this phone, for wipeAllPrivate */
export const PRIVATE_DBS = Object.freeze(['mcsa-journal', 'mcsa-goals', 'mcsa-courses', 'mcsa-growth', 'mcsa-messages']);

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

/** Log-out and account deletion: every private store. @returns {Promise<boolean>} true if all are gone */
export async function wipeAllPrivate() {
  const r = await Promise.all(PRIVATE_DBS.map(wipeDb));
  return r.every(Boolean);
}
