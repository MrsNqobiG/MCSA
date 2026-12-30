import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F171 (AD-03, AD-05) — an admin sees who has access, shows one number with a reason, and saves what the register says. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a registration that is due is looked up again, and the list says so', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const ec = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), expert = await signInAsSyntheticExpert(await ec.newPage());
  test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  expect((await ec.request.get('/admin/access')).status()).toBe(403); await ec.close();
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { await db.query(`UPDATE operational.verification_decisions SET decided_at = now() - interval '7 months' WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [expert]); } finally { await db.end(); }

  const admin = await signInAsSyntheticAdmin(page); expect(admin).toBeTruthy();
  await page.goto('/admin'); await page.getByRole('link', { name: /Who has access/ }).click();
  const due = page.locator(`[data-due="${expert}"]`); await expect(due).toBeVisible(); await expect(page.locator('main')).toContainText(admin as string); await clean(page);
  await due.getByLabel('Why you need his number').fill('synthetic six month check'); await due.getByRole('button', { name: 'Show the number' }).click();
  await expect(due.getByRole('status')).toContainText('Registration number:'); await clean(page);
  await due.getByLabel('Still registered').check(); await due.getByLabel('Note (he can read this; never the number)').fill('synthetic: found him'); await due.getByRole('button', { name: 'Save the check' }).click();
  await expect(page.getByRole('status')).toContainText('Saved. His next check is due in 6 months.'); await expect(due).toHaveCount(0);
  await expect(page.locator('li', { hasText: expert as string })).toContainText('still registered'); await clean(page);
});
