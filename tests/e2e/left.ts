import { expect, type Page } from '@playwright/test';

/**
 * The stores on this phone that may still hold something: what "gone after a log-out" means, in one place.
 * A log-out deletes a store. In Firefox one that was still being opened when its page went away can't be deleted yet, so the app empties it,
 * its key too, and writes its "emptied" mark (private-wipe.js, L795). Any test that leaves a page early can meet that, about 1 run in 25 to 70 (F276).
 * So, in Firefox only, a store is let off if it has that mark, nothing in any other table, and beside the mark nothing but what a later look can
 * add in a private store: a new unused key and this phone's random number. In the queue, nothing: whoever only looks makes no key there (F276). Emptying takes those out in the same step, so they are never his.
 * Each one says how much is in it and under which key names ("mcsa-journal: entries 1, keys 2 (k, mark)"), so a failure says what stayed (L881).
 * A store with a record, a note, a hint, no mark, or no tables is still named here. Everywhere else a store must really be gone.
 */
export const leftOf = (page: Page, which: RegExp = /./): Promise<string[]> => page.evaluate(async (like) => {
  const firefox = navigator.userAgent.includes('Firefox/'), left: string[] = [];
  for (const { name } of await indexedDB.databases()) {
    if (!name || !new RegExp(like).test(name)) continue;
    const rows: string[] = [];
    const inside = await new Promise<string[] | null>((ok, no) => {
      const r = indexedDB.open(name); // waits for a delete that is still going on; if it had to make the store, the old one is gone
      let gone = false;
      r.onupgradeneeded = () => { gone = true; r.transaction!.abort(); };
      r.onerror = () => (gone ? ok(null) : no(r.error));
      r.onsuccess = () => {
        const db = r.result, tables = [...db.objectStoreNames], found: string[] = [];
        if (!tables.length) { db.close(); ok([]); return; }
        const tx = db.transaction(tables);
        for (const t of tables) { const k = tx.objectStore(t).getAllKeys(); k.onsuccess = () => { const called = k.result.filter((x) => typeof x === 'string'); rows.push(`${t} ${k.result.length}${called.length ? ` (${called.join(', ')})` : ''}`); for (const x of k.result) found.push(`${t}/${x}`); }; }
        tx.oncomplete = () => { db.close(); ok(found); }; tx.onabort = () => { db.close(); no(tx.error); };
      };
    });
    if (inside === null) continue;
    const later = name.startsWith('mcsa-queue') ? [] : ['keys/k', 'keys/mark'];
    if (!firefox || !inside.includes('keys/emptied') || inside.some((x) => x !== 'keys/emptied' && !later.includes(x))) left.push(`${name}: ${rows.join(', ') || 'no tables'}`);
  }
  return left.sort();
}, which.source);

/** F324: Home opens the messages store by itself. A page left before that is answered truly leaves it opening and says so; Firefox then empties that
 *  store at the next log-out and doesn't wait for a delete. An open asked for after Home's own is answered after it. */
export const homeIsDone = async (page: Page) => {
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)), { timeout: 20_000 }).toContain('mcsa-messages');
  await page.evaluate(() => new Promise<void>((ok, no) => { const r = indexedDB.open('mcsa-messages'); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = () => no(r.error); }));
};
