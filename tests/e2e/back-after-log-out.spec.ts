import { test, expect, type Page } from '@playwright/test';

/**
 * L949: Back can bring a page here exactly as it was left. That keeps the words he typed, but it would also show the next person on
 * a shared phone what the page held about him. So after a log-out on this phone the page is opened again instead. The browsers these
 * tests run in never keep a page for Back, so the browser's own signal for it ('pageshow', persisted) is sent by the test.
 */
const back = (page: Page) => page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
const same = (page: Page) => page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true).catch(() => false);
const logOutElsewhere = (page: Page) => page.evaluate(() => localStorage.setItem('mcsa.outmark.v1', 'synthetic-mark'));

test('nobody logged out: Back gives him his page as it was, with what he typed', async ({ page }) => {
  await page.goto('/goals');
  await page.waitForLoadState('networkidle');
  const box = page.locator('#goal-title');
  if (!(await box.isVisible())) await page.getByRole('button', { name: /goal/i }).first().click();
  await box.fill('synthetic words');
  await back(page);
  await page.waitForTimeout(500);
  expect(await same(page)).toBe(true);
  await expect(box).toHaveValue('synthetic words');
});
for (const path of ['/settings/contact', '/goals', '/firesides', '/better-man/lookback']) {
  test(`someone logged out on this phone since: ${path} is opened again, empty`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await logOutElsewhere(page);
    await Promise.all([page.waitForEvent('load'), back(page)]);
    expect(await same(page)).toBe(false);
    await expect(page.locator('body')).toBeVisible();
  });
}
test('the numbers are never taken away, whoever logged out', async ({ page }) => {
  await page.goto('/help/numbers');
  await page.waitForLoadState('networkidle');
  await logOutElsewhere(page);
  await back(page);
  await page.waitForTimeout(500);
  expect(await same(page)).toBe(true);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});
