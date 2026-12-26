import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** X-15: a link that leads nowhere says so in plain words and leads home or to help, in both themes, with no script too. */
for (const theme of ['light', 'dark']) test(`a page that is not there (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript((t) => localStorage.setItem('mcsa.theme.v1', t), theme);
  expect((await page.goto('/no-such-page'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't find that page.");
  await expect(page.locator('main')).not.toContainText('Not Found');
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole('link', { name: 'Go home' }).click();
  await expect(page).toHaveURL((u) => u.pathname === '/');
});
test('a page that knows more says it, and staff walls keep their own words', async ({ page }) => {
  await page.goto('/better-man/tools/no-such-tool');
  await expect(page.locator('main')).toContainText('Tool not found');
  expect((await page.goto('/admin'))?.status()).toBe(403);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is for admins only'); // L822
});
test('with scripts off it still leads home and to help', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("We couldn't find that page.");
  await page.getByRole('link', { name: 'I need help now' }).click();
  await expect(page).toHaveURL(/\/help$/);
  await ctx.close();
});
