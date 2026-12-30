import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/** F169 (MD-08, MD-15) — a moderator opens one report from the queue, reads it in its thread, and goes back to decide. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the reported reply is read with the post it answers, and the men whose words he read can see that', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 10);
  const men = await Promise.all(['a', 'b', 'c'].map(async (x) => { const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: `rd${x}_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); return c; }));
  try {
    const say = async (i: number, data: object) => { const r = await men[i].request.post('/api/posts', { headers, data }); expect(r.ok(), await r.text()).toBeTruthy(); return (await r.json()).postId as string; };
    const top = await say(0, { roomId: 'father', body: `synthetic first post ${tag}` }), bad = await say(1, { roomId: 'father', parentId: top, body: `synthetic reply ${tag}` });
    expect((await men[2].request.post('/api/reports', { headers, data: { kind: 'post', ref: bad, roomId: 'father', reason: `synthetic reason ${tag}` } })).ok()).toBeTruthy();

    await page.goto('/moderate?why=e2e%20one%20report');
    await page.locator('article.item', { hasText: `synthetic reply ${tag}` }).getByRole('link', { name: 'Read it in its thread' }).click();
    const main = page.locator('main'); await expect(page.getByRole('heading', { level: 1, name: 'Report about a post' })).toBeVisible();
    await expect(main).toContainText(`synthetic reply ${tag}`); await expect(main).toContainText(`synthetic first post ${tag}`); await expect(main).toContainText(`synthetic reason ${tag}`);
    await expect(main).not.toContainText(`rdc_${tag}`); await clean(page); // who reported it is never shown
    const here = new URL(page.url()).pathname; expect((await men[2].request.get(`${here}?why=me`)).status()).toBe(403);
    await page.getByRole('link', { name: 'Keep or remove it, on the reports page' }).click(); await expect(page.locator('article.item', { hasText: `synthetic reply ${tag}` })).toBeVisible();
    await page.goto(`${here}?ask`); await expect(page).toHaveURL(/\/moderate$/); // no reason given: he is asked for one first

    const a = await men[0].newPage(); await a.goto('/privacy/access'); await expect(a.locator('main')).toContainText('read something of yours, while checking posts and profiles'); // the author of the first post sees the read too

    // F194 (MD-10, MD-11): it stays up and he is warned; what he picked is kept when something is missing
    await page.goto(`${here}?why=e2e`); await expect(main).toContainText('he was not warned or paused'); await page.getByLabel('What happens').selectOption('warn'); await page.getByLabel('The rule (he reads these words)').selectOption('other'); await page.getByLabel('Your note').fill('synthetic staff note'); const press = page.getByRole('button', { name: 'Tell him, and close this report' });
    await press.click(); await expect(page.getByRole('alert')).toContainText('needs a line to him'); await expect(page.getByLabel('Your note')).toHaveValue('synthetic staff note'); await expect(page.getByLabel('What happens')).toHaveValue('warn'); await clean(page);
    await page.getByLabel('A line to him').fill('Leave his family out of it.'); await press.click(); await expect(page.getByRole('status')).toContainText('He is warned, and told why. It stays up.'); await clean(page);
    const b = await men[1].newPage(); await b.goto('/messages/notices'); await b.locator('[data-notice="warning"] a').click(); const his = b.locator('main[data-screen-code="MS-19"]'); await expect(his).toContainText('A moderator warned you about your reply in Fatherhood. It stays up, and you can still post.'); await expect(his).toContainText('Leave his family out of it.'); await expect(his).not.toContainText('synthetic staff note'); await expect(his.getByRole('link', { name: /second look/i })).toBeVisible();
    await page.goto('/moderate/decisions?why=e2e'); await expect(page.locator('[data-decision="kept"]', { hasText: 'synthetic staff note' })).toContainText('He was warned. It stayed up.');
  } finally { await Promise.all(men.map((m) => m.close())); }
});
