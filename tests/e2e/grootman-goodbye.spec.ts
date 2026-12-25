import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F161 (N106) — a grootman's goodbye: what he did, his own numbers only. Real screens. */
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

test('after he steps back he reads what he did, and can come back', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg, hx] = [`bm_${tag}`, `bg_${tag}`, `bx_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctx = await browser.newContext({ ...VP, baseURL: origin }), ctx2 = await browser.newContext({ ...VP, baseURL: origin }), ctx3 = await browser.newContext({ ...VP, baseURL: origin });
  try {
    await signUp(ctx2, origin, hm); await signUp(ctx, origin, hg); await signUp(ctx3, origin, hx);
    for (const man of [hm, hx]) await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [man, hg]);
    await db.query(`INSERT INTO audit.log (actor, event_type) SELECT id::text, 'goal.cosigned' FROM operational.accounts WHERE handle = ANY($1)`, [[hg, hm]]); // one is another man's
    const g = await ctx.newPage(); await g.goto('/grootman/step-back');
    await expect(g.getByRole('heading', { name: 'What you did' })).toHaveCount(0); // not while he is deciding: it must not hold him back
    await g.getByRole('button', { name: 'Step back' }).click(); await expect(g).toHaveURL(/\/grootman$/);
    await db.query(`UPDATE operational.grootman_step_backs SET takes_effect_at = now() - interval '1 minute', done_at = now() WHERE grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg]);
    await g.goto('/grootman/step-back');
    const card = g.locator('[data-screen-code="N106"]');
    await expect(card.getByRole('listitem')).toHaveText(['You walked with 2 men.', 'You co-signed 1 goal.']); await expect(card).not.toContainText(hm); await clean(g);
    await g.getByRole('button', { name: 'I can walk with men again' }).click(); await expect(g).toHaveURL(/\/grootman$/);
    expect((await db.query(`SELECT 1 FROM operational.grootman_step_backs WHERE grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg])).rowCount).toBe(0);
  } finally { await ctx.close(); await ctx2.close(); await ctx3.close(); await db.end(); }
});

test('GM-30: from Support for you he writes to the team, about walking with a man', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`sm_${tag}`, `sg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const [cm, cg] = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(cm, origin, hm); await signUp(cg, origin, hg);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const m = await cm.newPage(); await m.goto('/grootman/support'); await expect(m.getByRole('status')).toContainText('This page is for a man who walks with others');
    await m.goto('/settings/contact'); await expect(m.getByText('An idea')).toBeVisible(); await expect(m.getByText('Walking with a man')).toHaveCount(0);
    const g = await cg.newPage(); await g.goto('/grootman'); await g.getByRole('link', { name: 'Support for you' }).click();
    await expect(g.getByRole('heading', { name: 'Support for you' })).toBeVisible(); await clean(g);
    await g.getByRole('link', { name: 'Write to the team' }).click();
    await expect(g.getByRole('radio', { name: 'Walking with a man' })).toBeChecked();
    await g.locator('textarea').fill('synthetic: how do I start?'); await g.getByRole('button', { name: /^Send/ }).click();
    await expect.poll(async () => (await db.query(`SELECT c.topic FROM operational.contact_notes c JOIN operational.accounts a ON a.id = c.account_id WHERE a.handle = $1`, [hg])).rows).toEqual([{ topic: 'grootman' }]);
    await expect(g.locator('main')).toContainText('Walking with a man');
  } finally { await cm.close(); await cg.close(); await db.end(); }
});
