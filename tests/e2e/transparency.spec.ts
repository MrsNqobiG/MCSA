import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F230 (N69) — with only a few made-up rows, nothing may be shown and nothing can be sent. Real screens and database, 320 px. The rules: tests/tier1/transparency.test.ts. */
test('an admin opens the report from the admin page; small numbers stay hidden and there is nothing to send; a moderator may not open it', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), m = await other.newPage(); if (await signInAsDemoModerator(m)) expect((await other.request.get('/admin/transparency')).status()).toBe(403); await other.close();
  await page.goto('/admin'); await page.getByRole('link', { name: /Transparency report/ }).click(); const months = page.getByLabel('Which months'); await months.selectOption({ index: 3 }); await page.getByRole('button', { name: 'Show', exact: true }).click();
  await expect(page.locator('[data-draft]')).toHaveCount(1); await expect(page.locator('[data-figure="banned"]')).toContainText('Not shown'); await expect(months).toHaveValue((await page.locator('[data-draft]').getAttribute('data-draft'))!);
  await expect(page.locator('main')).toContainText('There is nothing that can be shown'); await expect(page.getByRole('button', { name: 'Send to a second admin' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});

test('F254: one admin sends it, he cannot agree to it himself, a different admin says yes; then anybody can read it', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const ctx = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), two = await ctx.newPage(), tag = Math.random().toString(36).slice(2, 9);
  for (const p of [page, two]) await p.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsSyntheticAdmin(two)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const mine = (await db.query('SELECT id FROM operational.transparency_reports')).rows.map((r) => r.id);
  try {
    await page.goto('/admin/transparency'); const q = (await page.getByLabel('Which months').locator('option').nth(2).getAttribute('value'))!, day = `${q.slice(0, 4)}-${String(Number(q.slice(6)) * 3 - 1).padStart(2, '0')}-10`;
    await db.query('DELETE FROM operational.transparency_reports WHERE quarter = $1', [q]); // left by an earlier run
    await db.query(`WITH m AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'tw_${tag}_' || i, 'member', 'x' FROM generate_series(1, 12) i RETURNING id) INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, reason, decided_by, created_at) SELECT id, 'warning', 'post', gen_random_uuid(), 'synthetic', id, $1::date FROM m`, [day]);
    await page.getByLabel('Which months').selectOption(q); await page.getByRole('button', { name: 'Show', exact: true }).click(); const draft = page.locator('[data-draft]'); await expect(draft.locator('[data-figure="warned"] dd')).toHaveText(/^\d+$/);
    await page.getByRole('button', { name: 'Send to a second admin' }).click(); await expect(page.getByRole('status')).toBeVisible(); const his = page.locator(`[data-report="${q}"]`).first(); await expect(his).toContainText('A different admin must decide this.'); await expect(his.getByRole('button', { name: 'Agree and make it public' })).toHaveCount(0);
    await two.goto('/admin/transparency'); const theirs = two.locator(`[data-report="${q}"]`).first(); await expect(theirs.locator('[data-figure="warned"] dd')).toHaveText(/^\d+$/); await theirs.getByRole('button', { name: 'Agree and make it public' }).click(); await expect(two.locator(`[data-report="${q}"]`).first()).toHaveAttribute('data-state', 'agreed');
    const out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 640 } }), anyone = await out.newPage(); // F262 (N78): signed out, no scripts
    await anyone.goto('/transparency'); const open = anyone.locator(`[data-release="${q}"]`); await expect(open).toContainText('Why: so anybody can see'); if ((await open.locator('details').getAttribute('open')) === null) await open.locator('summary').click();
    await expect(open.locator('[data-figure="warned"] dd')).toHaveText(/^\d+$/); await expect(open.locator('[data-figure="banned"] dd')).toHaveText('Not shown');
    const staff = (await db.query('SELECT a.handle FROM operational.transparency_reports t JOIN operational.accounts a ON a.id IN (t.sent_by, t.decided_by) WHERE t.quarter = $1', [q])).rows.map((r) => r.handle); expect(staff).toHaveLength(2); for (const h of staff) expect(await anyone.content()).not.toContain(h);
    expect(await anyone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); await out.close();
    expect((await db.query('SELECT outcome, sent_by <> decided_by AS two FROM operational.transparency_reports WHERE quarter = $1', [q])).rows).toEqual([{ outcome: 'agreed', two: true }]);
    expect((await new AxeBuilder({ page: two }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await two.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  } finally { await db.query('DELETE FROM operational.transparency_reports WHERE NOT (id = ANY($1))', [mine]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`tw_${tag}_%`]); await db.end(); await ctx.close(); }
});
