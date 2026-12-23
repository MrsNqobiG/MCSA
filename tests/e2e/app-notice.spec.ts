import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F24 (N82, N83): he is told on the page he is on. A second worker really takes over; the kept help card is really deleted. */
test.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 640 } });
const bar = (page: Page, kind: string) => page.locator(`[data-notice="${kind}"]`);
/** open a page a kept worker already looks after */
async function ready(page: Page, url: string) {
  await page.goto('/goals');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/help')))).toBe(true);
  await page.goto(url);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.kept.v1'))).toBe('1');
}
/** the same worker under another address is a new worker to the browser, as a new release is */
const release = (page: Page, n = 2) => page.evaluate(async (n) => { const taken = new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })); const old = navigator.serviceWorker.controller!.scriptURL; await navigator.serviceWorker.register(old.split('?')[0] + '?release=' + n, { type: 'module' }); await taken; }, n);
/** an old page: it was built before the version the phone now holds */
const oldPage = (page: Page) => page.evaluate(() => { CacheStorage.prototype.has = async () => false; /* not on `caches` itself: WebKit can make that object anew */ });
async function clean(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}

test('N82: a first visit says nothing; a new version offers Refresh, warns about unsent words, and really refreshes', async ({ page }) => {
  await ready(page, '/better-man/lookback');
  await expect(page.locator('.app-notice')).toHaveCount(0);
  // the page's own box, once the page is up: a box the test added by hand could be removed when the page drew itself (Safari on CI)
  await expect(page.locator('main[data-state="ready"]')).toBeVisible();
  await page.getByLabel('What happened?').fill('not sent yet');
  await release(page); // this page is already the version the phone took on: nothing to say
  await page.waitForTimeout(500);
  await expect(page.locator('.app-notice')).toHaveCount(0);
  await oldPage(page);
  await release(page, 3);
  await expect(bar(page, 'update')).toContainText('A new version is ready.');
  await clean(page);
  await page.evaluate(() => { (window as unknown as { mark: number }).mark = 1; });
  await bar(page, 'update').getByRole('button', { name: 'Refresh' }).click();
  await expect(bar(page, 'update')).toContainText('Words you typed may be lost.');
  await expect(page.getByLabel('What happened?')).toHaveValue('not sent yet');
  await Promise.all([page.waitForEvent('load'), bar(page, 'update').getByRole('button', { name: 'Refresh anyway' }).click()]);
  expect(await page.evaluate(() => (window as unknown as { mark?: number }).mark)).toBeUndefined();
  await expect(page.locator('.app-notice')).toHaveCount(0);
});

test('N82: never over a help screen, and never in the way of Help', async ({ page }) => {
  await ready(page, '/?screen=help');
  await oldPage(page);
  await release(page);
  await expect(bar(page, 'update')).toBeAttached();
  await expect(bar(page, 'update')).toBeHidden();
  await page.locator('[data-action="back"]').first().click();
  await expect(bar(page, 'update')).toBeVisible();
  await page.locator('.phone').getByRole('button', { name: /help/i }).last().click(); // a real tap: it fails if the bar is on top of it
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'help');
  await expect(bar(page, 'update')).toBeHidden();
});

test('N82: words kept out of sight count too, and it never shows over recovery codes', async ({ page }) => {
  await ready(page, '/?screen=composer');
  await page.locator('textarea').first().fill('half a post');
  await page.getByRole('button', { name: /^cancel$/i }).first().click(); // his words stay in the app's memory
  await expect(page.locator('textarea')).toHaveCount(0);
  await oldPage(page);
  await release(page);
  await bar(page, 'update').getByRole('button', { name: 'Refresh' }).click();
  await expect(bar(page, 'update')).toContainText('Words you typed may be lost.');
  await page.evaluate(() => { const l = document.createElement('ol'); l.className = 'codes'; document.querySelector('main')!.append(l); }); // the list /recover and joining both use
  await expect(bar(page, 'update')).toBeHidden();
});

test('N83: the phone cleared the saved card: it is saved again, he is told until he closes it, and the page says when it is saved again', async ({ page }) => {
  await ready(page, '/goals');
  await page.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
  await page.reload();
  await expect(bar(page, 'cleared')).toContainText('Your phone cleared what MCSA had saved on it.');
  await clean(page);
  await page.goto('/better-man/lookback'); // he moved on without closing it
  await expect(bar(page, 'cleared')).toBeVisible();
  await bar(page, 'cleared').getByRole('link', { name: 'See what that means' }).click();
  await expect(page.locator('main[data-screen-code="N83"]')).toBeVisible();
  await expect(page.locator('[data-help="saved"]')).toContainText('saved on this phone again');
  await page.goto('/goals');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.kept.v1'))).toBe('1');
  await expect(page.locator('.app-notice')).toHaveCount(0);
});
