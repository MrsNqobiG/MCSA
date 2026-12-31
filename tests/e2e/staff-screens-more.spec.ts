import { randomBytes } from 'node:crypto';
import { test, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import cfg from '../../config/moderator-training.v0.json' with { type: 'json' };
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** L997 — the parts of the staff screens the first tests left out: a moderator says no, nothing but spaces is typed, a number is not on the
 *  register, the professionals talk to each other, and a new moderator stops half-way. The rules behind them are held in tests/tier1; here is what he sees. */
const NONE = 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN', at = { ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } };
const database = async () => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return db; };
const expert = async (browser: Browser, baseURL?: string) => { const ctx = await browser.newContext({ ...at, baseURL }), page = await ctx.newPage(); return { ctx, page, name: await signInAsSyntheticExpert(page) }; };
const idOf = async (db: pg.Client, handle: string) => (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id as string;
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);

test('earlier versions of a post: spaces are no reason, and a no reaches the professional with its reason and without the words', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); test.skip(!process.env.PG_URL_OWNER, NONE); await page.setViewportSize(at.viewport);
  const db = await database(), pro = await expert(browser, baseURL), t = randomBytes(4).toString('hex'); let man = '';
  try {
    test.skip(!pro.name || !(await signInAsDemoModerator(page)), NONE);
    man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, ['sm_' + t])).rows[0].id;
    const post = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, edited_at) VALUES ($1, 'father', $2, now()) RETURNING id`, [man, 'as it is now ' + t])).rows[0].id; await db.query('INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, $3)', [post, man, 'as it was ' + t]);
    // the professional gives no reason: nothing is asked
    const p = pro.page; await p.goto(`/posts/${post}`); await p.getByRole('link', { name: 'Ask for the earlier versions' }).click(); const asks = async () => (await db.query('SELECT outcome FROM operational.edit_asks WHERE post_id = $1', [post])).rows;
    await p.getByLabel(/^Why you need it/).fill('   '); await p.getByRole('button', { name: 'Ask the moderators' }).click(); await expect(p.getByRole('alert')).toBeVisible(); expect(await asks()).toEqual([]);
    await p.getByLabel(/^Why you need it/).fill('synthetic reason ' + t); await p.getByRole('button', { name: 'Ask the moderators' }).click(); await expect(p.getByRole('status')).toContainText('Asked.');

    await page.goto('/moderate/edits?why=synthetic'); await page.getByRole('link', { name: new RegExp(`^${pro.name}`) }).last().click(); await expect(page.locator('[data-version]')).toContainText('as it was ' + t);
    for (const button of [/^Send this version/, /^Say no$/]) { await page.getByLabel('Your reason').fill('   '); await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: button }).click()]); await expect(page.getByRole('alert')).toHaveText('Write why first. Nothing was sent.'); expect(await asks()).toEqual([{ outcome: null }]); }
    await page.getByLabel('Your reason').fill('The post says enough.'); await page.getByRole('button', { name: 'Say no', exact: true }).click(); await expect(page.getByRole('status')).toBeVisible(); await expect(page.getByRole('status')).not.toContainText('Sent.'); expect(await asks()).toEqual([{ outcome: 'refused' }]);

    await p.goto('/expert/edits'); const row = p.locator('[data-ask]').first(); await expect(row).toHaveAttribute('data-state', 'refused'); await expect(row).toContainText('The post says enough.'); await expect(row.getByRole('link')).toHaveCount(0); await fits(p);
    await p.goto(`/expert/edits/${await row.getAttribute('data-ask')}`); await expect(p.locator('main')).toContainText('There is nothing to read here.'); await expect(p.locator('body')).not.toContainText('as it was ' + t);
  } finally { if (man) await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end(); await pro.ctx.close(); }
});

test('who has access: a number that is not on the register is written down, he can read it, and nothing happens to his account by itself', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); test.skip(!process.env.PG_URL_OWNER, NONE); await page.setViewportSize(at.viewport); const db = await database(), pro = await expert(browser, baseURL);
  try {
    test.skip(!pro.name || !(await signInAsSyntheticAdmin(page)), NONE); const name = pro.name as string, id = await idOf(db, name);
    await db.query(`UPDATE operational.verification_decisions SET decided_at = now() - interval '7 months' WHERE account_id = $1`, [id]);
    await page.goto('/admin/access'); const due = page.locator(`[data-due="${name}"]`); await due.getByLabel('Not found on the register').check(); await due.getByLabel(/^Note/).fill('   '); await due.getByRole('button', { name: `Save the check of ${name}` }).click();
    await expect(page.getByRole('alert')).toBeVisible(); expect((await db.query('SELECT 1 FROM operational.register_checks WHERE account_id = $1', [id])).rowCount).toBe(0);
    await due.getByLabel('Not found on the register').check(); await due.getByLabel(/^Note/).fill('synthetic: not on the list'); await due.getByRole('button', { name: `Save the check of ${name}` }).click();
    await expect(page.getByRole('status')).toContainText('Saved.'); await expect(due).toHaveCount(0); await expect(page.locator('li', { hasText: name })).toContainText('not found on the register'); await expect(page.locator('main')).toContainText('tell the operator today'); await fits(page);
    await pro.page.goto('/expert/registration'); await expect(pro.page.locator('main')).toContainText('Your registration was not on the register that day.'); await expect(pro.page.locator('main')).toContainText('synthetic: not on the list'); await fits(pro.page);
    expect((await db.query('SELECT expert_status FROM operational.accounts WHERE id = $1', [id])).rows[0].expert_status).toBe('verified'); expect((await pro.page.request.get('/expert/bookings')).status()).toBe(200);
  } finally { await db.end(); await pro.ctx.close(); }
});

test("the professionals' huddle: one writes, another reads it; spaces are not sent; a moderator is not let in", async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); test.skip(!process.env.PG_URL_OWNER, NONE); await page.setViewportSize(at.viewport); const db = await database(), [a, b] = [await expert(browser, baseURL), await expert(browser, baseURL)], t = randomBytes(4).toString('hex');
  try {
    test.skip(!a.name || !b.name || !(await signInAsDemoModerator(page)), NONE); const main = a.page.locator('main[data-screen-code="PR-53"]'), words = () => db.query(`SELECT huddle FROM operational.staff_huddle_words WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [a.name]);
    await a.page.goto('/expert/huddle'); await main.getByLabel('To the huddle').fill('   '); await main.getByRole('button', { name: 'Send to the huddle' }).click(); await expect(main.getByRole('alert')).toHaveText('Write something first.'); expect((await words()).rows).toEqual([]);
    await main.getByLabel('To the huddle').fill('synthetic ' + t); await main.getByRole('button', { name: 'Send to the huddle' }).click(); await expect(main.getByRole('status')).toHaveText('Sent.'); await expect(main.getByLabel('To the huddle')).toHaveValue(''); await fits(a.page); expect((await words()).rows).toEqual([{ huddle: 'pros' }]);
    await b.page.goto('/expert/huddle'); await expect(b.page.locator('[data-word]').filter({ hasText: 'synthetic ' + t })).toContainText(a.name as string);
    expect((await page.goto('/expert/huddle'))!.status()).toBe(403); await expect(page.locator('body')).not.toContainText('synthetic ' + t); await page.goto('/staff/huddle'); await expect(page.locator('main[data-screen-code="X-42"]')).toBeVisible(); await expect(page.locator('main')).not.toContainText('synthetic ' + t);
  } finally { await db.query(`DELETE FROM operational.staff_huddle_words WHERE body = $1`, ['synthetic ' + t]); await db.end(); await Promise.all([a.ctx.close(), b.ctx.close()]); }
});

test('the training: he stops half-way, signs in again another day, and goes on where he was; the queues stay shut until then', async ({ page }) => {
  test.setTimeout(120_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), NONE); await page.setViewportSize(at.viewport); const db = await database(), t = randomBytes(4).toString('hex');
  try {
    const one = async (role: string, h: string) => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, [`${h}_${t}`, role])).rows[0].id as string, him = await one('moderator', 'sh'), boss = await one('admin', 'sha'), two = await one('admin', 'shb');
    await db.query(`INSERT INTO operational.approvals (kind, subject_id, role, reason, asked_by, derived_from, outcome, decided_by, decided_at) VALUES ('give_role', $1, 'moderator', 'synthetic', $2, 'staff_invite', 'approved', $3, now())`, [him, boss, two]);
    const cookie = (await page.context().cookies()).find((x) => /sess|sid/i.test(x.name))!, signIn = async () => { const sid = randomBytes(32).toString('base64url'); await page.context().clearCookies(); await db.query('DELETE FROM operational.sessions WHERE account_id = $1', [him]); await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [sid, him]); await page.context().addCookies([{ ...cookie, value: sid }]); };
    const [first, second] = cfg.parts, left = page.getByRole('link', { name: /: not yet$/ }); await signIn(); await page.goto('/moderate'); await expect(page).toHaveURL(/\/staff\/training$/); await expect(left).toHaveCount(cfg.parts.length);
    await page.getByRole('link', { name: `${first.title}: not yet` }).click(); await page.getByLabel(first.answers[first.right], { exact: true }).check(); await page.getByRole('button', { name: 'Finish this part' }).click(); await expect(page.getByRole('status')).toContainText(`Done: ${first.title}.`);
    await page.getByRole('link', { name: `${second.title}: not yet` }).click(); await page.getByLabel(second.answers[second.right], { exact: true }).check(); // he picks an answer and closes the app

    await signIn(); for (const queue of ['/moderate', '/review', '/verify?why=synthetic']) { await page.goto(queue); await expect(page, queue).toHaveURL(/\/staff\/training$/); }
    await expect(left).toHaveCount(cfg.parts.length - 1); await expect(page.getByRole('link', { name: `${first.title}: not yet` })).toHaveCount(0); await expect(page.getByRole('link', { name: `${second.title}: not yet` })).toBeVisible(); await expect(page.getByRole('button', { name: 'Sign', exact: true })).toHaveCount(0); await fits(page);
  } finally { await db.query(`DELETE FROM operational.approvals WHERE subject_id IN (SELECT id FROM operational.accounts WHERE handle LIKE $1)`, ['sh%\\_' + t]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', ['sh%\\_' + t]); await db.end(); }
});
