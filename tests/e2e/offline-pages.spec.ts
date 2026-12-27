import { appSaved } from './offline';
import type { BrowserContext, Page } from '@playwright/test';
import { test, expect, openFresh } from './signal';

/**
 * L414 (post-demo workstream 5; support tools "survive going offline"): the accessibility settings and the calm tools
 * open with no signal. /access and /tools are kept when the app is installed (no visit needed); a tool page after one
 * visit with signal. The Firesides page is never kept. A staff page is still never kept; /help is unchanged.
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

const inShell = (page: Page, path: string) => page.evaluate(async (p) => {
  for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match(p))) return true;
  return false;
}, path);

test('with no signal: /access and /tools open with no earlier visit (kept at install)', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  // kept by the install itself: no visit to either page has happened in this context
  await expect.poll(() => inShell(page!, '/access')).toBe(true);
  await expect.poll(() => inShell(page!, '/tools')).toBe(true);
  expect(await inShell(page!, '/tools/box'), 'a tool page is not kept until it is visited').toBe(false);
  await signal.cut(page!);
  await openFresh(page!, '/access');
  await expect(page!.getByRole('heading', { name: 'Accessibility and read-aloud' })).toBeVisible();
  await openFresh(page!, '/tools');
  await expect(page!.getByRole('heading', { name: 'Tools', exact: true })).toBeVisible();
});

test('F16: with no signal and no earlier visit, he looks back on his week and it is saved', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  for (const p of ['/better-man', '/better-man/lookback', '/better-man/challenges', '/better-man/tools']) await expect.poll(() => inShell(page!, p), p).toBe(true);
  await signal.cut(page!);
  await openFresh(page!, '/better-man/lookback');
  await page!.getByLabel('What happened?').fill('We talked');
  await page!.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page!.getByText('Saved on this phone, in your journal.')).toBeVisible();
});

test('with no signal: a tool page opens after one visit, and the tool works', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await page!.goto('/tools/sigh'); // one visit with signal
  await expect.poll(() => inShell(page!, '/tools/sigh')).toBe(true);
  await page!.goto('/');
  await signal.cut(page!);
  await openFresh(page!, '/tools/sigh');
  await expect(page!.getByRole('heading', { name: 'Cyclic sighing' })).toBeVisible();
  await page!.getByRole('button', { name: '1 minute' }).click();
  await expect(page!.getByText('Breathe in', { exact: true })).toBeVisible();
  await expect(page!.getByRole('button', { name: 'Stop' })).toBeVisible();
});

test('the Firesides page is never kept on the phone (a shared phone must not show he opened it)', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await page!.goto('/firesides');
  await page!.waitForLoadState('networkidle');
  expect(await inShell(page!, '/firesides')).toBe(false);
  await page!.goto('/');
  await signal.cut(page!);
  await openFresh(page!, '/firesides');
  // with no signal it is the help card, never a Fireside
  await expect(page!.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(await page!.locator('body').innerText()).not.toMatch(/Firesides|LGBTQ|Deaf|blind|wheelchair/i);
});

test('with no signal: a staff page is still never kept, and /help still answers', async ({ context, signal }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await signal.cut(page!);
  await openFresh(page!, '/review');
  await expect(page!.getByRole('heading', { name: 'No connection' })).toBeVisible();
  await openFresh(page!, '/help');
  await expect(page!.locator('a[href^="tel:"]').first()).toBeVisible();
});
