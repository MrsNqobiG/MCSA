import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/** F359 (PR-47, AD-05) — his registration lapsed: an admin stops his work, he sends a newer paper, and a person still has to say yes. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('stopped for a lapsed registration, and back only through a person', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 320, height: 640 });
  const ec = await browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect(await signInAsSyntheticAdmin(page)).toBeTruthy(); await page.goto('/admin/access');
    const row = page.locator('li', { hasText: `Stop or end the role of ${expert}` }); await row.getByText(`Stop or end the role of ${expert}`).click(); await clean(page);
    await row.getByLabel('His registration lapsed').check(); await row.getByLabel('Why').fill('synthetic: not on the register this year'); await submitForm(page, row.getByRole('button', { name: 'Save this for' }));
    await expect(page.getByRole('status')).toContainText('Done. It holds from now'); await expect(page.locator('li', { hasText: expert as string }).filter({ hasText: 'his registration lapsed' })).toContainText('not on the register this year');
    expect((await ec.request.get('/expert/bookings')).status()).toBe(403);
    const { default: pg } = await import('pg'), { randomBytes } = await import('node:crypto'), sid = randomBytes(32).toString('base64url'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    try {
      await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) SELECT $1, id, now() + interval '1 hour' FROM operational.accounts WHERE handle = $2`, [sid, expert]);
      const kept = (await page.context().cookies()).find((c) => c.httpOnly)!; await ec.addCookies([{ ...kept, value: sid }]); // he signs in again
      await e.goto('/staff/ended'); await expect(e.locator('main')).toContainText('because your registration lapsed'); await clean(e);
      await e.getByLabel('PDF, JPG or PNG').setInputFiles({ name: 'card.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nsynthetic\n') }); await submitForm(e, e.getByRole('button', { name: 'Send this paper' }));
      await expect(e.getByRole('status')).toContainText('Your paper is in.'); await expect(e.getByRole('button', { name: 'Send this paper' })).toHaveCount(0); await clean(e);
      expect((await db.query('SELECT a.role, a.expert_status, c.kind FROM operational.accounts a JOIN operational.expert_credentials c ON c.account_id = a.id WHERE a.handle = $1', [expert])).rows).toContainEqual({ role: 'expert', expert_status: 'pending', kind: 'renewal' });
      expect((await ec.request.get('/expert/bookings', { maxRedirects: 0 })).status()).not.toBe(200);
      await page.goto('/admin/access'); await expect(page.locator('li', { hasText: expert as string }).filter({ hasText: 'his registration lapsed' })).toContainText('He sent a newer paper');
    } finally { await db.end(); }
  } finally { await ec.close(); }
});
