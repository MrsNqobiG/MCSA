import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

/** G44: common questions, words, house rules, ON-11 pick your avatar, MS-26 notifications on his phone — recovered from Gemini. */
const houseRules: string[] = JSON.parse(fs.readFileSync('config/firesides.v0.json', 'utf8')).houseRules;
const PRESETS: { n: number; src: string }[] = JSON.parse(fs.readFileSync('config/avatar-presets.v0.json', 'utf8')).presets;
async function shell(page: Page) {
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
test.use({ viewport: { width: 320, height: 640 } });

test('common questions: reached from About, searched, filtered, cleared; an empty search says so', async ({ page }) => {
  await page.goto('/settings/about');
  await page.locator('[data-faq-link]').click();
  const rows = page.locator('[data-answer]');
  await expect(rows).toHaveCount(9);
  await page.getByLabel('Search the questions').fill('journal');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('never sent to us');
  await page.getByRole('button', { name: 'No signal' }).click();
  await expect(rows).toHaveCount(0);
  await expect(page.locator('main')).toContainText('No question matches that.');
  await shell(page);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(rows).toHaveCount(9);
  await expect(page.locator('main')).not.toContainText(/proof|⟦/);
});

test('every link on the public pages opens a real page', async ({ page, request }) => {
  for (const path of ['/public/faq', '/public/glossary', '/public/guidelines']) {
    await page.goto(path);
    const hrefs = await page.locator('main a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    for (const h of new Set(hrefs)) expect((await request.get(h)).status(), `${path} → ${h}`).toBe(200);
  }
});

test('the questions and the words can be read without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  for (const [path, n] of [['/public/faq', 9], ['/public/glossary', 11]] as const) {
    await page.goto(path);
    await expect(page.locator('[data-answer]')).toHaveCount(n);
  }
  await ctx.close();
});

test('house rules: the same list the rooms use, and safety is never a report', async ({ page }) => {
  await page.goto('/public/guidelines');
  await expect(page.locator('ol li')).toHaveText(houseRules);
  await expect(page.getByRole('link', { name: 'Get help for him' })).toHaveAttribute('href', '/worried');
  await shell(page);
});

test('ON-11: his words find pictures and are never sent; signed out, nothing is called saved', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));
  await page.goto('/avatar/gallery');
  await page.locator('[data-pick-link]').click();
  await page.getByLabel('What does he look like?').fill('zzgrey hair and glasses');
  await page.getByRole('button', { name: 'Find my avatar' }).click();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.getByRole('radio').nth(1).check();
  await expect(page.locator('figure')).toHaveCount(3);
  await shell(page);
  await page.route('**/api/profile/avatar', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await page.locator('[data-save]').click();
  await expect(page.locator('main')).toContainText("Couldn't save your picture right now.");
  await expect(page).toHaveURL(/\/avatar\/pick$/);
  await page.unroute('**/api/profile/avatar');
  await page.locator('[data-save]').click();
  await expect(page.locator('main')).toContainText(/You're not signed in|Couldn't save/);
  expect(sent.filter((s) => s.includes('zzgrey')), 'his words left the phone').toEqual([]);
});

test('ON-11 signed in: the picture he picks is the one his profile really keeps', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'pk_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
  await page.goto('/avatar/pick');
  await page.getByLabel('What does he look like?').fill('beard');
  await page.getByRole('button', { name: 'Find my avatar' }).click();
  const third = page.getByRole('radio').nth(2);
  await third.check();
  const n = await third.getAttribute('value');
  const saved = page.waitForRequest((r) => r.url().endsWith('/api/profile/avatar') && r.method() === 'POST');
  await page.locator('[data-save]').click();
  expect((await saved).postData()).toContain(n!);
  await expect(page).toHaveURL(new RegExp(`/avatar/scene\\?avatar=${n}&saved=1`));
  await page.goto('/profile/edit');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByAltText('Your avatar')).toHaveAttribute('src', PRESETS.find((p) => p.n === Number(n))!.src);
});

test('MS-26: reads the browser\'s real answer, offers no Allow button, and never asks the phone', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { asked: number }).asked = 0;
    class Fake { static permission = 'denied'; static requestPermission() { (window as unknown as { asked: number }).asked++; return Promise.resolve('granted'); } }
    Object.defineProperty(window, 'Notification', { configurable: true, value: Fake });
  });
  await page.goto('/settings/notifications');
  await page.locator('[data-ask-link]').click();
  await expect(page.locator('main[data-screen-code="MS-26"]')).toHaveAttribute('data-permission', 'denied');
  await expect(page.locator('main')).toContainText('Your browser blocks notifications from MCSA.');
  await expect(page.getByRole('button', { name: /allow/i })).toHaveCount(0);
  await shell(page);
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
});
