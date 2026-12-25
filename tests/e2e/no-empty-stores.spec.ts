import { test, expect } from '@playwright/test';

/**
 * F116: a page that only looks for a private store must leave nothing on the phone, not even an empty store with the
 * store's name. (Firefox in CI, 24 Dec: after log-out the browser listed "mcsa-messages", version 1, no stores inside.
 * A look had opened it, and Firefox kept the empty shell although the look gave the opening up.)
 */
const listed = (page: import('@playwright/test').Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n?.startsWith('mcsa-')).sort());

for (const url of ['/', '/?screen=home', '/messages', '/journal', '/me/week']) {
  test(`a visit to ${url} by nobody leaves no private store behind, empty or not`, async ({ page }) => {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200); // the looks run after the page has settled
    expect(await listed(page)).toEqual([]);
  });
}
