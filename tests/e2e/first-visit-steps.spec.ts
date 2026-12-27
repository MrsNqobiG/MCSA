import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** L1105: first-visit steps that were there but only half worked. Each is judged by what it does. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('ON-06, ON-32: how to talk to him, always called a draft, with help beside the urgent part', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  await page.goto('/welcome/someone-else');
  await expect(page.locator('main [role="note"]')).toHaveText('Draft advice. A clinician has not checked it yet.');
  await expect(page.locator('[data-guidance]')).toHaveCount(2);
  await expect(page.locator('[data-guidance="urgent"] a[href="/help"]')).toBeVisible();
  await clean(page);
  await page.getByRole('link', { name: 'For the people who love him' }).click();
  await expect(page.locator('main[data-screen-code="ON-32"] [data-guidance]')).toHaveCount(4);
  await expect(page.locator('main [role="note"]')).toHaveText('Draft advice. A clinician has not checked it yet.');
  await clean(page);
  await page.locator('[data-guidance="urgent"] a[href="/help"]').click();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(writes).toEqual([]);
});

test('ON-02: "Got it" goes back to where he was; opened from the icon, it says it is done', async ({ page, browser }) => {
  await page.goto('/welcome/install');
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/welcome/install/iphone'; a.dataset.sveltekitReload = ''; document.body.append(a); a.click(); });
  await expect(page.locator('main[data-screen-code="ON-02"] .step-card')).toHaveCount(3);
  await page.getByRole('link', { name: 'Got it' }).click();
  await expect(page).toHaveURL(/\/welcome\/install$/);
  const fresh = await browser.newContext({ baseURL: new URL(page.url()).origin, ignoreHTTPSErrors: true }), p2 = await fresh.newPage();
  await p2.goto('/welcome/install/iphone'); await p2.getByRole('link', { name: 'Got it' }).click();
  await expect(p2).toHaveURL(/\/$/);
  await p2.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await p2.goto('/welcome/install/iphone');
  await expect(p2.locator('main')).toContainText('MCSA is already on your home screen.'); await expect(p2.locator('.step-card')).toHaveCount(0);
  await fresh.close();
});

test('ON-08: from joining, a choice takes effect at once, is still there on the next page, and he goes back to joining', async ({ page }) => {
  await page.goto('/welcome/customise');
  await page.getByRole('link', { name: 'More ways to read and hear' }).click();
  await expect(page.locator('main[data-screen-code="ON-08"]')).toBeVisible();
  const px = () => page.locator('.lede').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), before = await px();
  await page.locator('input[name="ax-size"][value="1.5"]').check({ force: true }); // the box is drawn by its label
  expect(await px()).toBeGreaterThan(before * 1.3);
  await page.getByRole('switch', { name: /High contrast/ }).check();
  await expect(page.getByRole('link', { name: 'Choose a language' })).toHaveAttribute('href', '/settings/language');
  await clean(page);
  const kept = await page.evaluate(() => localStorage.getItem('mcsa.access.v1'));
  await page.getByRole('link', { name: "Skip, I'm fine" }).click();
  await expect(page).toHaveURL(/\/welcome\/customise$/);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.access.v1'))).toBe(kept);
  const there = await page.locator('.lede').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await page.evaluate(() => localStorage.removeItem('mcsa.access.v1')); await page.reload(); await expect(page.locator('.lede').first()).toBeVisible();
  expect(there).toBeGreaterThan(1.3 * await page.locator('.lede').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))); // the next page took his size
});

test('ON-12: the picture he picks is really his: on Home and on his next phone', async ({ page, browser }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const me = 'av_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, me)).toBe(200);
  await page.goto('/avatar/gallery');
  const tile = page.locator('[data-preset-n]').nth(3), n = await tile.getAttribute('data-preset-n'), src = await tile.locator('img').getAttribute('src');
  await tile.click();
  await expect(tile).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-action="on12.confirm"]').click();
  await expect(page).toHaveURL(new RegExp(`/avatar/scene\\?avatar=${n}&saved=1`));
  const other = await browser.newContext({ baseURL: new URL(page.url()).origin, ignoreHTTPSErrors: true }), p2 = await other.newPage();
  await p2.goto('/signin'); await p2.getByLabel('Handle').fill(me); await p2.getByLabel('Passphrase').fill('correct horse battery');
  await p2.locator('main').getByRole('button', { name: 'Sign in' }).click();
  await p2.goto('/?screen=profile');
  await expect(p2.locator(`.phone img[src="${src}"]`).first()).toBeVisible();
  await other.close();
});

test('ON-25: a man with no passphrase and no code is never at a dead end, and nothing looks him up', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('/api/')) writes.push(r.url()); });
  await page.goto('/signin');
  await page.getByRole('link', { name: /Forgot your passphrase/ }).click();
  await page.getByRole('link', { name: 'I have no passphrase and no code' }).click();
  await expect(page.locator('main[data-screen-code="ON-25"]')).toContainText("We don't know who you are, so we can't look you up.");
  await expect(page.locator('main input')).toHaveCount(0);
  await clean(page);
  await expect(page.locator('main a[href="/help"]')).toBeVisible();
  await page.getByRole('link', { name: 'I found one of my spare keys' }).click(); await expect(page).toHaveURL(/\/recover$/);
  await page.goBack(); await page.getByRole('link', { name: 'Start fresh' }).click(); await expect(page).toHaveURL(/\/welcome\/age$/);
  expect(writes).toEqual([]);
});

test.describe('with the phone\'s own store', () => {
  test.use({ serviceWorkers: 'allow' });
  test('ON-26: whether the help card is saved is read from the phone, never from the address', async ({ page }) => {
    await page.route('**/service-worker.js', (r) => r.abort());
    await page.goto('/welcome/no-signal?card=saved');
    await expect(page.locator('main')).toHaveAttribute('data-card-state', 'card_not_saved');
    await expect(page.locator('main')).toContainText('If the help card did not finish saving yet');
    await page.evaluate(async () => { const c = await caches.open('mcsa-help-v1'); await c.put('/help', await fetch('/help')); });
    await page.reload();
    await expect(page.locator('main')).toHaveAttribute('data-card-state', 'card_saved');
  });
});
