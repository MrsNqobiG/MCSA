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
