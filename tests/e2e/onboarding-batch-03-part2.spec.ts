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

/* Batch 03 part 2 (reviewed 19 Dec): ON-01 install, ON-02 install on iPhone, ON-28 story, ON-30 tour. */

const ROUTES = [
  ['/welcome/install', 'ON-01'],
  ['/welcome/install/iphone', 'ON-02'],
  ['/welcome/story', 'ON-28'],
  ['/welcome/tour', 'ON-30']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('ON-30: every tour link goes somewhere that exists (no 404)', async ({ page, request }) => {
  await page.goto('/welcome/tour');
  const hrefs = await page.locator('main[data-screen-code="ON-30"] a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
  for (const href of new Set(hrefs)) {
    const res = await request.get(href, { maxRedirects: 0 });
    expect(res.status(), href).toBeLessThan(404);
  }
});
