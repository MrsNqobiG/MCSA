import { test, expect, type Page } from '@playwright/test';
import { TARGETS } from './targets';

/**
 * F73: Safari's engine draws nothing of a page while more files are expected, until the page holds about 200 letters or a
 * picture of more than 32 by 32 pixels. The crisis screen has 114 letters, so on a slow line a man saw a blank page until
 * the app's code arrived. Here the code never arrives, and every page must still be drawn. Runs in every engine.
 */
test.use({ serviceWorkers: 'block' });
async function drawnWithoutCode(page: Page, url: string): Promise<boolean> {
  await page.route(/\/_app\/immutable\/.*\.js/, () => { /* held: it never arrives */ });
  await page.goto(url, { waitUntil: 'commit' });
  // The browser's own record that the page was drawn. Any first paint counts: Safari's engine and Firefox record only the first
  // words or picture ("first-contentful-paint"); Chrome also records "first-paint", and leaves the other out when the page's
  // fonts arrive at that same moment, with the words plainly on screen (75 of 126 runs, each checked in a picture; F73).
  return page.waitForFunction(() => performance.getEntriesByType('paint').length > 0, null, { timeout: 10_000, polling: 100 }).then(() => true, () => false);
}

test('the crisis screen is drawn before the app\'s code arrives, and its buttons are there', async ({ page }) => {
  expect(await drawnWithoutCode(page, '/?screen=crisis')).toBe(true);
  await expect(page.locator('[data-action="crisisNotSafe"]')).toBeVisible();
});

/** In four parts: in one, Firefox used 2.4 of its 3 minutes in CI, and every new page adds to it (F278). Each page is in exactly one part. */
const PARTS = 4;
for (let part = 0; part < PARTS; part++) test(`so is every other page (${part + 1} of ${PARTS})`, async ({ browser }) => {
  test.setTimeout(180_000);
  const urls = TARGETS.map((t) => t.url).filter((_, i) => i % PARTS === part), blank: string[] = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let url = urls.shift(); url; url = urls.shift()) {
      const context = await browser.newContext({ serviceWorkers: 'block' });
      try { if (!(await drawnWithoutCode(await context.newPage(), url))) blank.push(url); } finally { await context.close(); }
    }
  }));
  expect(blank).toEqual([]);
});
