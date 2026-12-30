import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator, signInAsSyntheticAdmin, submitForm } from './targets';

/** F366 (N68) — a checked table waits in the list; the admin who checked it can't decide, another one can, and then it is listed as out with both names. Real screens and database, 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('one list, two admins', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const ctx = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), two = await ctx.newPage(), tag = randomBytes(4).toString('hex'), title = `Made-up releases ${tag}`;
  for (const p of [page, two]) await p.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsSyntheticAdmin(two)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    const s = (await db.query(`INSERT INTO operational.studies (tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, opened_at) VALUES ('B', $1, 'x', 'x', 'x', 'x', 'x', 'open', now()) RETURNING id`, [title])).rows[0].id;
    const id = (await db.query(`INSERT INTO operational.research_requests (study_id, code_hash, team, state, question, code, sent_at, runs_out_at) VALUES ($1, $2, 'Made-up team', 'running', 'q', 'SELECT 1', now(), now() + interval '1 day') RETURNING id`, [s, `e2e${tag}`])).rows[0].id;
    await page.goto('/admin'); await page.getByRole('link', { name: /Data releases/ }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Data releases'); await expect(page.locator(`[data-release="${id}"]`)).toHaveCount(0);
    await page.goto(`/admin/studies/request/${id}`); await page.locator('textarea[name="table"]').fill('Group A, 12\nGroup B, 31'); await page.locator('[name="method"]').fill('Made-up data'); await submitForm(page, page.locator('form:has(textarea[name="table"]) button')); await expect(page.locator('textarea[name="table"]')).toHaveCount(0);
    const his = page.locator(`[data-release="${id}"]`), theirs = two.locator(`[data-release="${id}"]`);
    await page.goto('/admin/releases'); await expect(his).toContainText('You sent this, so a different admin must decide.'); await clean(page);
    await two.goto('/admin/releases'); await expect(theirs).toContainText('You can decide this one.'); await theirs.getByRole('link').click(); await expect(two).toHaveURL(new RegExp(id)); await two.waitForLoadState(); /* or the press would wait for this page's own load */ await submitForm(two, two.getByRole('button', { name: /release|let it out|give/i }).first());
    await two.goto('/admin/releases'); await expect(theirs).toHaveAttribute('data-state', 'out'); const names = (await db.query('SELECT a.handle AS one, b.handle AS two FROM operational.research_requests r JOIN operational.accounts a ON a.id = r.checked_by JOIN operational.accounts b ON b.id = r.released_by WHERE r.id = $1', [id])).rows[0];
    expect(names.one).not.toBe(names.two); await expect(theirs).toContainText(`Checked by ${names.one}, agreed by ${names.two}.`); await clean(two);
    const mod = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), m = await mod.newPage(); if (await signInAsDemoModerator(m)) expect((await mod.request.get('/admin/releases')).status()).toBe(403); await mod.close();
  } finally { await db.query('DELETE FROM operational.studies WHERE title = $1', [title]); await db.end(); await ctx.close(); }
});
