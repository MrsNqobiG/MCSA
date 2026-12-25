import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F187 (AD-01) — an admin reads what each role can see; two answers are tried on the real pages; a moderator is refused. */
test('an admin reads the table from Who has access; it says what the app does', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin/access'); await page.getByRole('link', { name: 'What each role can see' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What each role can see');
  const row = (name: string) => page.getByRole('region', { name });
  await expect(row('Help requests, and the messages in them')).toContainText(/Professional\s*Only his own\s*Moderator\s*No\s*Admin\s*No/);
  await expect(row("Requests to the brother's fund")).toContainText(/Moderator\s*No\s*Admin\s*Yes/);
  expect((await page.request.get('/expert')).status()).toBe(403); expect((await page.request.get('/admin/fund')).status()).toBe(200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  const mod = await browser.newContext({ ignoreHTTPSErrors: true, baseURL });
  try { const m = await mod.newPage(); await signInAsDemoModerator(m); expect((await m.request.get('/admin/roles')).status()).toBe(403); expect((await m.request.get('/admin/fund')).status()).toBe(403); } finally { await mod.close(); }
});
