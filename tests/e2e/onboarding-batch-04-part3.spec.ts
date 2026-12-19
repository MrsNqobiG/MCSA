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

/* Batch 04 part 3 (reviewed 19 Dec): ON-25 cannot get in, N6 session expired, ON-26 no signal, N104 goodbye. ON-24 dropped. */

const ROUTES = [
  ['/recover/cant-get-in', 'ON-25'],
  ['/session-expired', 'N6'],
  ['/welcome/no-signal', 'ON-26'],
  ['/goodbye', 'N104']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('ON-26: the help numbers link works with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/welcome/no-signal');
  await expect(page.locator('main[data-screen-code="ON-26"] .help-out a[href="/help"]')).toBeVisible();
  await ctx.close();
});
