import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

/** G46: on a page that sends nothing, heavy words still bring the way to help, and it stays after he presses Send. */
const HEAVY = `Synthetic test: ${JSON.parse(fs.readFileSync('config/lexicon.v1.json', 'utf8')).categories.distress.en[0]}`;
const help = (page: Page) => page.getByRole('complementary', { name: 'Help is available' }).getByRole('link');
test.use({ viewport: { width: 320, height: 640 } });

test('crew chat: says nobody gets messages, and keeps the help card after sending', async ({ page }) => {
  await page.goto('/crews/crew-dads-gp');
  const box = page.getByLabel('Message your crew');
  await expect(page.locator('main')).toContainText('Nobody gets messages here yet: this crew is only an example.');
  await box.fill('All good here.');
  await expect(help(page)).toHaveCount(0);
  await box.fill(HEAVY);
  await expect(help(page)).toHaveAttribute('href', '/help');
  await page.getByRole('button', { name: /Send to crew/ }).click();
  await expect(box).toHaveValue('');
  await expect(help(page)).toHaveAttribute('href', '/help');
  await expect(page.locator('main')).not.toContainText(/human care/i);
});

for (const [name, url, label, send] of [
  ['huddle', '/crews/crew-dads-gp/huddle', /Share with tonight/, /Post to huddle/],
  ['shoutout', '/shoutouts/new?to=Member003_demo', /.*/, /Send/],
  ['pass it down', '/pass-it-down', /.*/, /.*/]
] as const) {
  test(`${name}: the help card stays after sending`, async ({ page }) => {
    await page.goto(url);
    const form = page.locator('main form').first();
    const box = name === 'huddle' ? page.getByLabel(label) : form.locator('textarea, input[type="text"]').first();
    await box.fill(HEAVY);
    await expect(help(page)).toHaveAttribute('href', '/help');
    await form.locator('button[type="submit"]').filter({ hasText: send }).click();
    await expect(page.locator('main')).toContainText(/Demo, not (sent|posted)|nothing was sent/);
    await expect(help(page)).toHaveAttribute('href', '/help');
  });
}

test('wins: the sheet closes, and the help card is on the page', async ({ page }) => {
  await page.goto('/wins');
  await page.locator('[data-action="n96.shareWin"]').click();
  await page.locator('form textarea').fill(HEAVY);
  await expect(help(page)).toHaveAttribute('href', '/help');
  await page.getByRole('button', { name: 'Share to Wins wall' }).click();
  await expect(page.locator('main')).toContainText('Demo, not posted');
  await expect(page.locator('main').getByRole('complementary', { name: 'Help is available' })).toBeVisible();
});

test('pass it down: the help card is beside the answer he is writing, and stays after he sends', async ({ page }) => {
  await page.goto('/pass-it-down');
  const box = page.locator('.reply-box').first();
  await box.locator('textarea').fill(HEAVY);
  const near = box.getByRole('complementary', { name: 'Help is available' }).getByRole('link');
  await expect(near).toHaveAttribute('href', '/help');
  await box.getByRole('button', { name: 'Add answer' }).click();
  await expect(box.locator('textarea')).toHaveValue('');
  await expect(near).toHaveAttribute('href', '/help');
});

// G51 (mobile-safari on PR 2): "Add answer" was tappable before the page's code ran, so his words went nowhere, silently
test('pass it down: on a slow phone, an answer typed before the page is ready is kept, and heavy words still bring help', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
  await page.goto('/pass-it-down', { waitUntil: 'commit' });
  const box = page.locator('.reply-box').first(), send = box.getByRole('button', { name: 'Add answer' });
  await box.locator('textarea').fill(HEAVY);
  await expect(send).toBeDisabled();
  release();
  await expect(send).toBeEnabled();
  await expect(box.locator('textarea')).toHaveValue(HEAVY);
  await expect(box.getByRole('complementary', { name: 'Help is available' }).getByRole('link')).toHaveAttribute('href', '/help');
});
