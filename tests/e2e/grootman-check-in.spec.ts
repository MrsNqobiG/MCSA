import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F153 (GM-13) — a man and his grootman plan a time to talk: suggest, another time, yes, call off. Real screens. */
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
const day = (d: number) => new Date(Date.now() + 2 * 3_600_000 + d * 86_400_000).toISOString().slice(0, 10);

test('he suggests a time, his grootman picks another, he says yes, and it is on both men\'s pages until one calls it off', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(120_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`pm_${tag}`, `pg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  const row = async () => (await db.query(`SELECT c.*, p.handle AS by FROM operational.grootman_check_ins c JOIN operational.accounts p ON p.id = c.proposed_by WHERE p.handle = ANY($1)`, [[hm, hg]])).rows[0];
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg); await signUp(ctxs[2], origin, `px_${tag}`);
    const [man, groot, other] = await Promise.all(ctxs.map((c) => c.newPage()));
    const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id;
    // they can't write to each other yet: it says so, and offers no form
    await man.goto(`/grootman/check-in/${id}`);
    await expect(man.locator('main')).toHaveAttribute('data-open', 'no_messages');
    await expect(man.getByRole('button', { name: 'Send' })).toHaveCount(0);
    await clean(man);
    await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);

    await man.goto('/?screen=bigbro');
    await man.locator('[data-plan="none"]').getByRole('link', { name: 'Plan a time' }).click();
    await expect(man.getByRole('heading', { name: 'Plan a time to talk' })).toBeVisible();
    await man.getByLabel('Day').fill(day(3)); await man.getByLabel('Time').selectOption('18:30');
    await man.getByLabel(/Remind me here/).check();
    // no answer from the server: what he picked stays, and nothing is claimed
    await man.route('**/grootman/check-in/**', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
    await man.getByRole('button', { name: 'Send' }).click();
    await expect(man.getByRole('alert')).toContainText('may not have been saved');
    await expect(man.getByLabel('Day')).toHaveValue(day(3));
    expect(await row()).toBeUndefined();
    await man.unroute('**/grootman/check-in/**');
    await clean(man);
    await man.getByRole('button', { name: 'Send' }).click();
    await expect(man.locator('main')).toHaveAttribute('data-stage', 'waiting');
    await expect(man.locator('.when')).toContainText('18:30');
    expect(await row()).toMatchObject({ by: hm, accepted_at: null, remind_proposer: true, starts_at: new Date(`${day(3)}T16:30:00Z`) });
    await clean(man);

    // his grootman hears, and picks another time
    await groot.goto('/grootman');
    await expect(groot.getByRole('link', { name: hm })).toContainText('He suggested');
    await groot.getByRole('link', { name: hm }).click();
    await groot.getByRole('link', { name: 'Plan a time to talk' }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-stage', 'asked');
    await clean(groot);
    await groot.getByRole('button', { name: 'Pick another time' }).click();
    await groot.getByLabel('Day').fill(day(4)); await groot.getByLabel('Time').selectOption('07:00');
    await groot.getByRole('button', { name: 'Send' }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-stage', 'waiting');

    // he says yes to the new one
    await man.goto('/?screen=bigbro');
    await man.locator('[data-plan="asked"]').getByRole('link', { name: 'Answer him' }).click();
    await expect(man.locator('.when')).toContainText('07:00');
    await man.getByRole('button', { name: 'Yes, that works' }).click();
    await expect(man.getByRole('heading', { name: 'You have a time' })).toBeVisible();
    await clean(man);
    expect((await row()).accepted_at).not.toBeNull();
    await man.goto('/?screen=bigbro');
    await expect(man.locator('[data-plan="agreed"]')).toContainText('You both said yes.');
    await expect(man.getByRole('link', { name: `Message @${hg}` })).toBeVisible(); // they have a conversation: it never says his inbox is shut
    await clean(man);

    // a stranger with the address sees nothing
    expect((await other.goto(`/grootman/check-in/${id}`))!.status()).toBe(404);
    // and it is called off, with no reason
    await groot.goto('/grootman');
    await expect(groot.getByRole('link', { name: hm })).toContainText('You talk');
    await clean(groot);
    await groot.goto(`/grootman/check-in/${id}`);
    await groot.getByRole('button', { name: 'Call it off' }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-stage', 'none');
    expect(await row()).toBeUndefined();
    await man.goto('/?screen=notifs');
    await expect(man.locator('.phone')).toContainText(`${hg} called off the time you planned.`);
  } finally {
    await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hm, hg, `px_${tag}`]]).catch(() => {});
    await db.end(); await Promise.all(ctxs.map((c) => c.close()));
  }
});
