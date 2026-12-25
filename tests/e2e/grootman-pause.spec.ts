import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F160 (GM-33) — a report pauses a grootman's role: what he, his man and nobody else is told. Real screens. */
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

test('a report pauses the role: his page says so and shows none of his men; his man is told no reason; decided, it opens again', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`pm_${tag}`, `pg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    await g.goto('/grootman'); await expect(g.getByRole('link', { name: new RegExp(hm) })).toBeVisible();

    const sent = await ctxs[0].request.post('/api/reports', { headers: { origin }, data: { kind: 'member', ref: hg, reason: 'synthetic' } });
    expect(sent.ok(), await sent.text()).toBeTruthy();
    await g.goto('/?screen=notifs'); await g.getByText('Your grootman role is paused').first().click();
    await expect(g.getByRole('heading', { name: 'Your grootman role is paused' })).toBeVisible();
    await expect(g.locator('main')).not.toContainText(hm); await expect(g.locator('main')).not.toContainText('synthetic'); await clean(g);
    for (const to of [`/grootman/${id}`, `/grootman/task/${id}`, '/grootman/requests', '/grootman/match']) { await g.goto(to); await expect(g).toHaveURL(/\/grootman$/); }

    await man.goto('/?screen=bigbro'); await expect(man.locator('[data-away]')).toContainText("He can't walk with you right now. It is not about you.");
    await expect(man.locator('[data-away]')).not.toContainText(/report|paused/i); await clean(man);

    await db.query(`UPDATE operational.reports SET status = 'kept', decided_at = now(), decision_note = 'synthetic', decided_by = (SELECT id FROM operational.accounts WHERE handle = $2) WHERE target_ref = $1`, [hg, hm]);
    await g.goto('/grootman'); await expect(g.getByRole('link', { name: new RegExp(hm) })).toBeVisible();
    await man.goto('/?screen=bigbro'); await expect(man.locator('[data-away]')).toHaveCount(0);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
