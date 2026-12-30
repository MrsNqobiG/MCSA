import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { randomBytes } from 'node:crypto';

/** F360 (PR-50) — a professional sets a man in his care a task; he takes it, does it, tells him, and it is confirmed. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a task from a professional, from both sides', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 320, height: 640 });
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const mc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce', ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), origin = new URL(baseURL!).origin, handle = 'pt_' + randomBytes(4).toString('hex');
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    await page.goto('/expert/tasks'); await expect(page.locator('main')).toContainText('Nobody is in your care now.'); await clean(page);
    expect((await mc.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBeTruthy();
    await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Thu 18', '10:00', now() - interval '1 day', 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2`, [handle, expert]);
    await page.goto('/expert/tasks'); await page.getByRole('link', { name: handle }).click(); await expect(page.getByRole('heading', { name: 'Set a task' })).toBeVisible(); await clean(page);
    await page.getByLabel('What kind').selectOption({ label: 'Move, eat or sleep' }); await page.getByLabel('One short line').fill('synthetic: walk to the shop once'); await submitForm(page, page.getByRole('button', { name: 'Send to him' }));
    await expect(page.getByRole('status')).toContainText('Sent. He decides.'); await expect(page.locator('[data-task="sent"]')).toContainText('He has not answered.'); await clean(page);

    const m = await mc.newPage(); await m.goto('/better-man/tasks/offer'); const card = m.locator('li[data-task]'); await expect(card).toContainText(`From ${expert}, a professional`); await clean(m);
    await m.getByRole('button', { name: /^Accept/ }).click(); await expect(m.getByRole('status')).toContainText("It's yours now"); await expect(m.locator('[data-task="yes"]')).toBeVisible();
    await m.getByLabel('Let him know I did it').check(); await m.getByRole('button', { name: /^I did it/ }).click(); await expect(m.locator('[data-task="told"]')).toBeVisible(); await clean(m);

    await page.goto('/expert/tasks'); await expect(page.locator('main')).toContainText('1 done, for you to confirm'); await page.getByRole('link', { name: handle }).click();
    await submitForm(page, page.getByRole('button', { name: /^Confirm that he did it/ })); await expect(page.locator('[data-task="confirmed"]')).toBeVisible(); await clean(page);
    await m.reload(); await expect(m.locator('[data-task="confirmed"]')).toContainText('he confirmed it');
    expect((await db.query('SELECT accepted_at IS NOT NULL AND told_at IS NOT NULL AND confirmed_at IS NOT NULL AS ok FROM clinical.pro_tasks WHERE man_ref = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle])).rows).toEqual([{ ok: true }]);
  } finally { await db.end(); await mc.close(); }
});
