// F123 (N6): one question, read-only: was a man signed in on this phone when the session check last answered?
// It reads the tag offline-queue.js keeps (rememberSignedIn), and nothing else. It is its own small file so that a page
// which only ASKS this is not counted as a page that keeps his words (tests/unit/saved-pages.test.ts), and does not
// load the queue. The three names below must stay the same as in offline-queue.js: tests/unit/was-signed-in.test.ts.
const DB = 'mcsa-queue';
const KEYS = 'keys';
const HINT = 'hint';

/** false when there is no tag, no queue on this phone, or storage is blocked. Never makes the store. @returns {Promise<boolean>} */
export async function wasSignedIn() {
  try {
    if (typeof indexedDB === 'undefined') return false;
    if (localStorage.getItem('mcsa.left.' + DB)) return false; // L795: a log-out is still deleting this store (private-wipe.js mustGo): it is the last man's
    const list = indexedDB.databases ? await indexedDB.databases().catch(() => null) : null;
    if (list && !list.some((d) => d.name === DB)) return false;
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(DB);
      req.onupgradeneeded = () => { req.transaction?.abort(); }; // not there: do not make it
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      const got = await new Promise((resolve, reject) => {
        const r = db.transaction(KEYS).objectStore(KEYS).get(HINT);
        r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
      });
      return typeof got?.tag === 'string' && got.tag.length > 0;
    } finally { db.close(); }
  } catch { return false; }
}
