import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** MD-10 from a man's name (L981), at 320 px: found by name with a reason, what he was told, and the way on to a report. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a moderator looks a man up, reads what he was told, and goes on to the open report', async ({ page }) => {
  test.setTimeout(60_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), h = 'mpe_' + randomBytes(4).toString('hex'); await db.connect(); const man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h])).rows[0].id;
  try {
    const p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [man, 'synthetic ' + h])).rows[0].id; await db.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, room_id, reason) VALUES ($1, 'warning', 'post', $2, 'father', 'synthetic rule')`, [man, p]);
    await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason) VALUES ((SELECT id FROM operational.accounts WHERE role = 'member' AND id <> $1 LIMIT 1), 'post', $2, 'father', 'synthetic')`, [man, p]);
    await page.goto('/moderate?why=synthetic'); await page.getByRole('link', { name: 'Look up one man' }).click(); await expect(page.getByLabel('His name in the app')).toBeVisible(); await clean(page); await page.getByLabel('His name in the app').fill('nobody_' + h); await page.getByLabel('Why you look him up').fill('synthetic: a pattern'); await page.getByRole('button', { name: 'Look him up' }).click(); await expect(page.getByRole('alert')).toContainText('No man here has that name now'); expect(new URL(page.url()).search).toBe('');
    await page.getByLabel('His name in the app').fill(h); await page.getByRole('button', { name: 'Look him up' }).click(); await expect(page.getByRole('heading', { level: 1, name: h })).toBeVisible(); expect(page.url()).not.toContain(h); expect(page.url()).not.toContain('pattern'); await expect(page.getByText('synthetic rule')).toBeVisible(); await expect(page.getByText('synthetic ' + h)).toHaveCount(0); await clean(page);
    await page.getByRole('link', { name: /^A post of his, reported/ }).click(); await expect(page.getByText('synthetic ' + h)).toBeVisible();
  } finally { await db.query(`DELETE FROM operational.reports WHERE target_ref IN (SELECT id::text FROM operational.posts WHERE account_id = $1)`, [man]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end(); }
});
