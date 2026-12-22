import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

/**
 * Light gate L141-148 blockers, step 5 of session 1 (9 Nov):
 *  - service-worker.ts:133-141: an error page from a PROXY (the demo link's gate or Cloudflare: 502, 530, 429) reached
 *    the man as is, instead of the kept app or, failing that, the help card;
 *  - (operator 9 Nov, "Fix (1) only"): a staff page (the expert's queue) went through the worker's 6 s timeout, and its
 *    fallback replaced the expert's queue with the help card. A staff page now waits longer, and with no signal says
 *    so plainly, with a link to the numbers — never the help card in place of his work.
 * In Chromium, context.route also catches the worker's own requests (offline.ts, L88). WebKit's test tool cannot route
 * a worker-controlled page's requests (playwright.config.ts), so these tests run where the route is proven to fire:
 * every test counts its route's hits and fails if the route never fired.
 */
test.use({ serviceWorkers: 'allow' });
// GC11 (user, 20 Dec: "Skip and list them"): Firefox too. Playwright routes a service worker's own requests in Chromium only;
// in Firefox the route never fired (0 hits, CI 15863eb). The worker code is the same in every browser and runs in Chromium.
// Listed for operator review in config/e2e-skips.v0.json.
test.skip(({ browserName }) => browserName !== 'chromium', 'Firefox/WebKit: the test tool cannot route a service worker\'s own requests (Chromium only) — this spec DID NOT RUN there');

async function installWorker(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto('/');
  const ready = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))]); return true; } catch { return false; }
  });
  test.skip(!ready, 'NO SERVICE WORKER (dev server?) — this test DID NOT RUN; run against npm run preview');
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}
/** Navigate as his browser does, from the page, and wait for the NEW document. */
async function open(page: Page, url: string) {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, url);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old).catch(() => false), { timeout: 30_000 }).toBe(true);
  await page.waitForLoadState('domcontentloaded');
}
const PROXY = (status: number) => ({ status, contentType: 'text/html; charset=utf-8', body: `<!doctype html><title>Proxy ${status}</title><p>PROXY-ERROR-PAGE ${status}</p>` });
/** Route one path; returns a counter of how often the route fired. */
async function routePath(context: BrowserContext, path: string, handler: Parameters<BrowserContext['route']>[1]) {
  const hits = { n: 0 };
  await context.route((u) => new URL(u).pathname === path, (route, req) => { hits.n++; return handler(route, req); });
  return hits;
}

for (const status of [502, 530, 429, 500, 503, 408]) {
  test(`a ${status} page from a proxy on the app: he gets the kept app, never the proxy's page`, async ({ context }) => {
    const page = await installWorker(context);
    const hits = await routePath(context, '/', (route) => route.fulfill(PROXY(status)));
    await open(page, '/?screen=home');
    expect(hits.n, 'the route fired: the worker really got the proxy page').toBeGreaterThan(0);
    await expect(page.locator('body')).not.toContainText('PROXY-ERROR-PAGE');
    await expect(page.locator('main.phone')).toBeVisible(); // the app, from the worker's cache
  });
}

test('a 502 from a proxy on a page with no kept copy: the help card, never the proxy page', async ({ context }) => {
  const page = await installWorker(context);
  const hits = await routePath(context, '/directory', (route) => route.fulfill(PROXY(502)));
  await open(page, '/directory');
  expect(hits.n).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText('PROXY-ERROR-PAGE');
  await expect(page).toHaveTitle('Talk to someone now');
});

test('/help with no kept card and a proxy error: the numbers as plain text, never the proxy page', async ({ context }) => {
  const page = await installWorker(context);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  const hits = await routePath(context, '/help', (route) => route.fulfill(PROXY(502)));
  await open(page, '/help');
  expect(hits.n).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText('PROXY-ERROR-PAGE');
  const firstNumber = crisisLines.find((l) => l.href.startsWith('tel:'))?.number ?? '';
  expect(firstNumber.length).toBeGreaterThan(0); // the worker's own last-resort text (offline-fallback.ts) lists it
  await expect(page.locator('body')).toContainText(firstNumber);
});

test('our own 404 still reaches him: only proxy and server failures are replaced', async ({ context }) => {
  const page = await installWorker(context);
  const res = await page.goto('/no-such-page-' + Date.now());
  expect(res?.status()).toBe(404);
  await expect(page).not.toHaveTitle('Talk to someone now');
});

test('a slow staff page (over 6 s) is waited for, and our own answer arrives — not the help card', async ({ context }) => {
  test.setTimeout(60_000);
  const page = await installWorker(context);
  const hits = await routePath(context, '/expert', async (route) => { await new Promise((r) => setTimeout(r, 8000)); await route.continue(); });
  await open(page, '/expert');
  expect(hits.n).toBeGreaterThan(0);
  // signed out, our server answers 403 "verified expert role required": its own page arrived, after the 8 s hold
  await expect(page).toHaveTitle('Something went wrong');
  await expect(page.locator('main.err h1')).toHaveText('403');
  // (this proves the wait is longer than 8 s; the 30 s figure itself is not pinned)
});

for (const path of ['/expert', '/moderate', '/review', '/verify', '/mfa', '/mfa/enrol', '/admin/chain', '/admin/decrypt', '/admin/security']) { // L351/L352/L358: admin pages too
  test(`staff page ${path} with no signal: "No connection" and a link to the numbers, not the help card`, async ({ context }) => {
    const page = await installWorker(context);
    const hits = await routePath(context, path, (route) => route.abort('internetdisconnected'));
    await open(page, path);
    expect(hits.n).toBeGreaterThan(0);
    await expect(page).toHaveTitle('No connection');
    await expect(page.locator('a[href="/help"]')).toBeVisible();
  });
}

for (const path of ['/expertise', '/directory']) {
  test(`${path} is not a staff page: with no signal he gets the help card`, async ({ context }) => {
    const page = await installWorker(context);
    const hits = await routePath(context, path, (route) => route.abort('internetdisconnected'));
    await open(page, path);
    expect(hits.n).toBeGreaterThan(0);
    await expect(page).toHaveTitle('Talk to someone now');
  });
}

test('a proxy error on a staff page: "Server not answering", never the proxy page and never "No connection"', async ({ context }) => {
  const page = await installWorker(context);
  const hits = await routePath(context, '/expert', (route) => route.fulfill(PROXY(530)));
  await open(page, '/expert');
  expect(hits.n).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText('PROXY-ERROR-PAGE');
  await expect(page).toHaveTitle('Server not answering');
  await expect(page.locator('a[href="/help"]')).toBeVisible();
});
