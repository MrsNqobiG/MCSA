import { test, expect } from '@playwright/test';

/** L1162: with a sheet or a yes-or-no box open, "I need help now" stands above the dark cover: a tap on it must open help. */
test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
for (const [url, by, role] of [['/profile/man-power', 'Man Power', 'dialog'], ['/messages/receipts', "Show when I've read messages", 'alertdialog']] as const)
  test(`${role}: a tap on help opens help, with the box open`, async ({ page }) => {
    await page.route(/\/api\/(dm\/receipts|man-power)/, (r) => r.fulfill({ json: r.request().url().includes('man-power') ? { ok: true, manPower: { on: true, paused: false, total: 12, todayFull: false, recent: [] } } : { ok: true, me: '99999999-9999-4999-8999-999999999999', on: true } }));
    await page.goto(url); await page.getByRole('switch', { name: by }).click(); await expect(page.getByRole(role)).toBeVisible();
    await expect.poll(() => page.getByRole(role).evaluate((e) => e.contains(document.activeElement))).toBe(true);
    await page.waitForTimeout(400); // the library switched taps off a moment after the box was up
    await page.evaluate(() => scrollTo(0, 0)); // on a long page it has gone off the top
    const at = (await page.locator('a[href="/help"]:visible').first().boundingBox())!;
    await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
    await page.waitForURL('**/help', { timeout: 8000 });
  });
