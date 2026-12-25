import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F35 (N33, N34, ST-19): from the privacy centre he reaches who saw his record and his receipts; a change he makes gets one. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('he changes a switch, finds its receipt, reads the words, downloads it; with no signal the change says it waits', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'rv_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  const research = page.locator('[data-screen-label="S2 Privacy centre"] [data-action="c.toggle"]').nth(2);
  await expect(research).toHaveAttribute('aria-checked', 'false');
  const onScreen = (await research.locator('b').innerText()).trim();
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST'), research.click()]);
  await page.getByRole('link', { name: /Who has seen your record/ }).click();
  await expect(page.locator('main')).toContainText('Nothing is listed yet.');
  await clean(page);
  await page.getByRole('link', { name: 'Back to your privacy settings' }).click();
  await page.getByRole('link', { name: /Your receipts/ }).click();
  const list = page.getByRole('list', { name: 'Your receipts' });
  await expect(list.getByRole('listitem')).toHaveCount(8);
  await expect(list.getByRole('listitem').first()).toContainText(': yes');
  await clean(page);
  const [all] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download all receipts' }).click()]);
  expect(readFileSync(await all.path(), 'utf8').match(/Men's Conference SA: receipt \d/g)).toHaveLength(8);
  await list.getByRole('link').first().click();
  await expect(page.locator('main')).toContainText('Yes, and it counts now');
  await expect(page.getByRole('link', { name: 'Change this' })).toBeVisible();
  const words = (await page.locator('blockquote').innerText()).trim();
  expect(words).toContain(onScreen); // the very words of the switch he pressed
  await clean(page);
  const [one] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()]);
  expect(readFileSync(await one.path(), 'utf8')).toContain(words);
  expect((await page.goto('/privacy/receipts/999'))?.status()).toBe(404);

  // no signal: the change waits, and the receipts page says so
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  await page.route('**/api/consent', (r) => r.abort());
  await research.click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  await page.goto('/privacy/receipts');
  await expect(page.locator('main')).toContainText("A change kept on this phone hasn't reached MCSA yet");
  await expect(list.getByRole('listitem')).toHaveCount(8);
  await list.getByRole('link').first().click();
  await expect(page.locator('main')).toContainText("the answers here can be out of date");
  await clean(page);
});

test('signed out: both pages ask him to sign in and show nothing', async ({ page }) => {
  for (const url of ['/privacy/receipts', '/privacy/receipts/1']) {
    await page.goto(url);
    await expect(page.locator('main')).toContainText('Sign in to see your receipts.');
    await clean(page);
  }
});
