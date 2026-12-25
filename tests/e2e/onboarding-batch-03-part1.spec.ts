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

/* Batch 03 part 1 (reviewed 19 Dec): ON-27 age, ON-07 under-18, ON-05 about, ON-06 someone-else. N5 (/webinars) and ON-32 (/for-family) are tested by their own groups; ON-31 dropped. */

const ROUTES = [
  ['/welcome/age', 'ON-27'],
  ['/welcome/under-18', 'ON-07'],
  ['/welcome/about', 'ON-05'],
  ['/welcome/someone-else', 'ON-06']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('ON-27 → ON-07: under-18 choice leads to a plain page that links the help numbers and writes nothing to the phone', async ({ page }) => {
  await page.goto('/welcome/age');
  await page.locator('[data-action="on27.under18"]').click();
  await expect(page).toHaveURL(/\/welcome\/under-18/);
  await expect(page.locator('main[data-screen-code="ON-07"] form')).toHaveCount(0);
  await expect(page.locator('main[data-screen-code="ON-07"] a[href="/help"]').first()).toBeVisible();
  // only "the help card is kept on this phone" (F24, the same for everyone) may be there: nothing about him or his answer
  const stored = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
  expect(stored.filter((k) => k !== 'mcsa.kept.v1')).toEqual([]);
});

test('ON-07 works with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/welcome/under-18');
  await expect(page.locator('main[data-screen-code="ON-07"] a[href="/help"]').first()).toBeVisible();
  await ctx.close();
});
