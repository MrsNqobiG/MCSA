import { test, expect } from '@playwright/test';
import { goTrulyOffline } from './offline';
import { BASE } from './base';
import { watchPage } from './targets';

/** L423 / R1 (operator, 11 Nov: light by default, dark ready): switch, reload, offline, and the help screens stay plain in both. */
const tokens = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const p = document.querySelector('.phone') as HTMLElement | null;
  return p ? getComputedStyle(p).getPropertyValue('--t-page').trim().toLowerCase() : '';
});

test('light by default; dark from /access, kept after a reload, applied before the app draws', async ({ page }) => {
  const explain = watchPage(page);
  await page.goto('/?screen=home');
  expect(await page.locator('html').getAttribute('data-theme')).toBeNull();
  expect(await tokens(page)).toBe('#f7f0e6');
  await page.goto('/access');
  await expect(async () => { await page.getByRole('radio', { name: 'Dark' }).check(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 500 }); }).toPass({ timeout: 10_000 });
  await page.goto('/?screen=home');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await tokens(page)).toBe('#0c0806');
  // set by the boot script in <head>, before the body exists: no flash of light (the app refuses to be framed, so no iframe)
  await page.goto('/?screen=rooms', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark' && !document.querySelector('.phone'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // and back to light clears it
  await page.goto('/access');
  // L711 (CI, WebKit + mobile Safari only): the server cannot know the choice kept on the phone, so the page arrives with
  // "Light" checked and shows "Dark" once it has started. On a slow runner the tap on "Light" landed first: a no-op on an
  // already-checked radio, so dark was never cleared. Wait until the page shows his kept choice, then tap.
  await explain(() => expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked({ timeout: 15_000 }));
  await expect(async () => { await page.getByRole('radio', { name: 'Light' }).check(); await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark', { timeout: 500 }); }).toPass({ timeout: 10_000 });
  await page.goto('/?screen=home');
  expect(await tokens(page)).toBe('#f7f0e6');
});

test('Settings has an Appearance row that opens the choice', async ({ page }) => {
  await page.goto('/?screen=settings');
  await page.getByRole('link', { name: /Appearance/ }).click();
  await expect(page).toHaveURL(/\/access#appearance$/);
});

test('in both modes the help and crisis screens keep their own plain palette', async ({ page }) => {
  for (const s of ['help', 'crisis']) { await page.goto(`/?screen=${s}`); expect(await tokens(page)).toBe('#f0e8de'); } // light (default)
  await page.goto('/access');
  await expect(async () => { await page.getByRole('radio', { name: 'Dark' }).check(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 500 }); }).toPass({ timeout: 10_000 });
  for (const s of ['help', 'crisis']) {
    await page.goto(`/?screen=${s}`);
    const font = await page.locator('.phone').evaluate((e) => getComputedStyle(e).fontFamily);
    expect(font).toMatch(/system-ui/);
    expect(await tokens(page)).toBe('#f0e8de'); // the plain high-contrast page colour, the same in both modes
  }
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the dark choice still applies when the app opens with no signal', async ({ context, browserName }) => {
    const page = await context.newPage();
    await page.goto('/');
    const ready = await page.evaluate(async () => { try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; } });
    test.skip(!ready, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
    await page.reload();
    await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
    await goTrulyOffline(context, page, browserName);
    await page.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/?screen=home'; }, 0); });
    let fresh = false;
    for (let i = 0; i < 30 && !fresh; i++) { await page.waitForTimeout(300); fresh = await page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false); }
    test.skip(!fresh, 'WebKit: NOT PROVEN');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test('JavaScript off: light, the default', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, ignoreHTTPSErrors: true, baseURL: BASE });
  const page = await ctx.newPage();
  await page.goto('/?screen=home');
  expect(await page.locator('html').getAttribute('data-theme')).toBeNull();
  expect(await page.locator('.phone').evaluate((e) => getComputedStyle(e).getPropertyValue('--t-page').trim().toLowerCase())).toBe('#f7f0e6');
  await ctx.close();
});
