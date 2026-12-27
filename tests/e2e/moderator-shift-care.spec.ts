import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** N58, MD-03, MD-13, N61 (L973 to L975) on real screens: a break and how he is, what came in at night, and the review queue that a colleague has. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const NO_DB = 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN';
test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), NO_DB); });

test('N58: he takes ten, a colleague has the queue, he comes back, says how he was and clears it', async ({ browser, baseURL }) => {
  test.setTimeout(90_000); const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), h = 'mc_' + randomBytes(4).toString('hex'), me = 'mm_' + randomBytes(4).toString('hex'); await db.connect();
  // a moderator of his own: the demo one is shared, and another file ending his shift, or his break here, would reach into the other's test
  const page = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  try {
    expect((await page.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBe(true);
    await db.query(`UPDATE operational.accounts SET role = 'moderator', mfa_totp_enc = 'x' WHERE handle = $1`, [me]);
    await page.goto('/staff/shift'); if (await page.getByRole('button', { name: 'Start shift' }).isVisible()) await page.getByRole('button', { name: 'Start shift' }).click();
    await expect(page.getByText('You are on since')).toBeVisible(); await expect(page.getByRole('heading', { name: 'How it is for you' })).toBeVisible(); await clean(page);
    await db.query(`WITH a AS (INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, 'moderator', 'x', 'x') RETURNING id) INSERT INTO operational.staff_shifts (account_id) SELECT id FROM a`, [h]);
    await page.getByRole('link', { name: 'A break, how you are, and support' }).click(); await expect(page).toHaveURL(/\/staff\/shift\/care$/); await clean(page);
    await page.getByRole('button', { name: 'Take ten' }).click(); await expect(page.getByRole('heading', { name: 'You are on a break' })).toBeVisible(); await clean(page);
    await page.goto('/review?why=synthetic'); await expect(page.locator('main')).toContainText('Take ten. The queue holds.'); await expect(page.locator('article')).toHaveCount(0);
    await page.getByRole('link', { name: "I'm back" }).click(); await page.getByRole('button', { name: "I'm back" }).click(); await expect(page.getByRole('heading', { name: 'How it is for you' })).toBeVisible();
    await page.goto('/review?why=synthetic'); await expect(page.locator('main')).not.toContainText('Take ten.');
    await page.goto('/staff/shift/care'); await page.getByLabel('That was heavy').check(); await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Thank you for saying.')).toBeVisible(); await expect(page.locator('main')).toContainText("You don't have to carry it alone."); await clean(page);
    await page.getByRole('button', { name: 'Clear my answers' }).click(); await expect(page.getByText('Your answers are gone.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'What you said before' })).toHaveCount(0);
  } finally { await page.context().close(); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1::text[])', [[h, me]]); await db.end(); }
});

test('MD-13: he reads what came in while nobody was on, keeps one and removes one with a rule', async ({ page }) => {
  test.setTimeout(90_000); const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), h = 'mw_' + randomBytes(4).toString('hex'); await db.connect();
  try {
    const man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h])).rows[0].id;
    const rally = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, rally_answer, rally_answered_at, rally_opened_at) VALUES ($1, 'father', 'synthetic rally', 'yes', now(), now() - interval '9 days') RETURNING id`, [man])).rows[0].id;
    for (const [body, d] of [[`${h} keep me`, 8], [`${h} buy this now`, 7]] as const) await db.query(`INSERT INTO operational.posts (account_id, room_id, parent_id, body, created_at) VALUES ($1, 'father', $2, $3, now() - make_interval(days => $4))`, [man, rally, body, d]);
    await page.goto('/moderate/unchecked'); await expect(page).toHaveURL(/\/moderate$/); await page.getByLabel('Why are you opening this queue?').fill('synthetic'); await page.getByRole('button', { name: 'Open queue' }).click();
    await page.getByRole('link', { name: 'Words nobody checked yet' }).click(); const one = (t: string) => page.locator('[data-word]').filter({ hasText: `${h} ${t}` });
    await expect(one('keep me')).toBeVisible(); await clean(page); await one('keep me').getByRole('button', { name: /^Keep it: number/ }).click(); await expect(page.getByRole('status')).toContainText('Kept.'); await expect(one('keep me')).toHaveCount(0);
    await one('buy this now').getByText(/^Remove number/).click(); await one('buy this now').getByRole('button', { name: /^Remove it/ }).click(); await expect(page.getByRole('alert')).toContainText('pick a rule'); await clean(page);
    await one('buy this now').getByLabel('The rule he broke').selectOption('selling'); await one('buy this now').getByRole('button', { name: /^Remove it/ }).click(); await expect(page.getByRole('status')).toContainText('He is told why'); await expect(one('buy this now')).toHaveCount(0);
  } finally { await db.query(`DELETE FROM operational.reports WHERE target_ref IN (SELECT id::text FROM operational.posts WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1))`, [h]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [h]); await db.end(); }
});
