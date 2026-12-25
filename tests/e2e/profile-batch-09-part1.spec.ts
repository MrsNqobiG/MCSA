import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 09 part 1 (reviewed 19 Dec 2026): N27, PF-01, PF-02 and PF-06, signed out. What they do is in progress.spec.ts.
 * N14, PF-03, PF-05 and PF-07 were dropped.
 */
const ROUTES = [
  ['/profile/days', 'N27'],
  ['/profile/preview', 'PF-01'],
  ['/profile/avatar', 'PF-02'],
  ['/profile/milestones', 'PF-06']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): signed out, HelpLink first, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await expect(page.locator('[data-page-state="signed_out"]')).toBeVisible(); // signed in: tests/e2e/progress.spec.ts

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}
