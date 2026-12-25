import { test, expect, type Page } from '@playwright/test';

/** N3 Your spare keys (F115): Copy all, read back from the real clipboard. Only Chromium lets a test read the clipboard,
 *  so this file is listed for Chromium alone in playwright.config.ts; the other engines run spare-keys.spec.ts with a stand-in. */
async function toCodes(page: Page) {
  await page.goto('/?screen=popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', 'keys_' + Math.random().toString(36).slice(2, 9)); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await expect(page.locator('.codes li')).toHaveCount(5);
  return page.locator('.codes li').allInnerTexts();
}

test('N3 (Chromium): Copy all really puts the codes on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const codes = await toCodes(page);
  await page.locator('[data-action="n3.copy"]').click();
  await expect(page.locator('[data-keys-said]')).toContainText('Copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(codes.join('\n'));
  await page.locator('[data-action="n3.clear"]').click(); // F154
  await expect(page.locator('[data-keys-said]')).toContainText('The copy is cleared.');
  expect((await page.evaluate(() => navigator.clipboard.readText())).trim()).toBe('');
});
