import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import names from '../../config/crews-community.v0.json' with { type: 'json' };
import { awardNamesAlone } from './made-up';
import { settled } from './targets';

/** F252 (GM-28) — a man suggests an award for his grootman; it survives a lost signal; the grootman sees his own, with no winner and never who. 320 px. */
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => { const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } }); expect(r.ok(), 'signup').toBeTruthy(); };

test('a man suggests one for his grootman, and the grootman gets his own', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg, hx] = [`wm_${tag}`, `wg_${tag}`, `wx_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), N = names.crews.awardNames;
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block', baseURL: origin, reducedMotion: 'reduce' })));
  const picked = async () => (await db.query('SELECT k.name FROM operational.grootman_award_picks k JOIN operational.accounts a ON a.id = k.from_id WHERE a.handle = $1', [hm])).rows.map((r) => r.name);
  const done = await awardNamesAlone(); // F406
  const before = (await db.query('SELECT name, ok FROM operational.crew_award_names')).rows as { name: string; ok: boolean }[];
  try {
    await Promise.all([hm, hg, hx].map((h, i) => signUp(ctxs[i], origin, h))); const [man, groot, other] = await Promise.all(ctxs.map((c) => c.newPage()));
    for (const n of N) await db.query('INSERT INTO operational.crew_award_names (name, ok) VALUES ($1, true) ON CONFLICT (name) DO UPDATE SET ok = true', [n]);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, created) SELECT m.id, g.id, 'e2e', now() - interval '40 days' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await other.goto('/grootman/awards'); await expect(other.locator('main')).toContainText('for grootmen and the men they walk with'); await expect(other.getByRole('combobox')).toHaveCount(0); await clean(other);

    await man.goto('/profile/awards'); await man.getByRole('link', { name: 'Grootman awards' }).click(); await man.getByLabel(hg, { exact: true }).selectOption(N[1]); await clean(man);
    await man.route('**/grootman/awards*', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue())); await man.getByRole('button', { name: 'Save my suggestions' }).click();
    await expect(man.getByRole('alert')).toBeVisible(); await expect(man.getByLabel(hg, { exact: true })).toHaveValue(N[1]); expect(await picked()).toEqual([]); await man.unroute('**/grootman/awards*');
    await man.getByRole('button', { name: 'Save my suggestions' }).click(); await expect(man.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible(); expect(await picked()).toEqual([N[1]]); await man.reload(); await expect(man.getByLabel(hg, { exact: true })).toHaveValue(N[1]);

    await groot.goto('/grootman'); await groot.getByRole('link', { name: 'Your grootman award' }).click(); const mine = groot.getByRole('region', { name: 'Yours' }); await expect(mine.getByRole('listitem')).toHaveCount(1); const his = (await mine.locator('.name').textContent())!; expect(N).toContain(his);
    await expect(groot.locator('main')).toContainText("There's no winner"); await expect(groot.locator('main')).not.toContainText(hm); await clean(groot); await groot.reload(); await expect(mine.locator('.name')).toHaveText(his);
    await groot.evaluate(() => document.documentElement.style.setProperty('--access-text', '2')); await clean(groot);
    await groot.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: { text: string }) => { (window as never as { sent: string }).sent = d.text; } }); }); await mine.getByRole('button', { name: /^Share/ }).click(); expect(await groot.evaluate(() => (window as never as { sent: string }).sent)).toContain(his);
  } finally {
    await db.query('DELETE FROM operational.crew_award_names'); for (const b of before) await db.query('INSERT INTO operational.crew_award_names (name, ok) VALUES ($1, $2)', [b.name, b.ok]); await done();
    await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hm, hg, hx]]); await db.end(); await Promise.all(ctxs.map((c) => c.close()));
  }
});
