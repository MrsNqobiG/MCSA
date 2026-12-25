import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 07, part 2: Playwright behaviour tests for N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, and MJ-21.
 */
const ROUTES = [
  ['/crews/start', 'N88'],
  ['/crews/k-0123456789', 'N89'],
  ['/crews/k-0123456789/goal', 'MJ-33'],
  ['/crews/k-0123456789/huddle', 'N90'],
  ['/crews/k-0123456789/awards', 'MJ-34'],
  ['/crews/k-0123456789/awards/suggest', 'MJ-35'],
  ['/crews/k-0123456789/merge', 'MJ-20'],
  ['/crews/k-0123456789/leave', 'MJ-21']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}
