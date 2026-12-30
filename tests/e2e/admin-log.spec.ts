import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F177 (AD-07) — an admin gives a reason, reads the log, and finds his own reading in it. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a reason first; then lines with no names; filters; clear', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  const admin = await signInAsSyntheticAdmin(page); test.skip(!admin, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin'); await page.getByRole('link', { name: /^The log/ }).click();
  const lines = page.getByRole('list', { name: 'Log lines, newest first' }).getByRole('listitem'); await expect(lines).toHaveCount(0); await clean(page);
  await page.getByLabel('Why you are opening it').fill('synthetic weekly look'); await page.getByRole('button', { name: 'Show the log' }).click();
  await expect(lines.filter({ hasText: 'synthetic weekly look' }).first()).toContainText('Opened the log'); await expect(page.locator('main')).not.toContainText(admin as string); await clean(page);
  await page.getByLabel('What happened').selectOption('Opened the log'); await page.getByRole('combobox', { name: /^Who/ }).selectOption('Moderator'); await page.getByRole('button', { name: 'Show the log' }).click();
  await expect(page.getByRole('status')).toHaveText('Nothing like that is in the log.'); await page.getByRole('link', { name: 'Clear filters' }).click(); await expect(lines.first()).toBeVisible();
});
