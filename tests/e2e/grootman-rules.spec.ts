import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F158 (GM-27, GM-31) — a grootman reads the rules and says so; then sees what is recorded about him. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};

test('he reads the rules, says so, and finds it in his own record; a changed version asks him again', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`rm_${tag}`, `rg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  const row = async () => (await db.query('SELECT r.version FROM operational.grootman_rules_read r JOIN operational.accounts a ON a.id = r.grootman_id WHERE a.handle = $1', [hg])).rows;
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);

    // a man who is no grootman may read them, and is asked nothing
    await man.goto('/grootman/rules'); await expect(man.getByRole('heading', { name: 'Not settled yet' })).toBeVisible(); for (const t of ['both of you will be told', 'Voice calls', 'Help from AI']) await expect(man.locator('main')).toContainText(t); /* F433 */
    await expect(man.getByRole('button', { name: "I've read the rules" })).toHaveCount(0); await clean(man);
    await man.goto('/grootman/record'); await expect(man.getByRole('status')).toContainText('nothing is recorded about you'); await clean(man);

    await g.goto('/grootman'); await g.getByRole('link', { name: 'Please read the grootman rules' }).click();
    const say = g.getByRole('button', { name: "I've read the rules" }); await expect(say).toBeVisible(); await clean(g);
    await g.route('**/grootman/rules**', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
    await say.click(); await expect(g.getByRole('alert')).toContainText('may not have been saved'); expect(await row()).toEqual([]);
    await g.unroute('**/grootman/rules**'); await say.click();
    await expect(g.getByText(/You read these on/)).toBeVisible(); await expect(say).toHaveCount(0); expect(await row()).toHaveLength(1); await clean(g);

    await g.getByRole('link', { name: /recorded about you/ }).click();
    await expect(g.locator('.log li')).toHaveCount(1); await expect(g.locator('.log')).toContainText('You read the grootman rules');
    await expect(g.locator('main')).not.toContainText(hm); await clean(g);
    await expect(g.getByRole('link', { name: 'Ask us to correct it' })).toHaveAttribute('href', '/settings/contact');

    await db.query('UPDATE operational.grootman_rules_read SET version = 0'); // as if the rules changed since
    await g.goto('/grootman'); await g.getByRole('link', { name: 'The grootman rules changed: please read them' }).click();
    await expect(g.getByRole('heading', { name: 'What changed' })).toBeVisible(); await clean(g);
    await say.click(); await expect(g.getByText(/You read these on/)).toBeVisible();
    await g.goto('/grootman'); await expect(g.getByRole('link', { name: 'Grootman rules', exact: true })).toBeVisible();
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
