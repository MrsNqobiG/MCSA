import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F175 (GM-43) — an admin writes down a talk with a grootman, plans the next, and reads both back. Real screens, synthetic men. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('nothing planned, a slip that keeps his words, saved, planned; a man never opens the page', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  const tag = randomBytes(4).toString('hex'), [man, groot] = [`sm_${tag}`, `sg_${tag}`], mc = await browser.newContext({ ignoreHTTPSErrors: true, baseURL });
  try {
    const admin = await signInAsSyntheticAdmin(page); test.skip(!admin || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    for (const handle of [groot, man]) expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    expect((await mc.request.get('/admin/grootmen/support')).status()).toBe(403);
    const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    try { await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'test' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [man, groot]); } finally { await db.end(); }

    await page.goto('/admin/grootmen'); await page.getByRole('link', { name: 'Support talks with grootmen' }).click();
    const row = page.locator(`[data-grootman="${groot}"]`); await expect(row).toContainText('Nothing planned.'); await expect(row).toContainText('Walks with 1 man.'); await expect(page.locator('main')).not.toContainText(man); await clean(page);
    const day = (n: number) => new Date(Date.now() + 2 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
    await row.getByText('Write down a talk, or plan one').click(); await row.getByLabel('Note about him').fill('Wants fewer evenings.'); await row.getByLabel('Day of the next talk').fill(day(7)); await row.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert')).toContainText('Give the day you spoke'); await expect(row.getByLabel('Note about him')).toHaveValue('Wants fewer evenings.'); await clean(page);
    await row.getByLabel('Day you spoke').fill(day(0)); await row.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status')).toHaveText('Saved.'); await expect(row).toContainText('Planned.'); await expect(row.locator('blockquote')).toHaveText('Wants fewer evenings.'); await expect(row).toContainText(`by ${admin}`); await clean(page);
    await page.reload(); await expect(row.locator('blockquote')).toHaveText('Wants fewer evenings.');
  } finally { await mc.close(); }
});
