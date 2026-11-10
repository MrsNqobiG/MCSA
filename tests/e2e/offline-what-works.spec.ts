import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { goTrulyOffline } from './offline';
import { BASE } from './base';

/**
 * L409 (post-demo workstream 5 item 5): the "What works with no signal" page opens with no signal after one visit,
 * needs no JavaScript, starts with the help link, and states its limits (never claims an iPhone or a real phone).
 */
test.use({ serviceWorkers: 'allow' });

async function installWorker(context: BrowserContext): Promise<Page | null> {
  const page = await context.newPage();
  await page.goto('/');
  const ready = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; }
  });
  if (!ready) return null;
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}

test('it opens with no signal, help link first, and says what is not yet tested', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await goTrulyOffline(context, page!, browserName);
  await page!.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/works-offline.html'; }, 0); });
  let fresh = false;
  for (let i = 0; i < 30 && !fresh; i++) {
    await page!.waitForTimeout(300);
    fresh = await page!.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false);
  }
  if (!fresh) expect(browserName, 'only WebKit may fail an offline navigation in the test tool').toBe('webkit');
  test.skip(!fresh, 'WebKit completes no offline navigation under the test tool: NOT PROVEN on WebKit');
  await expect(page!.getByRole('heading', { name: 'What works with no signal' })).toBeVisible();
  await expect(page!.getByText(/None has been checked on an iPhone yet/)).toBeVisible();
  await page!.keyboard.press('Tab');
  expect(await page!.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  expect(await page!.evaluate(() => document.scripts.length)).toBe(0);
});

test('it reads the same with JavaScript off', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, ignoreHTTPSErrors: true, baseURL: BASE });
  const page = await ctx.newPage();
  await page.goto('/works-offline.html');
  await expect(page.getByRole('heading', { name: 'What works with no signal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  await ctx.close();
});
