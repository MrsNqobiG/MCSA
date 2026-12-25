import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F237 (N63) — an admin opens a record, adds a step, says if men's data is touched, and closes it with what stops it now. 320 px, light and dark. */
test('from "something is wrong" to closed, on the page itself', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const main = page.locator('main'), clean = async () => {
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  };
  await page.goto('/admin'); await page.getByRole('link', { name: /^When something goes wrong/ }).click(); await expect(main).toHaveAttribute('data-state', 'list'); await clean();
  const what = 'synthetic: alerts come late ' + Math.random().toString(36).slice(2, 8);
  await page.getByLabel(/^What is wrong/).fill(what); await page.getByRole('button', { name: 'Open it', exact: true }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(what); await expect(main).toHaveAttribute('data-state', 'open');
  // closing too early is refused, and what was typed is kept
  await page.getByLabel(/^What now stops it/).fill('tests/x.test.ts'); await page.getByRole('button', { name: 'Close it' }).click(); await expect(page.getByRole('alert')).toContainText("Say first if men's data may be touched"); await expect(page.getByLabel(/^What now stops it/)).toHaveValue('tests/x.test.ts');
  await page.getByLabel(/^What was done or found/).fill('synthetic: restarted the queue'); await page.getByRole('button', { name: 'Add this step' }).click(); await expect(page.locator('[data-step="note"]')).toContainText('synthetic: restarted the queue');
  await page.getByRole('button', { name: 'Yes, or maybe' }).click(); await expect(page.locator('[data-touched]')).toHaveText('Maybe'); await expect(main).toContainText('this app sends nothing');
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await clean();
  await page.goto('/admin'); await expect(page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^When something goes wrong \d+ open\./ })).toBeVisible(); await page.goto('/admin/incidents'); await page.getByRole('link', { name: what }).click();
  await page.getByLabel(/^What now stops it/).fill('tests/x.test.ts'); await page.getByRole('button', { name: 'Close it' }).click(); await expect(main).toHaveAttribute('data-state', 'closed'); await expect(page.locator('[data-step="closed"]')).toContainText('tests/x.test.ts'); await clean();
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), mod = await other.newPage(); if (await signInAsDemoModerator(mod)) expect((await other.request.get('/admin/incidents')).status()).toBe(403); await other.close();
});
