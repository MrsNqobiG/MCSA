import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F225 (N67) — a phone says its help card did not save; the admin sees it on today's line. Real screens at 320 px. */
test('from a phone that could not save the help card to the admin page; nobody else may open it', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await other.request.get('/admin/health')).status()).toBe(403);
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  expect((await other.request.post('/api/telemetry/net', { headers: { origin: baseURL! }, data: { event: 'sw_install_failed', deviceClass: 'android' } })).ok()).toBe(true);
  await page.goto('/admin'); await page.getByRole('link', { name: /System health/ }).click(); await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.locator('main')).toContainText(/It did not save on a phone: (once|\d+ times)/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  const mod = await other.newPage(); if (await signInAsDemoModerator(mod)) expect((await other.request.get('/admin/health')).status()).toBe(403);
  await other.close();
});
