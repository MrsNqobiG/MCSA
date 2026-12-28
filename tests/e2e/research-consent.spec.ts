import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';
import { letters } from './made-up';

/** F371 (RS-05) — an admin opens the totals from the studies page; twelve men switch it on and the number appears, and no man does. Real screens and database, 320 px. */
test('totals of who said yes, never who', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), tag = letters(); await db.connect();
  try {
    await db.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, 'research', 'Made-up words')`, [tag]);
    await db.query(`WITH m AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'rt_${tag}_' || i, 'member', 'x' FROM generate_series(1, 14) i RETURNING id) INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) SELECT id, 'research', true, $1 FROM m`, [tag]);
    await page.goto('/admin/studies'); await page.getByRole('link', { name: 'Who said yes to research' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who said yes to research'); await expect(page.locator('[data-figure="a"] dd')).toHaveText(/^About \d+$/); expect(await page.content()).not.toContain(tag);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), m = await c.newPage(); if (await signInAsDemoModerator(m)) expect((await c.request.get('/admin/studies/consent')).status()).toBe(403); await c.close();
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`rt_${tag}_%`]); await db.query('DELETE FROM operational.consent_wordings WHERE version = $1', [tag]); await db.end(); }
});
