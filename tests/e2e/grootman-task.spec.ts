import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F157 (GM-47, BM-31, BM-32) — a grootman sets his man a task; he takes it, does it, and decides if his grootman hears. Real screens. */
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

test('a task goes from the grootman to his man and into his Plans; that it is done is told only when he says so, then confirmed', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg, hx] = [`tm_${tag}`, `tg_${tag}`, `tx_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  const rows = async () => (await db.query(`SELECT t.* FROM operational.grootman_tasks t JOIN operational.mentorship m ON m.id = t.mentorship_id JOIN operational.accounts a ON a.id = m.member_id WHERE a.handle = $1 ORDER BY t.captured_at`, [hm])).rows;
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg); await signUp(ctxs[2], origin, hx);
    const [man, groot, other] = await Promise.all(ctxs.map((c) => c.newPage()));
    const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    const url = `/grootman/task/${id}`;
    await groot.goto(url); // he can't write to him yet, so no form
    await expect(groot.locator('main')).toHaveAttribute('data-open', 'no_messages');
    await expect(groot.getByRole('button', { name: 'Send to him' })).toHaveCount(0); await clean(groot);
    await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    for (const p of [man, other]) expect((await p.goto(url))!.status()).toBe(404); // only his grootman

    await groot.goto(`/grootman/${id}`); await groot.getByRole('link', { name: 'Set him a task' }).click();
    await groot.getByLabel('What kind of task?').selectOption({ label: 'Reach out to someone' });
    await groot.getByLabel('Your line to him').fill('Phone your brother this week');
    await groot.route('**/grootman/task/**', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
    await groot.getByRole('button', { name: 'Send to him' }).click();
    await expect(groot.getByRole('alert')).toContainText('may not have gone');
    await expect(groot.getByLabel('Your line to him')).toHaveValue('Phone your brother this week'); expect(await rows()).toEqual([]);
    await groot.unroute('**/grootman/task/**'); await clean(groot);
    await groot.getByRole('button', { name: 'Send to him' }).click();
    await expect(groot.locator('[data-task="sent"]')).toContainText('Phone your brother this week');
    await expect(groot.getByLabel('Your line to him')).toHaveValue(''); expect(await rows()).toHaveLength(1);

    await man.goto('/?screen=notifs'); await man.getByText(`${hg} has a small task for you`).first().click();
    await expect(man.locator('main[data-screen-code="BM-31"]')).toBeVisible(); await clean(man);
    await man.getByRole('button', { name: /^Accept/ }).click();
    await expect(man.getByRole('status')).toContainText("it's in My plans on this phone");
    await expect(man.locator('[data-task="yes"]')).toBeVisible(); await clean(man);
    await man.goto('/better-man/plans'); await expect(man.locator('main')).toContainText('Phone your brother this week');

    // done, without telling him: his grootman's page still says only "He said yes"
    await man.goto('/better-man/tasks/offer'); await man.getByRole('button', { name: /^I did it/ }).click();
    await expect(man.locator('[data-task="done"]')).toContainText("He doesn't know");
    expect((await rows())[0]).toMatchObject({ told_at: null }); expect((await rows())[0].done_at).not.toBeNull();
    await groot.reload(); await expect(groot.locator('[data-task="yes"]')).toContainText('He said yes.');
    await expect(groot.getByRole('button', { name: /^Confirm/ })).toHaveCount(0);
    await man.getByRole('button', { name: /^Let him know/ }).click(); await expect(man.locator('[data-task="told"]')).toBeVisible();
    await groot.reload(); await groot.getByRole('button', { name: /^Confirm he did it/ }).click();
    await expect(groot.locator('[data-task="confirmed"]')).toBeVisible(); await clean(groot);
    await man.reload(); await expect(man.locator('[data-task="confirmed"]')).toContainText('he confirmed it');
    await man.getByRole('button', { name: /^Take it off my list/ }).click(); await expect(man.getByText('No tasks waiting.')).toBeVisible();
    expect(await rows()).toEqual([]);

    // a second one he passes on; and the report sheet opens from the task
    await groot.reload(); await groot.getByLabel('What kind of task?').selectOption({ label: 'Learn something' }); await groot.getByLabel('Your line to him').fill('Try one lesson');
    await groot.getByRole('button', { name: 'Send to him' }).click(); await expect(groot.locator('[data-task="sent"]')).toBeVisible();
    await man.reload(); await man.getByRole('button', { name: `Report ${hg}` }).click(); await expect(man.getByRole('dialog')).toBeVisible(); await man.keyboard.press('Escape');
    await man.getByRole('button', { name: /^Not for me/ }).click(); await expect(man.getByRole('status')).toHaveText('Passed. Nothing lost.');
    await groot.reload(); await expect(groot.locator('[data-task="no"]')).toContainText('He passed on this one');
    await groot.getByRole('button', { name: /^Take it off/ }).click(); await expect(groot.locator('[data-task]')).toHaveCount(0);
    expect(await rows()).toEqual([]);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
