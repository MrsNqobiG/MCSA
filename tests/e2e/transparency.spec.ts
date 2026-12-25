import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F230 (N69) — with only a few made-up rows, nothing may be shown and nothing can be sent. Real screens and database, 320 px. Sending and agreeing: tests/tier1/transparency.test.ts. */
test('an admin opens the report from the admin page; small numbers stay hidden and there is nothing to send; a moderator may not open it', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), m = await other.newPage(); if (await signInAsDemoModerator(m)) expect((await other.request.get('/admin/transparency')).status()).toBe(403); await other.close();
  await page.goto('/admin'); await page.getByRole('link', { name: /Transparency report/ }).click(); const months = page.getByLabel('Which months'); await months.selectOption({ index: 3 }); await page.getByRole('button', { name: 'Show', exact: true }).click();
  await expect(page.locator('[data-draft]')).toHaveCount(1); await expect(page.locator('[data-figure="banned"]')).toContainText('Not shown'); await expect(months).toHaveValue((await page.locator('[data-draft]').getAttribute('data-draft'))!);
  await expect(page.locator('main')).toContainText('There is nothing that can be shown'); await expect(page.getByRole('button', { name: 'Send to a second admin' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});
