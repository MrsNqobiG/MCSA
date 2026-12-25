import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/** F220 (PR-06, X-24) — from the line on his shift page to every part in words. Real screens, real counts. */
test('the line on the shift page leads to the status page, which hides nothing that is off', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); expect((await page.request.get('/staff/status')).status()).toBe(403);
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff/shift'); await expect(page.locator('.status-line')).toHaveAttribute('data-well', 'false'); // no real phone gets an alert in a test
  await page.getByRole('link', { name: 'See how MCSA is doing' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('How MCSA is doing');
  await expect(page.locator('[data-check]')).toHaveCount(6); await expect(page.locator('[data-check="alerts"]')).toContainText('Not as it should be.'); await expect(page.locator('[data-check="log"]')).toContainText('Working.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole('link', { name: 'Check again' }).click(); await expect(page.locator('[data-check]')).toHaveCount(6);
});
