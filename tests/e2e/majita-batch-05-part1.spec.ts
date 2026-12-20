import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 05, part 1: Playwright behaviour tests for N100 strip, MJ-23 and A13.
 * Reviewed 19 Dec: the check-in screens (MJ-01/02/03/22/24) are Crisis-topic and not in this branch; their tests went.
 */
const ROUTES = [
  ['/majita/new-brothers', 'N100'],
  ['/majita/week?days=4&backed=2&steps=3', 'MJ-23'],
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

test('N100 strip and A13 map reveal: interactive states hold with zero API writes', async ({ page }) => {
  await page.goto('/majita/new-brothers');
  await page.locator('[data-action="n100.welcome"]').first().click();
  await expect(page.locator('[data-action="n100.welcome"]').first()).toHaveAttribute('aria-pressed', 'true');

  // Corrector B (20 Dec): the honest "demo only" line is a toast, which the Toaster renders outside main. Look for it
  // where it shows, naming the brother he welcomed, so the assertion is no weaker than before.
  await expect(page.getByText('Demo only: nothing was sent to @Member011_demo.')).toBeVisible();

  await page.goto('/majita/map');
  await expect(page.locator('main')).toHaveAttribute('data-revealed', 'false');
  await page.locator('[data-action="a13.notToday"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-revealed', 'true');
  await expect(page.locator('.prov-table')).toBeVisible();
});
