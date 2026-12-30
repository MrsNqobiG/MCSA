import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F438 (GM-44, GM-33) — an admin warns a grootman after a report; he reads it, asks for a second look, and somebody else answers. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};

test('an admin warns him with a note; he keeps his role, asks for a second look, and an admin who did not warn him answers', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`wm_${tag}`, `wg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const [g, a] = await Promise.all([ctxs[1].newPage(), ctxs[2].newPage()]);
    test.skip(!(await signInAsSyntheticAdmin(a)), 'NO SYNTHETIC ADMIN — this test DID NOT RUN');
    await g.goto('/grootman/warning'); await expect(g).toHaveURL(/\/grootman$/); // he has none
    expect((await ctxs[0].request.post('/api/reports', { headers: { origin }, data: { kind: 'member', ref: hg, reason: 'synthetic' } })).ok()).toBeTruthy();
    await a.goto('/admin/grootmen'); const row = a.locator(`[data-paused="${hg}"]`);
    await row.getByText('Warn him').click(); await row.getByLabel('What he should know').fill('Synthetic: answer your men within a week.'); await clean(a);
    await row.getByRole('button', { name: `Send the warning: ${hg}` }).click(); await expect(a.getByRole('status').filter({ hasText: `Sent. ${hg} is told.` })).toBeVisible();
    await expect(row).toContainText('He was warned on'); await expect(row.getByText('Warn him')).toHaveCount(0); const card = a.locator(`[data-warned="${hg}"]`); await expect(card).toContainText('answer your men within a week');

    await g.goto('/?screen=notifs'); await g.getByText('You have a warning about your work').first().click(); await g.waitForURL(/grootman\/warning$/);
    await expect(g.locator('main')).toContainText('answer your men within a week'); await expect(g.locator('main')).not.toContainText(hm); await clean(g);
    await g.getByLabel('What should they know?').fill('Synthetic: my phone was stolen.'); await g.getByRole('button', { name: 'Ask for a second look' }).click();
    await expect(g.getByRole('status')).toContainText('You asked for a second look on'); await g.reload(); await expect(g.locator('main')).toContainText('my phone was stolen'); await expect(g.getByRole('button', { name: 'Ask for a second look' })).toHaveCount(0); await clean(g);

    // the admin who warned him can't answer: not on the page. A man who is no admin can't at all
    await a.goto('/admin/grootmen'); await expect(card).toContainText('my phone was stolen'); await expect(card).toContainText('so another admin answers'); await expect(card.getByRole('button')).toHaveCount(0);
    const w = (await db.query('SELECT w.id FROM operational.grootman_warnings w JOIN operational.accounts x ON x.id = w.grootman_id WHERE x.handle = $1', [hg])).rows[0].id;
    expect((await ctxs[0].request.post('/admin/grootmen?/warnlook', { headers: { origin }, form: { look: w, outcome: 'changes', reason: 'x' } })).status()).toBe(403);
    await db.query('UPDATE operational.grootman_warnings SET warned_by = (SELECT id FROM operational.accounts WHERE handle = $2) WHERE id = $1', [w, hm]); // the warning was given by somebody else
    await a.reload(); await card.getByLabel('Take the warning back').check(); await card.getByLabel('Why. He reads this.').fill('Synthetic: we did not know.'); await clean(a); await card.getByRole('button', { name: `Send the answer about the warning: ${hg}` }).click();
    await expect(a.getByRole('status').filter({ hasText: 'The warning is taken back' })).toBeVisible(); await expect(card).toContainText('The warning was taken back.');

    await g.goto('/grootman'); await expect(g.getByRole('heading', { name: 'Your grootman role is paused' })).toBeVisible(); await g.getByRole('link', { name: 'Read what was written to you' }).click(); await g.waitForURL(/warning$/);
    await expect(g.getByRole('status')).toContainText('The warning is taken back.'); await expect(g.locator('main')).toContainText('we did not know'); await clean(g);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
