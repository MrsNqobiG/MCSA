import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F256 (BM-32) — his men's finished tasks in one place; confirming one earns the man Man Power, and his grootman is not told so. Real screens. */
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

test('a finished task is confirmed from one list, without scripts too; the man earns it once that day', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`cm_${tag}`, `cg_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg); const [man, groot] = await Promise.all(ctxs.map((c) => c.newPage()));
    expect((await ctxs[0].request.patch('/api/man-power', { data: { on: true }, headers: { origin } })).ok()).toBe(true);
    const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const total = async () => { await man.goto('/profile/man-power'); return man.locator('[data-total]').getAttribute('data-total'); };
    await groot.goto('/better-man/tasks/confirm'); await expect(groot.getByText('Nothing to confirm right now.')).toBeVisible();
    for (const line of ['Fix the gate', 'Cook on Sunday']) {
      await groot.goto(`/grootman/task/${id}`); await groot.getByLabel('What kind of task?').selectOption({ label: 'Learn something' }); await groot.getByLabel('Your line to him').fill(line);
      await groot.getByRole('button', { name: 'Send to him' }).click(); await expect(groot.locator('[data-task="sent"]')).toContainText(line);
      await man.goto('/better-man/tasks/offer'); await expect(man.locator('main')).toContainText('it earns 10 once he confirms'); await man.getByRole('button', { name: `Accept: ${line}` }).click();
      await man.getByLabel('Let him know I did it').check(); await man.getByRole('button', { name: `I did it: ${line}` }).click(); await expect(man.locator('[data-task="told"]').first()).toBeVisible();
    }
    expect(await total()).toBe('0');
    await groot.goto('/grootman'); await groot.getByRole('link', { name: 'Finished tasks (2 to confirm)' }).click(); await expect(groot.locator('li[data-task]')).toHaveCount(2); await clean(groot);
    await groot.route('**/better-man/tasks/confirm**', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
    await groot.getByRole('button', { name: 'Confirm he did it: Fix the gate' }).click(); await expect(groot.getByRole('alert')).toContainText('may not have been saved'); await groot.unroute('**/better-man/tasks/confirm**');
    await groot.getByRole('button', { name: 'Confirm he did it: Fix the gate' }).click(); await expect(groot.getByRole('status')).toHaveText(`Confirmed. ${hm} can see it.`); await expect(groot.locator('li[data-task]')).toHaveCount(1); await expect(groot.locator('main')).not.toContainText('Man Power');
    expect(await total()).toBe('10'); await expect(man.locator('main')).toContainText('a real-life action, confirmed');

    // the second one the same day, with no script: confirmed, and nothing more is earned
    const bare = await browser.newContext({ ...VP, baseURL: origin, javaScriptEnabled: false, storageState: { cookies: await ctxs[1].cookies(), origins: [] } }); ctxs.push(bare);
    const plain = await bare.newPage(); await plain.goto('/better-man/tasks/confirm'); await plain.getByRole('button', { name: 'Confirm he did it: Cook on Sunday' }).click(); await expect(plain.getByText('Confirmed. He can see it.')).toBeVisible(); await expect(plain.getByText('Nothing to confirm right now.')).toBeVisible();
    expect(await total()).toBe('10'); await man.goto('/better-man/tasks/offer'); await expect(man.locator('[data-task="confirmed"]')).toHaveCount(2); await clean(man); await man.getByRole('link', { name: 'My Man Power' }).first().click(); await expect(man.locator('[data-total]')).toBeVisible();
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
