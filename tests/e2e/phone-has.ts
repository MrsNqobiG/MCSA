import { expect, type Page } from '@playwright/test';

/** What this phone keeps in "mcsa-messages": each record's kind and whose it is, opened with the phone's own key. A store that is not there is not made. */
export const phoneHas = (page: Page): Promise<{ kind: string; who: string }[]> => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-messages')) return [];
  const db = await new Promise<IDBDatabase | null>((ok, no) => {
    const r = indexedDB.open('mcsa-messages'); let none = false;
    r.onupgradeneeded = () => { none = true; r.transaction!.abort(); }; r.onsuccess = () => ok(r.result); r.onerror = () => (none ? ok(null) : no(r.error));
  });
  if (!db) return [];
  try {
    const all = <T>(q: IDBRequest<T>) => new Promise<T>((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    if (!db.objectStoreNames.contains('entries')) return [];
    const key: CryptoKey | undefined = await all(db.transaction('keys').objectStore('keys').get('k')), out: { kind: string; who: string }[] = [];
    if (key) for (const r of await all(db.transaction('entries').objectStore('entries').getAll())) {
      const v = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, key, r.ct)));
      out.push({ kind: v.kind, who: v.who });
    }
    return out;
  } finally { db.close(); }
});

/** A slow phone: working out whose it is takes `ms`. `naming` says how many of those are still going on. Before the page is opened. */
export const slowNaming = (page: Page, ms: number) => page.addInitScript((wait) => {
  const real = crypto.subtle.digest.bind(crypto.subtle), w = window as unknown as { naming: number }; w.naming = 0;
  crypto.subtle.digest = async (...a: Parameters<typeof real>) => { w.naming++; try { await new Promise((ok) => setTimeout(ok, wait)); return await real(...a); } finally { w.naming--; } };
}, ms);
export const naming = (page: Page) => page.evaluate(() => (window as unknown as { naming: number }).naming);
/** L888: the first Home on a phone, until it keeps things for him: his own copy of Home is on it. "Network quiet" can come before that on a slow
 *  machine (F80, F83). It was the answer to a second "who is here?" (/api/dm/receipts), which the app no longer needs to ask since F287.
 *  30 seconds, as that wait had the whole test's time: CI's Firefox can be slow. */
export async function homeThatKnowsHim(page: Page) {
  const { handle } = await (await page.request.get('/api/me')).json(); expect(handle).toBeTruthy();
  await page.goto('/?screen=home');
  await expect.poll(() => phoneHas(page), { timeout: 30_000 }).toContainEqual({ kind: 'posts', who: handle });
}
/** … only until the server has said who he is: a slow phone is still working out whose it is */
export async function homeStillNaming(page: Page) {
  const named = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/me' && r.ok());
  await page.goto('/?screen=home'); await named;
}
