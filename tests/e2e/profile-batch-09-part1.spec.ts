import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 09 part 1 (reviewed 19 Dec 2026): N27, PF-01, PF-02 and PF-06 — demo-labelled profile views (synthetic data).
 * N14, PF-03, PF-05 and PF-07 were dropped.
 */
const ROUTES = [
  ['/profile/days', 'N27'],
  ['/profile/preview', 'PF-01'],
  ['/profile/avatar', 'PF-02'],
  ['/profile/milestones', 'PF-06']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, demo-labelled, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await expect(page.locator('main')).toContainText('DEMO DATA');

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('PF-01 audience switch, PF-02 three sizes, N27 and PF-06 empty states', async ({ page }) => {
  await page.goto('/profile/preview');
  await expect(page.locator('main')).not.toContainText('Being a more present father');
  await page.locator('[data-pick-aud="crew_mate"]').click();
  await expect(page.locator('main')).toContainText('Being a more present father');

  await page.goto('/profile/avatar');
  await expect(page.locator('[data-three-sizes="true"] img')).toHaveCount(3);

  await page.goto('/profile/days?empty=1');
  await expect(page.locator('[data-days-total]')).toHaveCount(0);
  await page.goto('/profile/days');
  await expect(page.locator('[data-days-total]')).toHaveText('7');

  await page.goto('/profile/milestones?empty=1');
  await expect(page.locator('main')).toContainText('Your first one is coming.');
});
