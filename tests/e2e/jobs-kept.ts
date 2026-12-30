import type { Page } from '@playwright/test';

/** F498: what waits in "mcsa-drafts" on this phone, opened with the phone's own key (what it is, and MCSA's no if there was one). A store that is not there is not made. */
export const waitsHere = (page: Page): Promise<{ job: string; no?: string }[]> => page.evaluate(async () => {
  const out: { job: string; no?: string }[] = [], ask = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  for (const { name } of await indexedDB.databases()) {
    if (!name?.startsWith('mcsa-drafts')) continue;
    const db = await ask(indexedDB.open(name));
    try {
      if (!db.objectStoreNames.contains('entries')) continue;
      const key: CryptoKey | undefined = await ask(db.transaction('keys').objectStore('keys').get('k'));
      if (key) for (const r of await ask(db.transaction('entries').objectStore('entries').getAll())) {
        const v = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, key, r.ct))); if (v.job) out.push({ job: v.job, no: v.no });
      }
    } finally { db.close(); }
  }
  return out;
});
