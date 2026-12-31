import { test, expect } from '@playwright/test';
import { leftOf } from './left';

/** The check the log-out tests rest on: it may let off nothing that could be his. Made-up stores, on a page with none of the app's code; no account. */
const made: Record<string, { row?: boolean; keys?: string[]; bare?: boolean }> = {
  'mcsa-a-record': { row: true, keys: ['emptied'] }, 'mcsa-queue': { keys: ['emptied', 'hint'] }, 'mcsa-queue~1': { keys: ['emptied', 'n'] }, 'mcsa-queue~2': { keys: ['emptied', 'k'] }, 'mcsa-no-mark': { keys: ['k'] }, 'mcsa-nothing': {}, 'mcsa-no-tables': { bare: true },
  'mcsa-written-after': { row: true, keys: ['emptied', 'k', 'mark'] }, 'mcsa-queue~3': { row: true, keys: ['emptied', 'k'] }, 'mcsa-queue~4': { keys: ['k'] }, 'mcsa-other-key': { keys: ['emptied', 'other'] },
  'mcsa-journal': { keys: ['emptied'] }, 'mcsa-goals~1': { keys: ['emptied', 'k', 'mark'] }
};
test('gone after a log-out: a store that could hold anything of his is named; an emptied one is let off in Firefox only', async ({ page, browserName }) => {
  await page.goto('/works-offline.html');
  await page.evaluate(async (all) => { for (const [name, has] of Object.entries(all)) await new Promise<void>((ok, no) => { const r = indexedDB.open(name); r.onerror = () => no(r.error); r.onsuccess = () => { r.result.close(); ok(); }; r.onupgradeneeded = () => { if (has.bare) return; const rows = r.result.createObjectStore('entries', { autoIncrement: true }), keys = r.result.createObjectStore('keys'); if (has.row) rows.add('made up'); for (const k of has.keys ?? []) keys.put('made up', k); }; }); }, made);
  const letOff = ['mcsa-goals~1: entries 0, keys 3 (emptied, k, mark)', 'mcsa-journal: entries 0, keys 1 (emptied)'];
  const named = ['mcsa-a-record: entries 1, keys 1 (emptied)', 'mcsa-no-mark: entries 0, keys 1 (k)', 'mcsa-no-tables: no tables', 'mcsa-nothing: entries 0, keys 0', 'mcsa-queue: entries 0, keys 2 (emptied, hint)', 'mcsa-queue~1: entries 0, keys 2 (emptied, n)', 'mcsa-queue~2: entries 0, keys 2 (emptied, k)',
    'mcsa-written-after: entries 1, keys 3 (emptied, k, mark)', 'mcsa-queue~3: entries 1, keys 2 (emptied, k)', 'mcsa-queue~4: entries 0, keys 1 (k)', 'mcsa-other-key: entries 0, keys 2 (emptied, other)'];
  expect(await leftOf(page)).toEqual([...named, ...(browserName === 'firefox' ? [] : letOff)].sort()); expect(await leftOf(page, /^mcsa-queue$/)).toEqual(named.filter((n) => n.startsWith('mcsa-queue:')));
});

test('a delete that has not finished (L792): the browser still lists the store, and the check waits and says it is gone', async ({ page, context }) => {
  await page.goto('/works-offline.html');
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-week~1', 1); r.onupgradeneeded = () => r.result.createObjectStore('entries', { autoIncrement: true }).add('made up'); r.onsuccess = () => { r.result.close(); ok(); }; }));
  expect(await leftOf(page, /^mcsa-week/)).toEqual(['mcsa-week~1: entries 1']);
  const other = await context.newPage(); await other.goto('/works-offline.html');
  await other.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-week~1'); r.onsuccess = () => { r.result.onversionchange = () => setTimeout(() => r.result.close(), 1500); ok(); }; })); // it lets go late
  await page.evaluate(() => { indexedDB.deleteDatabase('mcsa-week~1'); });
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toContain('mcsa-week~1');
  expect(await leftOf(page, /^mcsa-week/)).toEqual([]);
});
