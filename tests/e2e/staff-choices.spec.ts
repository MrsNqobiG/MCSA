import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F223 (MD-02) — off at first; refusing everything leaves every desk open; a yes is saved and shown to admins, a no is not. Real screens at 320 px. */
test('he says no and works on; he says yes and is in the list; he takes it back and is out of it', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const clean = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  };
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await other.request.get('/staff/choices')).status()).toBe(403);
  const me = await signInAsSyntheticAdmin(page); test.skip(!me, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff/notice'); await page.getByRole('link', { name: 'Your choices', exact: true }).click(); const box = page.getByRole('checkbox', { name: 'Ask me how the pilot is going' }); await expect(box).not.toBeChecked(); await clean();
  await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByRole('status')).toHaveText('Saved.'); await expect(page.locator('main')).toContainText('You said no on');
  for (const p of ['/admin', '/moderate', '/review', '/staff/shift', '/admin/approvals']) expect((await page.request.get(p)).status(), p).toBe(200);
  await page.goto('/admin/pilot'); await expect(page.locator('main')).not.toContainText(me as string); await clean();
  await page.goto('/staff/choices'); await box.check(); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.locator('main')).toContainText('You said yes on'); await expect(box).toBeChecked();
  await page.goto('/admin/pilot'); await expect(page.locator('main')).toContainText(me as string);
  await page.goto('/staff/choices'); await box.uncheck(); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.locator('main')).toContainText('You said no on'); await page.goto('/admin/pilot'); await expect(page.locator('main')).not.toContainText(me as string);
  const mod = await other.newPage(); if (await signInAsDemoModerator(mod)) expect((await other.request.get('/admin/pilot')).status()).toBe(403); // the list is for admins
  await other.close();
});
