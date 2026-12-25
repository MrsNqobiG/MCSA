import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F151 (GM-35) — a grootman steps back, undoes it, and steps back for good; what the team and his man see. Real screens. */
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

test('he steps back, undoes it, then lets it stand; his man is told and can ask for another', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(120_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`wm_${tag}`, `wg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, groot, ad] = await Promise.all(ctxs.map((c) => c.newPage()));
    await groot.goto('/grootman/step-back');
    await expect(groot.locator('main')).toHaveAttribute('data-stage', 'none');
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);

    await groot.goto('/grootman');
    await groot.getByRole('link', { name: 'Step back for good' }).click();
    await expect(groot.locator('main')).toContainText('Your men are not told before that.');
    await clean(groot);
    await groot.getByRole('button', { name: 'Step back' }).click();
    await expect(groot.getByRole('heading', { name: 'You are stepping back' })).toBeVisible();
    await expect(groot.getByRole('link', { name: hm })).toBeVisible(); // still his
    await clean(groot);

    // the team knows at once; his man does not
    if (await signInAsSyntheticAdmin(ad)) {
      await ad.goto('/admin/grootmen');
      await expect(ad.locator(`li[data-leaving="${hg}"]`)).toContainText(`Walks with: ${hm}`);
      await clean(ad);
    } else console.error('NO SYNTHETIC ADMIN — the admin part DID NOT RUN');
    await man.goto('/?screen=bigbro');
    await expect(man.getByRole('heading', { name: `@${hg}` })).toBeVisible();

    await groot.getByRole('link', { name: 'Undo it' }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-stage', 'window'); await clean(groot);
    await groot.getByRole('button', { name: 'Undo it' }).click();
    await expect(groot.getByRole('link', { name: 'Step back for good' })).toBeVisible();
    expect((await db.query('SELECT 1 FROM operational.grootman_step_backs s JOIN operational.accounts a ON a.id = s.grootman_id WHERE a.handle = $1', [hg])).rowCount).toBe(0);

    // for good: what the pages say once the timed job has run (the job itself: tests/tier1/grootman-step-back.test.ts)
    await groot.getByRole('link', { name: 'Step back for good' }).click();
    await groot.getByRole('button', { name: 'Step back' }).click();
    await expect(groot.getByRole('heading', { name: 'You are stepping back' })).toBeVisible();
    await db.query(`UPDATE operational.grootman_step_backs SET done_at = now(), takes_effect_at = now() WHERE grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg]);
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg]);
    await groot.reload();
    await expect(groot.getByRole('heading', { name: 'You stepped back' })).toBeVisible(); await clean(groot);
    await man.reload();
    await expect(man.getByRole('link', { name: 'Ask for a grootman' })).toBeVisible();
    await groot.getByRole('link', { name: 'Walk with men again' }).click();
    await clean(groot);
    await groot.getByRole('button', { name: 'I can walk with men again' }).click();
    await expect(groot.locator('main')).toContainText('You walk with nobody right now.');
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
