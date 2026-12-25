import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F213 (AD-13, AD-14) — an admin reads what the app runs on and what is still open; nobody else can. */
test('an admin reads the numbers, what is still open, and how men earn Man Power', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  };
  await page.goto('/admin'); await page.getByRole('link', { name: 'Numbers the app runs on' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Numbers the app runs on');
  await expect(page.locator('[data-state="open"] li').filter({ hasText: 'Free sessions from one sponsor' })).toContainText('OPEN');
  await expect(page.locator('[data-state="standIn"] li').filter({ hasText: 'Time to undo deleting an account' })).toContainText('30 days');
  await expect(page.locator('[data-state="decided"] li').filter({ hasText: 'Men a grootman walks with' })).toContainText('3 at most');
  await expect(page.locator('main')).toContainText('until the lawyer has signed'); await fits();
  await page.getByRole('link', { name: 'How men earn Man Power' }).click();
  const row = (t: string) => page.getByRole('listitem').filter({ hasText: t });
  await expect(row('Learning:')).toContainText('5 points'); await expect(row('Learning:')).not.toContainText('yet');
  await expect(row('A real-life action')).toContainText('10 points'); await expect(row('A real-life action')).toContainText('Nobody can earn this yet');
  await expect(page.locator('main')).toContainText('25 points a day at most'); await expect(page.locator('main')).toContainText('No admin page shows it'); await fits();
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL });
  try { const m = await other.newPage(); await signInAsDemoModerator(m); for (const u of ['/admin/settings', '/admin/man-power']) expect((await m.request.get(u)).status()).toBe(403); } finally { await other.close(); }
});
