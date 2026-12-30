import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F229 (N71) — an admin sees that nothing is signed, from the admin page; nobody signed out may open it. 320 px. */
test('the admin page leads to what a clinician must sign, and says none of it is', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 }); const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await other.request.get('/admin/clinical')).status()).toBe(403); await other.close();
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin'); await page.getByRole('link', { name: /What a clinician must sign/ }).click(); await expect(page.locator('main')).toContainText(/0 of \d+ signed/);
  const n = Number(/0 of (\d+) signed/.exec(await page.locator('main').innerText())![1]); await expect(page.locator('[data-state="unsigned"]')).toHaveCount(n); await expect(page.locator('main')).toContainText('Real men must not use the app');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});
