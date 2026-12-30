import type { Page } from '@playwright/test';

/** everything in "mcsa-drafts" on this phone, opened with the phone's own key (what it is, and MCSA's no if there was one). A store that is not there is not made. */
const opened = (page: Page): Promise<{ job?: string; no?: string; list?: string }[]> => page.evaluate(async () => {
  const out: { job?: string; no?: string; list?: string }[] = [], ask = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  for (const { name } of await indexedDB.databases()) {
    if (!name?.startsWith('mcsa-drafts')) continue;
    const db = await ask(indexedDB.open(name));
    try {
      if (!db.objectStoreNames.contains('entries')) continue;
      const key: CryptoKey | undefined = await ask(db.transaction('keys').objectStore('keys').get('k'));
      if (key) for (const r of await ask(db.transaction('entries').objectStore('entries').getAll())) {
        out.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, key, r.ct))));
      }
    } finally { db.close(); }
  }
  return out;
});
/** F498: what waits to go */
export const waitsHere = async (page: Page) => (await opened(page)).flatMap((v) => (v.job ? [{ job: v.job, no: v.no }] : []));
/** F502: which lists are kept */
export const listsHere = async (page: Page) => (await opened(page)).flatMap((v) => (v.list ? [v.list] : []));
