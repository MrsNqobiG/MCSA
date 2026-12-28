import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';
import { letters } from './made-up';

/** F374 (N74) — men got a grootman; one admin sends the report, another agrees, and then a stranger without scripts reads "About 10", and not before. Real screens and database, 320 px. */
test('what men did: public once two admins agreed, rounded, and only men who said yes', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const ctx = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), two = await ctx.newPage(), tag = letters();
  for (const p of [page, two]) await p.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsSyntheticAdmin(two)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); let q = '';
  const out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 640 } }), anyone = await out.newPage();
  try {
    // the oldest of the four quarters: the other report test uses the third
    await page.goto('/admin/transparency'); q = (await page.getByLabel('Which months').locator('option').nth(3).getAttribute('value'))!; const day = `${q.slice(0, 4)}-${String(Number(q.slice(6)) * 3 - 1).padStart(2, '0')}-10`, his = `[data-quarter="${q}"]`;
    await db.query('DELETE FROM operational.transparency_reports WHERE quarter = $1', [q]); // left by an earlier run
    await db.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, 'research', 'Made-up words')`, [tag]);
    await db.query(`WITH m AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'iw_${tag}_' || i, 'member', 'x' FROM generate_series(1, 13) i RETURNING id, handle), g AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'ig_${tag}_' || i, 'member', 'x' FROM generate_series(1, 13) i RETURNING id, handle),
      c AS (INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) SELECT id, 'research', true, $2 FROM m) INSERT INTO operational.mentorship (member_id, grootman_id, source, status, created) SELECT m.id, g.id, 'e2e', 'ended', $1::date FROM m JOIN g ON substr(g.handle, 3) = substr(m.handle, 3)`, [day, tag]);
    await page.getByLabel('Which months').selectOption(q); await page.getByRole('button', { name: 'Show', exact: true }).click(); await expect(page.locator('[data-draft] [data-figure="got_grootman"] dd')).toHaveText('About 10');
    await page.getByRole('button', { name: 'Send to a second admin' }).click(); await expect(page.getByRole('status')).toBeVisible(); await anyone.goto('/indicators'); await expect(anyone.getByRole('heading', { level: 1 })).toHaveText('What men did'); await expect(anyone.locator(his), 'one admin is not enough').toHaveCount(0);
    await two.goto('/admin/transparency'); await two.locator(`[data-report="${q}"]`).first().getByRole('button', { name: 'Agree and make it public' }).click(); await expect(two.locator(`[data-report="${q}"]`).first()).toHaveAttribute('data-state', 'agreed');
    await anyone.goto('/transparency'); await anyone.getByRole('link', { name: 'What men did with other people' }).click(); await expect(anyone.locator(`${his} [data-figure="got_grootman"] dd`)).toHaveText('About 10'); await expect(anyone.locator(`${his} [data-figure="asked_pro"] dd`)).toHaveText('Not shown'); expect(await anyone.content()).not.toContain(tag);
    expect(await anyone.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); await page.goto('/indicators'); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  } finally { await out.close(); if (q) await db.query('DELETE FROM operational.transparency_reports WHERE quarter = $1', [q]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1 OR handle LIKE $2', [`iw_${tag}_%`, `ig_${tag}_%`]); await db.query('DELETE FROM operational.consent_wordings WHERE version = $1', [tag]); await db.end(); await ctx.close(); }
});
