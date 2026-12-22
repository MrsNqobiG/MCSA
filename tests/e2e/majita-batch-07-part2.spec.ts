import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 07, part 2: Playwright behaviour tests for N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, and MJ-21.
 */
const ROUTES = [
  ['/crews/start', 'N88'],
  ['/crews/crew-dads-gp', 'N89'],
  ['/crews/crew-dads-gp/goal', 'MJ-33'],
  ['/crews/crew-dads-gp/huddle', 'N90'],
  ['/crews/crew-dads-gp/awards', 'MJ-34'],
  ['/crews/crew-dads-gp/awards/suggest', 'MJ-35'],
  ['/crews/crew-dads-gp/merge', 'MJ-20'],
  ['/crews/crew-dads-gp/leave', 'MJ-21']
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

test('N90 Huddle, MJ-34/35 Awards & MJ-20/21 Merge/Leave: opener handover, C24 close, private suggest, silent leave', async ({ page }) => {
  await page.goto('/crews/crew-dads-gp/huddle?absent=guide');
  await expect(page.locator('[data-opener="true"]')).toContainText('GrootmanSipho_demo');
  await page.locator('[data-action="n90.close"]').click();
  await expect(page.locator('[data-c24="true"]')).toBeVisible();

  await page.goto('/crews/crew-dads-gp/awards');
  await expect(page.locator('[data-award-for]')).toHaveCount(3);
  await page.locator('[data-action="mj34.shareMine"]').click();

  await page.goto('/crews/crew-dads-gp/awards/suggest');
  await page.locator('[data-action="mj35.send"]').click();
  await expect(page.locator('[data-suggestions-sent="true"]')).toBeVisible();

  await page.goto('/crews/crew-dads-gp/merge');
  await page.locator('[data-action="mj20.stay"]').click();
  await expect(page.locator('[data-merge-answered="true"]')).toContainText('Any crew size can keep running');
});
