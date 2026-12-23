import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

/** G49: ON-10 making, ON-21 to ON-23 do-over, MS-12 mute — recovered from Gemini; none has a server behind it. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
test.use({ viewport: { width: 320, height: 640 } });

test('ON-10: says nothing is drawn, and leads to the pictures that exist', async ({ page }) => {
  await page.goto('/avatar/pick');
  await page.locator('[data-making-link]').click();
  await expect(page.locator('main .lede')).toContainText('Nothing is being drawn');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await shell(page, 'ON-10');
  await page.getByRole('link', { name: 'Describe him and see the closest' }).click();
  await expect(page.locator('main[data-screen-code="ON-11"]')).toBeVisible();
});

test('ON-21: sends nothing, keeps his words, and keeps the way to help while they are heavy', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
  await page.goto('/profile/avatar');
  await page.locator('[data-do-over-link]').click();
  const box = page.getByLabel('How should the new one look?'), send = page.getByRole('button', { name: /Try the request/ });
  await send.click();
  await expect(page.locator('main')).toContainText('Say how you want your new avatar to look first.');
  await box.fill('Short beard and glasses');
  await send.click();
  await expect(page.locator('main form [role="status"]')).toContainText('nothing was posted or kept');
  await expect(box).toHaveValue('Short beard and glasses');
  const help = page.getByRole('complementary', { name: 'Help is available' });
  await expect(help).toHaveCount(0);
  await box.fill(`Synthetic test: ${JSON.parse(fs.readFileSync('config/lexicon.v1.json', 'utf8')).categories.distress.en[0]}`);
  await send.click();
  await expect(help.getByRole('link')).toHaveAttribute('href', '/help');
  await shell(page, 'ON-21');
  expect(posts.filter((u) => !u.includes('/api/auth/')), 'something left the phone').toEqual([]);
});

test('ON-21: a signed-in man sees the picture he really picked', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const post = (url: string, body: unknown) => page.evaluate(async ([u, b]) => (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b })).status, [url, JSON.stringify(body)]);
  expect(await post('/api/auth/signup', { handle: 'do_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  expect(await post('/api/profile/avatar', { recipe: { '6': 7 } })).toBe(200);
  await page.goto('/avatar/do-over');
  const alt = JSON.parse(fs.readFileSync('config/avatar-presets.v0.json', 'utf8')).presets.find((p: { n: number }) => p.n === 7).alt;
  await expect(page.getByRole('region', { name: 'Your avatar now' })).toContainText(alt);
});

test('ON-22: a yes says it was not counted, there is no "no", and the report sheet says it cannot send', async ({ page }) => {
  await page.goto('/avatar/do-over/vote');
  await shell(page, 'ON-22');
  await expect(page.getByRole('button', { name: /^No/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Yes, do-over/ }).click();
  await expect(page.locator('main article [role="status"]')).toHaveText('Demo only: your yes was not counted or sent.');
  await page.getByRole('button', { name: 'Report', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Nothing here can be sent.');
});

test('ON-23: both answers are examples, never his own', async ({ page }) => {
  await page.goto('/avatar/do-over/result');
  await expect(page.locator('main .lede')).toContainText('You have no answer waiting');
  await expect(page.getByRole('heading', { name: /^Example:/ })).toHaveCount(2);
  await shell(page, 'ON-23');
});

test('MS-12: says he cannot mute yet, and offers no button that pretends to', async ({ page }) => {
  await page.goto('/messages/mute');
  await expect(page.locator('main .lede')).toContainText("You can't mute a man yet.");
  await expect(page.locator('main').getByRole('button')).toHaveCount(0);
  await shell(page, 'MS-12');
});
