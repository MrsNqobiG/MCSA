import { test, expect } from '@playwright/test';

/** L1403: the ways on that the 612 list asks for on HP-01 and N22. Both work without scripts, and both come after every number. */
for (const javaScriptEnabled of [true, false]) test.describe(javaScriptEnabled ? 'with scripts' : 'without scripts', () => {
  test.use({ javaScriptEnabled });
  test('HP-01: a man who can\'t talk finds the page to write instead, under the numbers', async ({ page }) => {
    await page.goto('/help/numbers');
    const way = page.locator('main a[href="/help/write"]');
    await expect(way).toHaveText('Write instead of calling');
    expect((await way.boundingBox())!.y).toBeGreaterThan((await page.locator('main a[href^="tel:"]').last().boundingBox())!.y);
    await way.click();
    await expect(page.locator('main[data-screen-code="N23"]')).toBeVisible();
  });
  test('N22: a worry that is no danger right now has its own way, named as the app names it, under the numbers', async ({ page }) => {
    await page.goto('/help/someone-else');
    const says = page.locator('main p', { hasText: 'I\'m worried about him' });
    await expect(says).toContainText('on-call team'); await expect(says).toContainText('call a number above');
    expect((await says.boundingBox())!.y).toBeGreaterThan((await page.locator('main a[href^="tel:"]').last().boundingBox())!.y);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
