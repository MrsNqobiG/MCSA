import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F159 (N53, GM-11) — his men, and one man: only what that man shows. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};

test('one of his men: what he shows on his profile and the Wins wall, and nothing once the pair ends', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`vm_${tag}`, `vg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    await g.goto(`/grootman/${id}`); await expect(g.getByText(/^Together since/)).toBeVisible();
    await expect(g.getByRole('heading', { name: 'His wins' })).toHaveCount(0); await expect(g.getByRole('link', { name: 'Message him' })).toHaveCount(0); await clean(g);

    // he posts a win on the real screen, and shows his province and a language
    await man.goto('/wins/new'); const box = man.getByLabel(/win/i).first(); await expect(man.getByRole('button', { name: /^Post/ })).toBeEnabled();
    await man.getByText('Money & hustle').click(); await box.fill('synthetic: fixed the gate'); await man.getByRole('button', { name: /^Post/ }).click(); await expect(man).toHaveURL(/\/wins(\?|$)/);
    await db.query(`INSERT INTO operational.profiles (account_id, shown_province, languages) SELECT id, 'Limpopo', '{isiZulu}' FROM operational.accounts WHERE handle = $1 ON CONFLICT (account_id) DO UPDATE SET shown_province = EXCLUDED.shown_province, languages = EXCLUDED.languages`, [hm]);
    await db.query(`WITH t AS (INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id, opened_by) INSERT INTO operational.dm_messages (thread_id, sender_id, body) SELECT id, opened_by, 'synthetic: not for the list' FROM t`, [hm, hg]);

    await g.goto('/grootman'); const card = g.getByRole('link', { name: new RegExp(hm) });
    await expect(card).toContainText('You last wrote to each other'); await expect(card).not.toContainText('not for the list'); await clean(g);
    await card.click();
    await expect(g.locator('main')).toContainText('Speaks isiZulu · Limpopo');
    await expect(g.locator('[data-win]')).toHaveCount(1); await expect(g.locator('[data-win]')).toContainText('synthetic: fixed the gate'); await clean(g);
    await g.getByRole('link', { name: 'Message him' }).click(); await expect(g).toHaveURL(/messages/);

    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [id]);
    expect((await g.goto(`/grootman/${id}`))!.status()).toBe(404);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
