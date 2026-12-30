import { appSaved } from './offline';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';
import { test as signalTest, openFresh } from './signal';

/**
 * F145 (BM-42) — share into my journal. A phone's share sheet posts a form to /journal/shared; the same form is posted here.
 * The whole test runs with no signal once the app is on the phone, so the words cannot have reached the server.
 */
test.use({ viewport: { width: 320, height: 640 } });
const share = async (page: Page, parts: Record<string, string>) => {
  await page.evaluate((p) => {
    const f = document.createElement('form');
    f.method = 'POST'; f.enctype = 'multipart/form-data'; f.action = '/journal/shared';
    for (const [k, v] of Object.entries(p)) { const i = document.createElement('textarea'); i.name = k; i.value = v; f.append(i); }
    document.body.append(f); f.submit();
  }, parts);
  await page.waitForURL(/\/journal(\?shared)?$/);
  await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
};
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

signalTest.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow' }); // off by default on Safari's engine, where this test then skipped (F409)
signalTest('with no signal: shared words land in the box, are his to save or leave out, and never replace what he had', async ({ page, signal }) => {
  signalTest.setTimeout(90_000);
  await page.goto('/journal');
  const worker = await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker?.controller)), { timeout: 20_000 }).toBe(true).then(() => true, () => false);
  expect(worker, 'the worker is running').toBe(true);
  await appSaved(page); // G63
  await page.reload();
  await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
  await signal.cut(page);
  const box = page.locator('#entry'), said = page.locator('#journal-status');

  await share(page, { title: 'A page', text: 'Words from another app', url: 'https://example.org/x' });
  await expect(box).toHaveValue('A page\nWords from another app\nhttps://example.org/x');
  await expect(said).toHaveText('What you shared is in the box. Save it, or leave it out.');
  await expect(box).toBeFocused();
  expect(page.url()).toMatch(/\/journal$/);
  await expect(page.locator('main li .text')).toHaveCount(0); // not an entry yet
  await clean(page);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('main li .text')).toHaveText('A page\nWords from another app\nhttps://example.org/x');
  await expect(page.getByRole('button', { name: 'Leave it out' })).toHaveCount(0);

  // he had words he hadn't saved: both are there, and leaving the shared ones out gives his back as they were
  await box.fill('My own words');
  await expect(page.locator('main')).toHaveAttribute('data-draft', 'kept');
  await share(page, { text: 'Second share' });
  await expect(box).toHaveValue('My own words\n\nSecond share');
  await expect(said).toHaveText('What you shared is below your unsaved words. Save it, or leave it out.');
  await page.getByRole('button', { name: 'Leave it out' }).click();
  await expect(box).toHaveValue('My own words');
  await expect(box).toBeFocused();
  await expect(page.locator('main')).toHaveAttribute('data-draft', 'kept');
  await page.reload();
  await expect(box).toHaveValue('My own words');

  // given once: opening the same address again says nothing arrived, and invents nothing
  await openFresh(page, '/journal?shared');
  await expect(said).toHaveText("What you shared didn't arrive. Go back to the other app and share it again.");
  await expect(box).toHaveValue('My own words');
});

test('F145: a reload never doubles his unsaved words, also where the browser puts the box back by itself (Firefox)', async ({ page }) => {
  await page.goto('/journal');
  await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
  await page.locator('#entry').fill('My own words');
  await expect(page.locator('main')).toHaveAttribute('data-draft', 'kept');
  await page.reload();
  await expect(page.locator('#journal-status')).toHaveText('Your unsaved words are still here.');
  await expect(page.locator('#entry')).toHaveValue('My own words');
});

test.describe('a phone with no worker yet', () => {
  test.use({ serviceWorkers: 'block' });
  test('the server never reads the words; the journal says they did not arrive', async ({ page }) => {
    await page.goto('/journal');
    await share(page, { text: 'Words from another app' });
    await expect(page.locator('#journal-status')).toHaveText("What you shared didn't arrive. Go back to the other app and share it again.");
    await expect(page.locator('#entry')).toHaveValue('');
  });
});
