import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 05, part 1: Playwright behaviour tests for N100 strip, MJ-23 and A13.
 * Reviewed 19 Dec: the check-in screens (MJ-01/02/03/22/24) are Crisis-topic and not in this branch; their tests went.
 */
const ROUTES = [
  ['/majita/new-brothers', 'N100'],
  ['/majita/week', 'MJ-23'],
  ['/majita/map', 'A13']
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

test('A13 signed out: the map asks him to sign in, and shows no number (the real page is in majita-map.spec.ts, F105)', async ({ page }) => {
  await page.goto('/majita/map');
  await expect(page.locator('main')).toHaveAttribute('data-map', 'signed_out');
  await expect(page.getByText('Sign in to see the Majita map.')).toBeVisible();
  await expect(page.locator('.prov-table')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/About \d/);
});
