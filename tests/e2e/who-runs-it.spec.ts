import { test, expect } from '@playwright/test';

/** X-27 (F210): who runs the app. Every page that says it says the same, and none of them the wrong "NPC"; what is not known is not made up. */
test('the company is a (Pty) Ltd with no name or number made up, and no page says NPC', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/settings/about');
  await expect(page.locator('main')).toContainText('(Pty) Ltd');
  await expect(page.locator('main')).not.toContainText(/\d{4}\/\d{6}\/\d{2}/); // the shape of a South African company number
  await expect(page.locator('main')).toContainText('not an emergency or medical service');
  for (const at of ['/settings/about', '/?screen=popia', '/?screen=consent', '/?screen=privacy', '/?screen=settings', '/for-family', '/partners']) {
    await page.goto(at); await expect(page.locator('main, [data-host-screen]').first()).toBeVisible();
    expect(await page.evaluate(() => document.body.innerText), at).not.toMatch(/\bNPC\b/i);
  }
  await page.goto('/?screen=popia'); await expect(page.locator('body')).toContainText('company registration in progress');
});
