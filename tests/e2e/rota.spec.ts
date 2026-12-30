import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F238 (N66) — an admin plans a shift, the moderator says he can't, the admin sees it and takes it off. 320 px, light and dark. */
test('a shift is planned, answered with a no, and taken off', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), mod = await c.newPage();
  for (const p of [page, mod]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsDemoModerator(mod)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => {
    expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  };
  await page.goto('/admin'); await page.getByRole('link', { name: /^Who is on duty/ }).click(); await page.getByRole('link', { name: 'Week after' }).click(); await page.waitForURL(/week=/);
  const gaps = page.locator('[data-gaps="first"]'); await expect(gaps).toContainText(/\d/); await clean(page);
  // a moderator can't be put on call for men in danger; what was picked is kept
  const put = page.getByRole('button', { name: 'Put on the plan' }); await page.locator('select[name="who"]').selectOption('Mod_demo'); await page.locator('select[name="duty"]').selectOption('first'); await put.click();
  await expect(page.getByRole('alert')).toContainText('Only professionals who are checked can be on call'); await expect(page.locator('select[name="who"]')).toHaveValue('Mod_demo');
  await page.locator('select[name="duty"]').selectOption('moderator'); await page.locator('select[name="from"]').selectOption('10:00'); await page.locator('select[name="hours"]').selectOption('3'); await put.click();
  const row = page.locator('[data-shift="Mod_demo"]'); await expect(page.getByRole('status')).toContainText('On the plan.'); await expect(row).toHaveAttribute('data-answer', 'none'); await expect(row).toContainText('10:00');
  await mod.goto('/staff/rota'); await clean(mod); await mod.getByRole('button', { name: /^No, I can't/ }).click(); await expect(mod.locator('main')).toContainText('You said no. The team finds somebody else.'); expect((await c.request.get('/admin/rota')).status()).toBe(403);
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await expect(row).toHaveAttribute('data-answer', 'no'); await clean(page);
  await page.goto('/admin'); await page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Who is on duty 1 shift somebody can't do/ }).click(); await page.getByRole('link', { name: 'Week after' }).click();
  await page.getByRole('button', { name: /^Take off: Mod_demo/ }).click(); await expect(page.getByRole('status')).toContainText('Taken off'); await expect(row).toHaveCount(0);
  await mod.reload(); await expect(mod.locator('main')).toContainText('Nothing is planned for you.'); await c.close();
});
