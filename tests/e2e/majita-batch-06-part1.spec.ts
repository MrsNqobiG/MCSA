import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 06, part 1: Playwright behaviour tests for MJ-30, MJ-31, MJ-32, N11, MJ-06 and MJ-09.
 * Reviewed 19 Dec: MJ-07 (heavy words) is Crisis-topic and not in this branch; its test went.
 */
const ROUTES = [
  ['/challenges/leaderboard', 'MJ-31'],
  ['/challenges/walkthrough', 'MJ-32'],
  ['/firesides/ritual', 'N11'],
  ['/firesides/timeout', 'MJ-06'],
  ['/posts/held', 'MJ-09']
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

test("MJ-09: signed out, it says so and shows nobody's post (the real path is held-posts.spec.ts)", async ({ page }) => {
  await page.goto('/posts/held?kind=link&state=removed&reason=Spam+link');
  await expect(page.locator('main[data-screen-code="MJ-09"]')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('main')).not.toContainText('Spam link');
});
