import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F257 (X-24) — the status line right after help on staff pages of each kind, and nowhere a man can see it. Real screens. */
const has = async (page: Page, url: string) => {
  await page.goto(url); const line = page.getByRole('complementary', { name: 'How MCSA is doing' });
  await expect(line, url).toHaveCount(1); await expect(line).toHaveAttribute('data-well', 'false'); // no real phone gets an alert in a test
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), url).toBe(true);
  // help first, then the line
  expect(await page.evaluate(() => [...document.querySelectorAll('a[href]')].slice(0, 2).map((a) => a.getAttribute('href'))), url).toEqual(['/help', '/staff/status']);
};
const sound = async (page: Page) => { for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null)))); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); } };

test('a man and a visitor never see it', async ({ page, request, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const url of ['/better-man', '/numbers', '/help']) { await page.goto(url); await expect(page.locator('.mcsa-doing')).toHaveCount(0); }
  expect((await request.get(baseURL + '/admin/__data.json')).status()).not.toBe(500); expect(await (await request.get(baseURL + '/admin/__data.json')).text()).not.toMatch(/on call|alerts/i);
});
test('a moderator has it on every kind of his pages', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  for (const url of ['/moderate?why=e2e', '/staff/shift', '/staff/guide', '/moderate/huddle']) { await has(page, url); await sound(page); }
  await page.getByRole('link', { name: 'See how MCSA is doing' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('How MCSA is doing'); await expect(page.locator('.mcsa-doing')).toHaveCount(0); // that page says it all
});
test('a professional and an admin have it', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  await signInAsSyntheticExpert(page); for (const url of ['/expert', '/expert/bookings']) await has(page, url); await sound(page);
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } }), admin = await c.newPage();
  await signInAsSyntheticAdmin(admin); for (const url of ['/admin', '/admin/roles', '/verify']) await has(admin, url); await sound(admin); await c.close();
});
