import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F228 (N57) — a moderator decides; an admin reads it again without seeing that; the moderator alone reads what was said. Real screens and database, 320 px. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a decided post is read again, blind, and only the first moderator reads the answer', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); const origin = baseURL!, all = await Promise.all([0, 1, 2, 3, 4].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }))), [mc, rc, sc, ac, ec] = all;
  try {
    const s = await sc.newPage(), a = await ac.newPage(), mod = await signInAsDemoModerator(s), admin = await signInAsSyntheticAdmin(a); test.skip(!mod || !admin, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    if (await signInAsSyntheticExpert(await ec.newPage())) expect((await ec.request.get('/staff/look-again')).status()).toBe(403);
    const tag = Math.random().toString(36).slice(2, 10), body = `Synthetic words ${tag}`, note = `first note ${tag}`;
    for (const [c, h] of [[mc, 'lm_' + tag], [rc, 'lr_' + tag]] as const) expect((await c.request.post('/api/auth/signup', { headers: { origin }, data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const id = (await (await mc.request.post('/api/posts', { headers: { origin }, data: { roomId: 'father', body } })).json()).postId as string;
    expect((await rc.request.post('/api/reports', { headers: { origin }, data: { kind: 'post', ref: id, reason: `reported ${tag}` } })).ok()).toBeTruthy();
    await s.goto('/moderate?why=a%20synthetic%20check'); const card = s.locator('article').filter({ hasText: tag }); await card.getByLabel(/^Your note/).fill(note); await card.getByRole('button', { name: /Keep/ }).first().click(); await expect(s.locator('article').filter({ hasText: tag })).toHaveCount(0);

    // the newest decision comes first; another test may decide one in between, so he reads until ours is there (at most his three)
    await a.goto('/staff/look-again'); await clean(a); await a.getByRole('link', { name: 'Read one' }).click(); await expect(a.locator('main')).toContainText('What would you do?'); await expect(a.locator('main')).not.toContainText(note); await clean(a);
    for (let i = 0; i < 2 && !(await a.locator('main').innerText()).includes(body); i++) { await a.getByLabel('Keep it up').check(); await a.getByLabel(/^Why/).fill('Synthetic'); await a.getByRole('button', { name: 'Save my answer' }).click(); await a.getByRole('link', { name: 'Read another one' }).click(); }
    await expect(a.locator('main')).toContainText(body); await expect(a.locator('main')).toContainText(`reported ${tag}`); await expect(a.locator('main')).not.toContainText('lm_' + tag);
    await a.getByLabel('Take it down').check(); await a.getByLabel(/^Why/).fill(`I would not ${tag}`); await a.getByRole('button', { name: 'Save my answer' }).click(); await expect(a.getByRole('status')).toContainText('Saved. The first moderator'); await clean(a);
    expect((await mc.request.get(`/api/posts/${id}`)).ok()).toBe(true); // still up
    await s.goto('/staff/shift'); await s.getByRole('link', { name: 'Would you decide the same?' }).click();
    await expect(s.locator('[data-same="false"]').first()).toContainText(`I would not ${tag}`); await expect(s.locator('main')).toContainText(note); await expect(s.locator('main')).not.toContainText(admin as string);
    await clean(s);
  } finally { await Promise.all(all.map((x) => x.close())); }
});
