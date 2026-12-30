import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F243 (AD-15) — an admin types a cut in, sees who is short, and the one on duty then sees it on his shift. 320 px, light and dark. */
test('a cut is typed in, seen on a shift, and taken off', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), mod = await c.newPage(); for (const p of [page, mod]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsDemoModerator(mod)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); };
  const day = new Date(Date.now() + 9 * 86_400_000 + 7_200_000).toISOString().slice(0, 10), cut = page.locator('[data-cut="Limpopo"]');
  await page.goto(`/admin/rota?week=${day}`); await page.locator('select[name="duty"]').selectOption('moderator'); await page.locator('select[name="who"]').selectOption('Mod_demo'); await page.locator('input[name="day"]').fill(day); await page.locator('select[name="from"]').selectOption('10:00'); await page.locator('select[name="hours"]').selectOption('3'); await page.getByRole('button', { name: 'Put on the plan' }).click(); await expect(page.getByRole('status')).toContainText('On the plan.');
  await page.getByRole('link', { name: 'Power cuts' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Power cuts');
  const add = page.getByRole('button', { name: 'Add it' }), from = page.locator('input[name="from"]'); await page.locator('select[name="where"]').selectOption('Limpopo'); await from.fill('2020-01-01T10:00'); await add.click();
  await expect(page.getByRole('alert')).toContainText('Pick a cut that is not over'); await expect(page.locator('select[name="where"]')).toHaveValue('Limpopo'); await from.fill(`${day}T11:00`); await add.click();
  await expect(page.getByRole('status')).toContainText('On the list.'); await expect(cut).toContainText('Too few on call.'); await expect(cut).toContainText('Too few backup.'); await expect(cut).toContainText('Mod_demo (moderator, has not answered)'); await clean(page);
  await mod.goto('/staff/rota'); await expect(mod.locator('[data-cut]')).toContainText('A power cut is planned: Limpopo'); await clean(mod); expect((await c.request.get('/admin/power-cuts')).status()).toBe(403);
  await page.goto('/admin'); await expect(page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Power cuts .*too few people on duty/ })).toBeVisible();
  await page.goto('/admin/power-cuts'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await clean(page);
  await cut.getByRole('button', { name: /^Take off: Limpopo/ }).click(); await expect(page.getByRole('status')).toContainText('Taken off'); await expect(cut).toHaveCount(0); await mod.reload(); await expect(mod.locator('[data-answer]').first()).toBeVisible(); await expect(mod.locator('[data-cut]')).toHaveCount(0);
  // leave the plan as it was
  await page.goto(`/admin/rota?week=${day}`); await page.getByRole('button', { name: /^Take off: Mod_demo/ }).first().click(); await expect(page.getByRole('status')).toContainText('Taken off'); await c.close();
});
