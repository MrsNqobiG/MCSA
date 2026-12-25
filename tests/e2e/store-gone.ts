import type { Page } from '@playwright/test';

/** Is a private store really gone from the phone? F206: a browser lists a store until its delete has finished, so a list can still name one
 *  that is on its way out. The open itself is asked: it waits for a delete, and then it either had to make the store (the old one is gone,
 *  and the new one is given up), or it found one (left behind: that is not "gone", empty or not). Its last wait is the test's own limit. */
export const storeGone = (page: Page, name: string) => page.evaluate((n) => new Promise<string>((done) => {
  let made = false; const r = indexedDB.open(n);
  r.onupgradeneeded = (e) => { made = e.oldVersion === 0; if (made) r.transaction!.abort(); };
  r.onerror = () => done(made ? 'gone' : 'could not be opened');
  r.onsuccess = () => { const names = [...r.result.objectStoreNames]; r.result.close(); done(`left behind: version ${r.result.version}, ${names.join() || 'no stores'}`); };
}), name);
