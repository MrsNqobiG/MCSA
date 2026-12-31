import { expect, type Page } from '@playwright/test';

/**
 * L850: what a private store on this phone really holds, read with the phone's own key (it never leaves the page). A test that closes or
 * leaves a page waits for the record itself, not for a guessed time: the app writes a moment after he types, later on a slow machine.
 * A look never makes a store. [] when there is none, or one without its tables or its key yet (Firefox can show a half-made one); a real error is one.
 */
export const keptOnPhone = (page: Page, name: string) => page.evaluate(async (n) => {
  if (!(await indexedDB.databases()).some((d) => d.name === n)) return [];
  const db = await new Promise<IDBDatabase | null>((ok, no) => {
    const r = indexedDB.open(n); let none = false;
    r.onupgradeneeded = () => { none = true; r.transaction?.abort(); }; r.onsuccess = () => ok(r.result); r.onerror = () => (none ? ok(null) : no(r.error));
  });
  if (!db) return [];
  try {
    if (!['entries', 'keys'].every((t) => db.objectStoreNames.contains(t))) return [];
    const tx = db.transaction(['entries', 'keys']), ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const [key, rows] = await Promise.all([ask<CryptoKey | undefined>(tx.objectStore('keys').get('k')), ask<{ iv: BufferSource; ct: BufferSource }[]>(tx.objectStore('entries').getAll())]);
    if (!key) return [];
    const out: Record<string, unknown>[] = [];
    for (const r of rows) out.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, key, r.ct))));
    return out;
  } finally { db.close(); }
}, name);

/** The phone has written down that a man is signed in here (offline-queue.js, rememberSignedIn): it does so after the server has answered. */
export const hintKept = (page: Page) => expect.poll(() => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue')) return false;
  return new Promise<boolean>((ok) => {
    const r = indexedDB.open('mcsa-queue'); r.onupgradeneeded = () => r.transaction?.abort(); r.onerror = () => ok(false);
    r.onsuccess = () => { const g = r.result.transaction('keys').objectStore('keys').getKey('hint'); g.onsuccess = () => { r.result.close(); ok(g.result !== undefined); }; g.onerror = () => { r.result.close(); ok(false); }; };
  });
}), { timeout: 15_000 }).toBe(true);
