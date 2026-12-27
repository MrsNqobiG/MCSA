import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** N98 (L1108): what he is working towards. */
test.use({ viewport: { width: 320, height: 760 }, serviceWorkers: 'block' });
const signUp = async (page: Page) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const h = 'towards_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h)).toBe(200);
  return h;
};
const main = (page: Page) => page.locator('main[data-screen-code="N98"]');
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme); await page.waitForTimeout(300);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};

test('health, faith and his own words stay on the phone; the rest is saved, and still there after a reload', async ({ page }) => {
  await signUp(page);
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${new URL(r.url()).pathname} ${r.postData() ?? ''}`); });
  await page.goto('/welcome/working-towards');
  await expect(main(page)).toHaveAttribute('data-state', 'ok');
  await page.getByLabel('Closer to my faith or values').check();
  await page.getByLabel('A better dad').check();
  await expect(page.getByRole('radio', { name: 'Nobody' })).toBeChecked();
  await page.getByLabel('Something else, in your own words').fill('Sober by June');
  await expect(main(page)).toContainText("That's three. Take one off to pick another.");
  await expect(page.getByLabel('Travel')).toBeDisabled();
  await expect(main(page)).toContainText('Closer to my faith or values, your own words: kept encrypted on this phone.');
  await clean(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(main(page)).toContainText('Saved.');
  expect(sent.filter((s) => s.includes('striving'))).toEqual(['/api/profile/striving {"picks":["dad"],"seen":"nobody"}']);
  expect(sent.join()).not.toMatch(/faith|Sober/i);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/faith|Sober/i);
  await page.reload();
  await expect(page.getByLabel('Closer to my faith or values')).toBeChecked(); await expect(page.getByLabel('A better dad')).toBeChecked();
  await expect(page.getByLabel('Something else, in your own words')).toHaveValue('Sober by June');
  await clean(page);
  await page.getByRole('button', { name: 'Make it a plan for A better dad' }).click();
  await expect(page.getByLabel('Your goal, in your own words')).toHaveValue('15 minutes of phone-free time with my child');
});

test('another man sees it on his profile only when he said so, and how he looks to others says the same', async ({ page, browser }) => {
  const him = await signUp(page);
  await page.goto('/welcome/working-towards'); await page.getByLabel('My own business').check();
  await page.getByRole('button', { name: 'Save' }).click(); await expect(main(page)).toContainText('Saved.');
  const ctx = await browser.newContext({ baseURL: new URL(page.url()).origin, ignoreHTTPSErrors: true, serviceWorkers: 'block' }), p2 = await ctx.newPage();
  await signUp(p2);
  const line = () => p2.evaluate(async (h) => (await (await fetch(`/api/members/${h}`)).json()).towards, him);
  expect(await line()).toBe('');
  await page.goto('/profile/preview'); await expect(page.locator('[data-part="towards"]')).toContainText('Not shown.');
  await page.getByRole('link', { name: 'Change this' }).click();
  await main(page).getByRole('radio', { name: 'Any man on MCSA' }).check(); await page.getByRole('button', { name: 'Save' }).click(); await expect(main(page)).toContainText('Saved.');
  expect(await line()).toBe('Working towards: my own business');
  // L1115: the same choice puts it on his walk-out and his welcome card, and the strip once he shares the card
  await page.goto('/welcome/walkout'); await expect(page.locator('[data-towards]')).toHaveText('Working towards: my own business'); await clean(page);
  await page.goto('/welcome/card'); await expect(page.locator('.welcome-card [data-towards]')).toHaveText('Working towards: my own business');
  await expect(page.locator('main')).toContainText('Any man who sees your card sees what you are working towards.'); await clean(page);
  await page.locator('[data-action="n100.share"]').click(); await expect(page.locator('main')).toHaveAttribute('data-shared', 'true');
  await p2.goto('/majita/new-brothers'); await expect(p2.getByRole('listitem').filter({ hasText: him }).locator('[data-towards]')).toHaveText('Working towards: my own business');
  await page.goto('/profile/preview'); await expect(page.locator('[data-part="towards"]')).toContainText('Working towards: my own business');
  await ctx.close();
});

test('a failed save says so and keeps his picks; signed out it names nobody; joining leads on, picked or not', async ({ page }) => {
  await page.goto('/welcome/customise');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('link', { name: 'Done' }).click();
  await expect(main(page)).toHaveAttribute('data-state', 'signed_out');
  await page.getByRole('link', { name: 'Skip' }).click(); await expect(page).toHaveURL(/\/welcome\/privacy$/);
  await signUp(page);
  await page.goto('/welcome/working-towards?from=joining'); await page.getByLabel('Travel').check();
  await page.route('**/api/profile/striving', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(main(page)).toContainText("MCSA didn't answer, so we can't say if that went through."); await expect(page.getByLabel('Travel')).toBeChecked();
  await expect(page.getByRole('link', { name: 'Skip' })).toBeVisible();
});
