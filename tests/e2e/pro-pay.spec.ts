import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F351 (N51): a professional reaches his counts from his sessions, reads what is counted, and nobody else gets in. 320 px, large text. */
test('empty first, then a session he held', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 }); const me = await signInAsSyntheticExpert(page); test.skip(!me || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]); };
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await c.request.get('/expert/pay', { maxRedirects: 0 })).status()).not.toBe(200); await c.close();
  await page.goto('/expert/bookings'); await page.getByRole('link', { name: 'My pay' }).click(); const main = page.locator('main'); await expect(main).toContainText('Nothing is paid through MCSA yet.'); await expect(main).toContainText('Nothing to count yet'); await clean();
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Mon', '08:00', now() - interval '2 hours', 'confirmed' FROM (SELECT id FROM operational.accounts WHERE role = 'member' LIMIT 1) m, operational.accounts e WHERE e.handle = $1`, [me]); } finally { await db.end(); }
  await page.reload(); await expect(page.locator('[data-month]').first()).toContainText(/Sessions held\s*1/); await clean(); await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await clean();
});
