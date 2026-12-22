import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Shared Tier-2 smoke for one native page: help is the first Tab stop, no 320 px overflow, axe (incl. target-size) clean. */
async function smoke(page: Page, url: string, code: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(url);
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow, `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

/* Batch 03 part 3 (reviewed 19 Dec): ON-12 gallery (saves to /api/profile/avatar), ON-13 scene (his account, F26: profile-scene.spec.ts; before he joins, this phone), ON-08 access. ON-10/11 dropped (no generator). */

const ROUTES = [
  ['/avatar/gallery', 'ON-12'],
  ['/avatar/scene?avatar=1', 'ON-13'],
  ['/welcome/access', 'ON-08']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('ON-12: signed out, confirming a portrait says plainly that nothing was saved', async ({ page }) => {
  await page.route('**/api/profile/avatar', (route) => route.fulfill({ status: 401, body: '{}' }));
  await page.goto('/avatar/gallery');
  await page.locator('[data-preset-n]').first().click();
  await page.locator('[data-action="on12.confirm"]').click();
  await expect(page.locator('main[data-screen-code="ON-12"] p.status')).toContainText('was not saved');
  await expect(page).toHaveURL(/\/avatar\/gallery/);
});

test('ON-12: a server error is reported, never shown as success', async ({ page }) => {
  await page.route('**/api/profile/avatar', (route) => route.fulfill({ status: 500, body: '{}' }));
  await page.goto('/avatar/gallery');
  await page.locator('[data-action="on12.confirm"]').click();
  await expect(page.locator('main[data-screen-code="ON-12"] p.status')).toContainText('save your picture right now');
});
