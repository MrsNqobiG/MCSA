import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * F65: a page drawn without its code looks ready while some buttons do nothing, so after 12 seconds it says so
 * (src/app.html). Every browser. The worker's own stalls are in stalled-worker.spec.ts.
 */
const NOTICE = '#not-ready';

test.describe('the plain message, with no worker (every browser)', () => {
  test.use({ serviceWorkers: 'block' });
  const noCode = (page: Page) => page.route('**/_app/**/*.js', (r) => r.abort());
  for (const reducedMotion of ['no-preference', 'reduce'] as const) for (const url of ['/?screen=home', '/signin']) {
    test(`${url}, motion ${reducedMotion}: quiet at first, then says so, and help works as it says`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await noCode(page);
      await page.goto(url);
      await page.waitForTimeout(2000);
      await expect(page.locator(NOTICE)).toBeHidden();
      await expect(page.locator(NOTICE)).toBeVisible({ timeout: 15_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing is cut off').toBe(true);
      await expect(page.locator(NOTICE)).toContainText('Help still works');
      await page.locator(url === '/signin' ? 'a[href="/help"]' : 'button.tab.help').first().click();
      await expect(page.locator(NUMBERS).first()).toBeVisible();
    });
  }
  test('calm screen: it still says so, with no animation at any moment', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })));
    await noCode(page);
    await page.goto('/signin');
    await expect(page.locator('html[data-access-calm]')).toBeAttached();
    expect(await page.locator(NOTICE).evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    await expect(page.locator(NOTICE)).toBeHidden();
    await expect(page.locator(NOTICE)).toBeVisible({ timeout: 15_000 });
  });
  test('a page whose code runs never says it, and neither does the help card', async ({ page }) => {
    await page.goto('/signin');
    await expect(page.locator('html[data-ready]')).toBeAttached();
    await page.waitForTimeout(13_000);
    await expect(page.locator(NOTICE)).toBeHidden();
    await page.goto('/help');
    await expect(page.locator(NOTICE)).toHaveCount(0);
  });
});
