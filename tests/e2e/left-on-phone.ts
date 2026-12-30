import type { Page } from '@playwright/test';

/** Everything this app keeps in the browser, read through a page of its own: the places in which `words` stand. Every store is opened, whatever
 *  its name, and saved pages too, so a store added later is looked at as well. Sealed rows can't be read: `rows` says how many there are. Makes nothing. */
export const leftOnPhone = (page: Page, words: string) => page.evaluate(async (w) => {
  const found: string[] = [], rows: string[] = [];
  for (const [n, s] of [['local', localStorage], ['session', sessionStorage]] as const) for (const k of Object.keys(s)) if ((s.getItem(k) ?? '').includes(w)) found.push(`${n} ${k}`);
  for (const { name } of await indexedDB.databases()) {
    const db = await new Promise<IDBDatabase | null>((ok) => { const q = indexedDB.open(name!); q.onupgradeneeded = () => q.transaction?.abort(); q.onerror = () => ok(null); q.onsuccess = () => ok(q.result); });
    for (const t of db ? Array.from(db.objectStoreNames) : []) {
      const all = await new Promise<unknown[]>((ok, no) => { const q = db!.transaction(t).objectStore(t).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
      if (all.length) rows.push(`${name} ${t} ${all.length}`);
      if (JSON.stringify(all).includes(w)) found.push(`${name} ${t}`);
    }
    db?.close();
  }
  for (const c of await caches.keys()) for (const r of await (await caches.open(c)).matchAll()) if (/html|json/.test(r.headers.get('content-type') ?? '') && (await r.text()).includes(w)) found.push(`saved page ${new URL(r.url).pathname}`);
  return { found, rows };
}, words);
