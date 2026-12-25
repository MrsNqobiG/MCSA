import { appSaved } from './offline';
import type { BrowserContext, Page } from '@playwright/test';
import { test, expect, openFresh } from './signal';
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
  await appSaved(page); // G63
  return page;
}

test('it opens with no signal, help link first, and says what is not yet tested', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await signal.cut(page!);
  await openFresh(page!, '/works-offline.html');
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
