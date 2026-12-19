import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 06, part 1: Playwright behaviour tests for MJ-30, MJ-31, MJ-32, N11, MJ-06 and MJ-09.
 * Reviewed 19 Dec: MJ-07 (heavy words) is Crisis-topic and not in this branch; its test went.
 */
const ROUTES = [
  ['/challenges/result?outcome=loss', 'MJ-30'],
  ['/challenges/leaderboard', 'MJ-31'],
  ['/challenges/walkthrough', 'MJ-32'],
  ['/firesides/ritual', 'N11'],
  ['/firesides/timeout', 'MJ-06'],
  ['/posts/held?kind=anger_home', 'MJ-09']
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

test('MJ-30, MJ-31 & MJ-32: no numeric scores, no sensitive Firesides on leaderboard, walkthrough walks and blocks help origin', async ({ page }) => {
  await page.goto('/challenges/result?outcome=loss');
  await expect(page.locator('main')).toContainText('nobody loses a single point');

  await page.goto('/challenges/leaderboard');
  await expect(page.locator('[data-fireside-id="bmj"]')).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(3);

  await page.goto('/challenges/walkthrough');
  await expect(page.locator('[data-walkthrough-stop="1"]')).toBeVisible();
  await page.locator('[data-action="mj32.next"]').click();
  await expect(page.locator('[data-walkthrough-stop="2"]')).toBeVisible();

  await page.goto('/challenges/walkthrough?from=help');
  await expect(page.locator('main')).toHaveAttribute('data-blocked', 'true');
});

test('N11 Ritual, MJ-06 Timeout & MJ-09 Held post: interactive states hold cleanly', async ({ page }) => {
  await page.goto('/firesides/ritual?mod=0');
  await expect(page.locator('[data-no-mod="true"]')).toBeVisible();

  await page.goto('/firesides/ritual');
  await page.locator('[data-action="n11.join"]').click();
  await page.locator('[data-action="n11.close"]').click();
  await expect(page.locator('[data-c24="true"]')).toBeVisible();

  await page.goto('/firesides/timeout');
  await page.locator('[data-action="mj06.appeal"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-timeout-state', 'appealed');

  await page.goto('/posts/held?kind=link&state=removed&reason=Spam+link');
  await page.locator('[data-action="mj09.secondLook"]').click();
  await expect(page.locator('main')).toContainText('Demo only: the second-look request was not sent');
});
