import type { Page } from '@playwright/test';

/** Is a private store really gone from the phone? F206: a browser lists a store until its delete has finished, so a list can still name one
 *  that is on its way out. The open itself is asked: it waits for a delete, and then it either had to make the store (the old one is gone,
 *  and the new one is given up), or it found one (left behind: that is not "gone", empty or not). Its last wait is the test's own limit.
 *  L842: in Firefox a store still being opened when its page left is emptied, not deleted (private-wipe.js, L795). With the app's own mark on
 *  it and nothing else in it but a new unused key, it counts as gone; anything more is named, by its key, never the words. */
export const storeGone = (page: Page, name: string) => page.evaluate((n) => new Promise<string>((done) => {
  let made = false; const r = indexedDB.open(n);
  r.onupgradeneeded = (e) => { made = e.oldVersion === 0; if (made) r.transaction!.abort(); };
  r.onerror = () => done(made ? 'gone' : 'could not be opened');
  r.onsuccess = () => {
    const d = r.result, names = [...d.objectStoreNames], inside: string[] = [];
    const end = () => { d.close(); done(inside.includes('keys/emptied') && inside.every((k) => k === 'keys/emptied' || k === 'keys/k') ? 'gone' : `left behind: version ${d.version}, ${names.join() || 'no stores'}; in it: ${inside.join(', ') || 'nothing'}`); };
    if (!names.length) { end(); return; }
    const t = d.transaction(names); t.oncomplete = end; t.onabort = end;
    for (const n of names) { const q = t.objectStore(n).getAllKeys(); q.onsuccess = () => { for (const k of q.result) inside.push(`${n}/${k}`); }; }
  };
}), name);
