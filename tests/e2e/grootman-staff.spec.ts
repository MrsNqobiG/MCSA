import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F467 (GM-41) — a grootman who was given a staff role still gets to his men from Your places, and an admin still sees whom he walks with. 320 px, light and dark. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
};
test('a staff role does not part a grootman from his men', async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const mk = () => browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block', baseURL, reducedMotion: 'reduce' }), ctxs = await Promise.all([mk(), mk(), mk()]), [ac, gc, mc] = ctxs, admin = await ac.newPage();
  expect(await signInAsSyntheticAdmin(admin)).toBeTruthy();
  const tag = letters(), [hg, hm] = [`sg_${tag}`, `sm_${tag}`];
  for (const [c, handle] of [[gc, hg], [mc, hm]] as const) expect((await c.request.post('/api/auth/signup', { data: { handle, passphrase: 'synthetic strong pass 1', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }, headers: { origin: baseURL! } })).status()).toBe(200);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await db.query(`UPDATE operational.accounts SET role = 'moderator' WHERE handle = $1`, [hg]);
    const groot = await gc.newPage(); await groot.goto('/?screen=settings');
    await groot.getByRole('link', { name: /Your men/ }).click(); await expect(groot).toHaveURL(/\/grootman$/); await expect(groot.locator('main')).toContainText(hm); await clean(groot);
    await admin.goto('/admin/grootmen/places'); const row = admin.locator(`[data-grootman="${hg}"]`);
    await expect(row).toContainText('Has a staff role, so he gets no new man. Walks with 1 of 3.'); await expect(row.getByRole('button')).toHaveCount(0); await clean(admin);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hg, hm]]); await db.end(); await Promise.all(ctxs.map((c) => c.close())); }
});
