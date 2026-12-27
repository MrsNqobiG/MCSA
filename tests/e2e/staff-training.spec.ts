import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';
import cfg from '../../config/moderator-training.v0.json' with { type: 'json' };

/** N61 (L972): a new moderator opens the reports, is sent to his training, does every part, signs, and the reports open. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the queues open only when he has done every part and signed', async ({ page }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), tag = randomBytes(4).toString('hex'); await db.connect();
  const one = async (role: string, h: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, [h, role])).rows[0].id as string;
  try {
    const [him, a, b] = [await one('moderator', 'tr_' + tag), await one('admin', 'tra_' + tag), await one('admin', 'trb_' + tag)], sid = randomBytes(32).toString('base64url');
    await db.query(`INSERT INTO operational.approvals (kind, subject_id, role, reason, asked_by, derived_from, outcome, decided_by, decided_at) VALUES ('give_role', $1, 'moderator', 'synthetic', $2, 'staff_invite', 'approved', $3, now())`, [him, a, b]);
    // the cookie the app gives at sign-in, with a session of his: his name is found on a real one first
    test.skip(!(await signInAsDemoModerator(page)), 'NO SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [sid, him]);
    const c = (await page.context().cookies()).find((x) => /sess|sid/i.test(x.name))!; await page.context().addCookies([{ ...c, value: sid }]);

    await page.goto('/moderate'); await expect(page).toHaveURL(/\/staff\/training$/); await expect(page.locator('main')).toContainText('Finish this before any live queue opens to you.'); await clean(page);
    await page.getByRole('link', { name: 'Read what is written down about you' }).click(); await page.getByRole('button', { name: 'I have read this' }).click(); await expect(page).toHaveURL(/\/staff\/training$/); await expect(page.getByRole('link', { name: 'Read: what is written down about you' })).toBeVisible();
    for (const [i, p] of cfg.parts.entries()) {
      await page.getByRole('link', { name: `${p.title}: not yet` }).click(); if (!i) await clean(page);
      if (!i) { await page.getByLabel(p.answers[p.right ? 0 : 1], { exact: true }).check(); await page.getByRole('button', { name: 'Finish this part' }).click(); await expect(page.getByRole('alert')).toContainText('Not that one.'); await expect(page.getByRole('heading', { name: p.title })).toBeVisible(); await clean(page); }
      await page.getByLabel(p.answers[p.right], { exact: true }).check(); await page.getByRole('button', { name: 'Finish this part' }).click();
      await expect(page.getByRole('status')).toContainText(`Done: ${p.title}.`);
    }
    await page.goto('/review'); await expect(page).toHaveURL(/\/staff\/training$/);
    await page.getByLabel(cfg.sign).check(); await clean(page); await page.getByRole('button', { name: 'Sign', exact: true }).click(); await expect(page.locator('main')).toContainText('The queues are open to you.'); await clean(page);
    await page.goto('/moderate'); await expect(page).toHaveURL(/\/moderate$/); await expect(page.locator('main')).toBeVisible();
  } finally { await db.query(`DELETE FROM operational.approvals WHERE subject_id IN (SELECT id FROM operational.accounts WHERE handle LIKE $1)`, ['tr%\\_' + tag]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', ['tr%\\_' + tag]); await db.end(); }
});
