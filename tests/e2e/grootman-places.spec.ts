import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F382 (GM-41) — an admin gives a grootman one place: he is full, and he reads his number on his own page. 320 px, light and dark. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
};
test('a grootman gets one place, and is full', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); const mk = () => browser.newContext({ ...VP, baseURL, reducedMotion: 'reduce' }), ctxs = await Promise.all([mk(), mk(), mk()]), [ac, gc, mc] = ctxs, admin = await ac.newPage();
  test.skip(!(await signInAsSyntheticAdmin(admin)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const join = async (c: BrowserContext, handle: string) => expect((await c.request.post('/api/auth/signup', { data: { handle, passphrase: 'synthetic strong pass 1', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }, headers: { origin: baseURL! } })).status()).toBe(200);
  const s = randomBytes(4).toString('hex').replace(/[0-9]/g, (d) => 'ghijklmnop'[Number(d)]), [hg, hm] = [`pg_${s}`, `pm_${s}`]; await join(gc, hg); await join(mc, hm);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await admin.goto('/admin/grootmen'); await admin.getByRole('link', { name: 'Grootmen and their places' }).click(); const row = admin.locator(`[data-grootman="${hg}"]`); await expect(row).toContainText('Has room. Walks with 1 of 3.'); await clean(admin);
    await row.getByLabel(`Places for ${hg}`).selectOption('1'); await row.getByRole('button', { name: `Save the places: ${hg}` }).click(); await expect(admin.getByRole('status')).toHaveText('Saved.'); await expect(row).toContainText('Full. Walks with 1 of 1.');
    await admin.reload(); await expect(row.getByLabel(`Places for ${hg}`)).toHaveValue('1'); await clean(admin);
    const groot = await gc.newPage(); await groot.goto('/grootman'); await expect(groot.locator('main')).toContainText('You walk with one man. The team set 1 as the most for you.'); await clean(groot);
    expect((await mc.request.get('/admin/grootmen/places')).status()).toBe(403);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hg, hm]]); await db.end(); await Promise.all(ctxs.map((c) => c.close())); }
});
