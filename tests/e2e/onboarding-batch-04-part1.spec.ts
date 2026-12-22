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

/* Batch 04 part 1 (reviewed 19 Dec): N99 walk-out, N100 welcome card. N2/N3/N98/ON-15 dropped. */

const ROUTES = [
  ['/welcome/walkout', 'N99'],
  ['/welcome/card', 'N100']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('N100: signed out, the card asks him to sign in and shares nothing', async ({ page }) => {
  await page.goto('/welcome/card');
  await expect(page.locator('main[data-screen-code="N100"]')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('[data-action="n100.share"]')).toHaveCount(0);
});

test('N99: an invalid handle in the URL is not shown', async ({ page }) => {
  await page.goto('/welcome/walkout?handle=%3Cb%3Ex%3C%2Fb%3E');
  await expect(page.locator('main[data-screen-code="N99"]')).toContainText('Make some noise for the new brother!');
});
