import type { Page } from '@playwright/test';

/**
 * L792: which of a private store's places (its plain name, and ~1 to ~5) are still on this phone, asked of the stores themselves.
 * A browser lists a store until its delete has finished, so the list cannot tell "being deleted" from "left behind" (F206).
 * An open waits for that delete: then it either has to make the store (it was gone; given up again), or finds one (left behind).
 * Each one found says what is in it. One is let off: in Firefox a store that a page left still opening is emptied, not deleted
 * (private-wipe.js, L795), so a place with the app's own "emptied" mark and nothing else at all is not left behind.
 * F276, until it is in: the queue alone may also have a new unused key beside the mark. Ask at the end of a test, or where the page has left: a look may leave an empty shell.
 */
export const left = (page: Page, name: string) => page.evaluate(async (n) => {
  const out: string[] = [];
  for (const db of [n, ...[1, 2, 3, 4, 5].map((i) => `${n}~${i}`)]) {
    const found = await new Promise<string | null>((done) => {
      let made = false;
      const r = indexedDB.open(db);
      r.onupgradeneeded = (e) => { made = e.oldVersion === 0; if (made) r.transaction!.abort(); };
      r.onerror = () => done(made ? null : `${db}: could not be opened`);
      r.onsuccess = () => {
        const d = r.result, names = [...d.objectStoreNames];
        if (!names.length) { d.close(); done(`${db}: empty, no tables`); return; }
        const tx = d.transaction(names), rows: string[] = [], keys: string[] = [];
        for (const t of names) { const c = tx.objectStore(t).getAllKeys(); c.onsuccess = () => { rows.push(`${t} ${c.result.length}`); for (const k of c.result) keys.push(`${t}/${k}`); }; }
        tx.oncomplete = () => {
          d.close();
          const emptied = keys.includes('keys/emptied') && keys.every((k) => k === 'keys/emptied' || (n === 'mcsa-queue' && k === 'keys/k'));
          done(emptied ? null : `${db}: ${rows.join(', ')}`);
        };
      };
    });
    if (found) out.push(found);
  }
  return out;
}, name);
