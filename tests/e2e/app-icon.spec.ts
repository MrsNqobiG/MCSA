import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './settled';

/** F396 (ST-24): the app under a plain name. What the phone would read is what the server sends: no phone installed anything here. */
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const manifests = (html: string) => [...html.matchAll(/rel="manifest" href="([^"]+)"/g)].map((m) => m[1]);
test('only the plain page hands the phone the plain name, and every other page the usual one', async ({ page, request }) => {
  await page.goto('/settings/shared-phone'); const lock = page.locator('[data-row="lock"]'); await expect(lock).toContainText('Empty, unless you turned on'); await expect(lock).toHaveAttribute('href', '/settings/reminders'); // F397
  await page.getByRole('link', { name: /App icon/ }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose an app icon'); await clean(page);
  expect(manifests(await (await request.get('/settings/icon')).text())).toEqual(['/manifest.webmanifest']); expect(manifests(await (await request.get('/')).text())).toEqual(['/manifest.webmanifest']);
  expect(manifests(await (await request.get('/settings/icon/plain')).text())).toEqual(['/my-week.webmanifest']); const m = await request.get('/my-week.webmanifest'); expect(m.status()).toBe(200); expect((await m.json()).name).toBe('My Week');
  await page.getByRole('link', { name: 'Use the plain one' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Add it as "My Week"'); // a full load: the phone must read the new name, not keep the old one
  expect(await page.evaluate(() => [...document.querySelectorAll('link[rel="manifest"]')].map((l) => l.getAttribute('href')))).toEqual(['/my-week.webmanifest']); expect(await page.title()).toBe('My Week');
  await expect(page.locator('main')).toContainText('On an iPhone that deletes what is kept only on this phone'); for (const d of ['light', 'dark']) { await page.evaluate((x) => document.documentElement.setAttribute('data-theme', x), d); await clean(page); }
});
test('when the browser offers it, one press adds it, and it says what the phone answered', async ({ page }) => {
  for (const [answer, says] of [['accepted', 'Your phone is adding it as My Week.'], ['dismissed', 'Nothing was added.']]) {
    await page.goto('/settings/icon/plain'); await settled(page); await expect(page.getByRole('button', { name: 'Add My Week' })).toHaveCount(0);
    await page.evaluate((a) => dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: a }) })), answer);
    await page.getByRole('button', { name: 'Add My Week' }).click(); await expect(page.locator('main [role="status"]')).toContainText(says); await expect(page.getByRole('button', { name: 'Add My Week' })).toHaveCount(0);
  }
});
test.describe('an iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  test('gets its own steps, and the plain name and picture for its home screen', async ({ page }) => {
    await page.goto('/settings/icon/plain'); await expect(page.locator('ol')).toContainText('Press the Share button.'); await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'My Week'); await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /\/icons\/plain-apple-180\.png$/);
  });
});
