import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F149 (A25, GM-10, GM-40) — a man asks for a grootman, an admin suggests one, both say yes; then he asks for another. Real screens. */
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

test('he asks, an admin suggests, both say yes; then he asks for another and it ends without a reason', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg, hp] = [`qm_${tag}`, `qg_${tag}`, `qp_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2, 3].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg); await signUp(ctxs[2], origin, hp);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, status) SELECT p.id, g.id, 'e2e', 'ended' FROM operational.accounts p, operational.accounts g WHERE p.handle = $1 AND g.handle = $2`, [hp, hg]);
    const [man, groot, , ad] = await Promise.all(ctxs.map((c) => c.newPage()));
    const isAdmin = await signInAsSyntheticAdmin(ad);
    test.skip(!isAdmin, 'NO SYNTHETIC ADMIN — this test DID NOT RUN');
    const stage = (s: string) => expect(man.locator('main[data-screen-code="A25"]')).toHaveAttribute('data-stage', s);

    // he asks, from his own grootman screen
    await man.goto('/?screen=bigbro');
    await man.locator('[data-screen-label="A25 My grootman"]').getByRole('link', { name: 'Ask for a grootman' }).click();
    await stage('none'); await clean(man);
    await man.getByLabel("The language you'd like to talk in").selectOption('isiZulu');
    await man.getByRole('button', { name: 'Ask for a grootman' }).click();
    await stage('waiting');
    await expect(man.getByRole('heading', { name: 'We are looking' })).toBeFocused();
    await expect(man.locator('main')).toContainText('Now: isiZulu.');
    await clean(man);
    await man.goto('/?screen=bigbro');
    await expect(man.locator('[data-asked="waiting"]')).toBeVisible();

    // the admin sees him, and suggests one by hand
    expect((await man.request.get('/admin/grootmen')).status()).toBe(403);
    expect((await man.request.post('/admin/grootmen?/suggest', { headers: { origin }, form: { ask: 'x', grootman: hg } })).status()).toBe(403);
    await ad.goto('/admin/grootmen');
    const row = ad.locator(`li[data-ask="${hm}"]`);
    await expect(row).toContainText('Would like to talk in isiZulu.');
    await clean(ad);
    await row.getByRole('radio', { name: hg }).check();
    await row.getByRole('button', { name: `Suggest him to ${hm}` }).click();
    await expect(ad.getByRole('status').first()).toHaveText('Sent. Both men are asked.');
    await expect(row).toContainText(`${hg} was suggested on`);

    // the grootman finds it on his home, and says yes
    await groot.goto('/grootman');
    await expect(groot.getByRole('status')).toHaveText('You walk with nobody right now.');
    await clean(groot);
    await groot.getByRole('link', { name: 'See who asked' }).click();
    await expect(groot.getByRole('heading', { name: hm })).toBeVisible();
    await expect(groot.getByRole('heading', { name: hm })).toHaveCSS('text-transform', 'none'); // his name as he wrote it
    await expect(groot.locator('main')).toContainText('He would like to talk in isiZulu.');
    await clean(groot);
    await groot.getByRole('button', { name: `Yes, I'll walk with him: ${hm}` }).click();
    await expect(groot.getByRole('status')).toHaveText('Thank you. Now it is up to him.');
    await expect(groot.locator('main')).toContainText('You said yes.');

    // the man says yes too: they are paired
    await man.goto('/grootman/ask');
    await stage('offer'); await expect(man.getByRole('heading', { name: hg })).toBeVisible(); await clean(man);
    await man.getByRole('button', { name: "Yes, I'd walk with him" }).click();
    await stage('another');
    await man.goto('/?screen=bigbro');
    await expect(man.getByRole('heading', { name: `@${hg}` })).toBeVisible();
    await groot.goto('/grootman');
    await expect(groot.getByRole('link', { name: hm })).toBeVisible();

    // another: said plainly first, then it ends at once
    await man.getByRole('link', { name: 'Ask for another grootman' }).click();
    await stage('another');
    await expect(man.locator('main')).toContainText('He is told that it ended, not why.');
    await clean(man);
    await man.getByRole('button', { name: 'End it and ask for another' }).click();
    await stage('waiting');
    await groot.reload();
    await expect(groot.getByRole('link', { name: hm })).toHaveCount(0);
    await ad.goto('/admin/grootmen');
    await expect(row).toBeVisible();
    await expect(row.getByRole('radio', { name: hg })).toHaveCount(0); // never the man he just left
    // and he can stop looking
    await man.getByRole('button', { name: 'Stop looking' }).click();
    await stage('none');
    expect((await db.query('SELECT closed_as FROM operational.grootman_asks k JOIN operational.accounts a ON a.id = k.member_id WHERE a.handle = $1 ORDER BY k.captured_at', [hm])).rows).toEqual([{ closed_as: 'paired' }, { closed_as: 'taken_back' }]);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});

test('signed out: both pages ask him to sign in, and bring him back', async ({ page }) => {
  for (const to of ['/grootman/ask', '/grootman/match']) {
    await page.goto(to);
    await expect(page).toHaveURL(new RegExp(`/signin\\?next=${to}`));
  }
});
