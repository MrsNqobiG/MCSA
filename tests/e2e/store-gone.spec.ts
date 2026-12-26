import { test, expect, type Page } from '@playwright/test';
import { left } from './store-gone';

/** L792: the check itself. It must see what is left behind, and must not mistake a slow delete for it. */
const make = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
  const r = indexedDB.open('mcsa-week~1', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('entries', { autoIncrement: true });
  r.onsuccess = () => { const t = r.result.transaction('entries', 'readwrite'); t.objectStore('entries').add('x'); t.oncomplete = () => { r.result.close(); done(); }; };
}));

test('a store left behind is found, with what is in it; none is none', async ({ page }) => {
  await page.goto('/help');
  expect(await left(page, 'mcsa-week')).toEqual([]);
  await make(page);
  expect(await left(page, 'mcsa-week')).toEqual(['mcsa-week~1: entries 1']);
});

test('a delete that has not finished: the browser still lists the store, and the check waits and says it is gone', async ({ page, context }) => {
  await page.goto('/help'); await make(page);
  const other = await context.newPage(); await other.goto('/help');
  await other.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('mcsa-week~1'); r.onsuccess = () => { r.result.onversionchange = () => setTimeout(() => r.result.close(), 1500); done(); }; })); // it lets go late
  await page.evaluate(() => { indexedDB.deleteDatabase('mcsa-week~1'); });
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toContain('mcsa-week~1');
  expect(await left(page, 'mcsa-week')).toEqual([]);
});

test('a store the app emptied is not left behind; anything besides its mark is', async ({ page }) => {
  await page.goto('/help');
  const has = (name: string, keys: string[], entries = 0) => page.evaluate(([n, ks, e]) => new Promise<void>((done) => {
    const gone = indexedDB.deleteDatabase(n);
    gone.onsuccess = () => {
      const r = indexedDB.open(n, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('entries', { autoIncrement: true }); r.result.createObjectStore('keys'); };
      r.onsuccess = () => {
        const t = r.result.transaction(['entries', 'keys'], 'readwrite');
        for (let i = 0; i < e; i++) t.objectStore('entries').add('x');
        for (const k of ks) t.objectStore('keys').put('x', k);
        t.oncomplete = () => { r.result.close(); done(); };
      };
    };
  }), [name, keys, entries] as const);
  for (const [name, keys, entries, said] of [
    ['mcsa-week', ['emptied'], 0, []], // the mark alone
    ['mcsa-week', [], 0, ['mcsa-week: entries 0, keys 0']], // empty, but nobody emptied it
    ['mcsa-week', ['emptied'], 1, ['mcsa-week: entries 1, keys 1']], // something written after it
    ['mcsa-week', ['emptied', 'k'], 0, ['mcsa-week: entries 0, keys 2']], // a key beside it
    ['mcsa-week', ['k'], 0, ['mcsa-week: entries 0, keys 1']],
    ['mcsa-queue', ['emptied', 'k'], 0, []], // F276: the queue alone, until that is in
    ['mcsa-queue', ['k'], 0, ['mcsa-queue: entries 0, keys 1']],
    ['mcsa-queue', ['emptied', 'k'], 1, ['mcsa-queue: entries 1, keys 2']],
    ['mcsa-queue', ['emptied', 'other'], 0, ['mcsa-queue: entries 0, keys 2']]
  ] as [string, string[], number, string[]][]) {
    await has(name, keys, entries);
    expect(await left(page, name), `${name} ${keys} ${entries}`).toEqual(said);
  }
});
