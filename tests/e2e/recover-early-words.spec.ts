import { test, expect } from '@playwright/test';
import { submitForm } from './targets';

/** SG3: on a slow connection he can type before the page's code runs. The code starting used to empty the handle. */
test('the handle he types on /recover before the page has started is kept, and a refused try keeps it too', async ({ page }) => {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto('/recover', { waitUntil: 'commit' });
  const box = page.locator('input[name="handle"]');
  await box.fill('Early_Typer');
  release();
  await page.waitForLoadState('networkidle');
  await expect(box).toHaveValue('Early_Typer');
  await page.locator('input[name="code"]').fill('AAAA-BBBB-CCCC-DDDD');
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await submitForm(page, page.locator('form button'));
  await expect(page.locator('[role="alert"]')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(box).toHaveValue('Early_Typer');
});
