import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F183 (N72, MD-25) — an admin takes a role away with a reason; the person is signed out, comes back as a man and reads why. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the role ends at once, for him and for men', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const ec = await browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const admin = await signInAsSyntheticAdmin(page); expect(admin).toBeTruthy(); expect((await ec.request.get('/expert/bookings')).status()).toBe(200);
    await page.goto('/admin/access'); await expect(page.locator('li', { hasText: admin as string }).first()).toContainText('This is you.');
    const row = page.locator('li', { hasText: `Take the role away from ${expert}` }); await row.getByText(`Take the role away from ${expert}`).click(); await clean(page);
    await row.getByLabel('Why').fill('synthetic: left the team'); await row.getByRole('button', { name: 'Take the role away' }).click();
    await expect(page.getByRole('status')).toContainText('Done. The role is taken away'); await expect(row).toHaveCount(0); await expect(page.locator('li', { hasText: expert as string })).toContainText('synthetic: left the team'); await clean(page);
    expect((await ec.request.get('/expert/bookings')).status()).toBe(403); expect((await ec.request.get('/staff/ended')).status()).toBe(401); // signed out everywhere
    const { default: pg } = await import('pg'), { randomBytes } = await import('node:crypto'), sid = randomBytes(32).toString('base64url'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    try { await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) SELECT $1, id, now() + interval '1 hour' FROM operational.accounts WHERE handle = $2`, [sid, expert]); } finally { await db.end(); }
    const kept = (await page.context().cookies()).find((c) => c.httpOnly)!; await ec.addCookies([{ ...kept, value: sid }]); // he signs in again
    await e.goto('/?screen=notifs'); await expect(e.locator('main')).toContainText('Your staff role has ended.');
    await e.goto('/staff/ended'); await expect(e.locator('main')).toContainText('synthetic: left the team'); await expect(e.locator('main')).not.toContainText(admin as string); await clean(e);
    expect((await ec.request.get('/expert/bookings')).status()).toBe(403);
  } finally { await ec.close(); }
});
