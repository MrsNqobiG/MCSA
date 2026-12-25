import { expect, type Page } from '@playwright/test';

/** F123/F124: waits until the phone has written its "a man is signed in here" tag (offline-queue rememberSignedIn). The store
 *  existing is not enough: the tag is written a moment after the store is made. Reads only; never makes the store. */
export async function signedInNoted(page: Page) {
  await expect.poll(() => page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue')) return false;
    return new Promise<boolean>((done) => {
      const r = indexedDB.open('mcsa-queue');
      r.onupgradeneeded = () => { r.transaction?.abort(); };
      r.onerror = () => done(false);
      r.onsuccess = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('keys')) { db.close(); done(false); return; }
        const g = db.transaction('keys').objectStore('keys').get('hint');
        g.onsuccess = () => { db.close(); done(typeof g.result?.tag === 'string'); };
        g.onerror = () => { db.close(); done(false); };
      };
    });
  }), { timeout: 15_000 }).toBe(true);
}
