/** After a sign-in that failed: the handle he typed is still there, the passphrase is not, and a screen reader is told why. */
import { test, expect } from '@playwright/test';

for (const js of [true, false]) {
  test.describe(js ? 'with JavaScript' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled: js });
    test('a wrong passphrase: his handle stays, his passphrase does not, and it is said aloud', async ({ page }) => {
      const handle = `nobody_${Date.now().toString(36).slice(-6)}`;
      await page.goto('/signin');
      await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', 'not the right one');
      await page.locator('form button').click();
      await expect(page.getByRole('alert')).toHaveText('That handle and passphrase do not match.');
      await expect(page.locator('input[name="handle"]')).toHaveValue(handle);
      await expect(page.locator('input[name="passphrase"]')).toHaveValue('');
      expect(await page.content()).not.toContain('not the right one');
      await expect(page.locator('a[href="/help"]').first()).toBeVisible();
    });
  });
}

test('a handle typed as code is shown as the words he typed, never run', async ({ page }) => {
  const typed = '"><img src=x onerror=alert(1)>';
  await page.goto('/signin');
  await page.fill('input[name="handle"]', typed); await page.fill('input[name="passphrase"]', 'not the right one');
  await page.locator('form button').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('input[name="handle"]')).toHaveValue(typed);
  expect(await page.locator('img[src="x"]').count()).toBe(0);
});
