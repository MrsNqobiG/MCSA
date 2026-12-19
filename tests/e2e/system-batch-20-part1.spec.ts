import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Gemini batches 08 and 20, reviewed 19 Dec 2026: the screens that survived review — N82 update available, N83 storage
 * cleared, N84 maintenance, MS-20 second look (not connected) and MS-21 appeal outcome (demo). Each: help is the first
 * Tab stop, it fits 320 px, axe passes; plus the one behaviour each screen claims.
 */
const ROUTES = [
  ['/system/update-available', 'N82'],
  ['/system/storage-cleared', 'N83'],
  ['/system/maintenance', 'N84'],
  ['/appeals/new', 'MS-20'],
  ['/appeals/outcome', 'MS-21']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, passes axe`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('N82: no reload is offered on a help screen; otherwise Reload now really reloads', async ({ page }) => {
  await page.goto('/system/update-available?context=help');
  await expect(page.locator('main')).toHaveAttribute('data-held', 'true');
  await expect(page.getByRole('button', { name: 'Reload now' })).toHaveCount(0);

  await page.goto('/system/update-available');
  await page.evaluate(() => { (window as unknown as { __mark: number }).__mark = 1; });
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Reload now' }).click()]);
  expect(await page.evaluate(() => (window as unknown as { __mark?: number }).__mark)).toBeUndefined();
});

test('N84 and N83 link to the help numbers', async ({ page }) => {
  for (const url of ['/system/maintenance', '/system/storage-cleared']) {
    await page.goto(url);
    await expect(page.locator('main .help-out a[href="/help"]')).toBeVisible();
  }
});

test('MS-20 says it is not connected and cannot send; MS-21 is labelled demo', async ({ page }) => {
  await page.goto('/appeals/new');
  await expect(page.locator('main')).toContainText('Not connected yet');
  await expect(page.getByRole('button', { name: /Send/ })).toBeDisabled();
  await page.goto('/appeals/outcome?state=upheld');
  await expect(page.locator('main')).toContainText('Demo data');
  await expect(page.locator('main')).toHaveAttribute('data-outcome', 'upheld');
});
