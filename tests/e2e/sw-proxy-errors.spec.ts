import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { startFaultProxy, PROXY_PAGE, type FaultProxy } from './fault-proxy';

/**
 * Light gate L141-148 blockers, step 5 of session 1 (9 Nov):
 *  - service-worker.ts:133-141: an error page from a PROXY (the demo link's gate or Cloudflare: 502, 530, 429) reached
 *    the man as is, instead of the kept app or, failing that, the help card;
 *  - (operator 9 Nov, "Fix (1) only"): a staff page (the expert's queue) went through the worker's 6 s timeout, and its
 *    fallback replaced the expert's queue with the help card. A staff page now waits longer, and with no signal says
 *    so plainly, with a link to the numbers — never the help card in place of his work.
 * FF1 (28 Nov): the faults come from a real proxy in front of the server (fault-proxy.ts), not context.route, which
 * cannot see the worker's own requests in Firefox. CI run 45901650144 ran build/evidence's version of this spec (22 tests:
 * three more staff paths under /admin); 21 failed in Firefox, every one at its "route fired" check with 0 hits; the 22nd,
 * the 404 test, routes nothing. Every test that injects a fault (all but the 404 test) counts its hits at the proxy and
 * fails if the fault never reached the browser, in every engine, so the spec runs on WebKit too: the old reason for
 * skipping it there (the tool could not route a worker-controlled page) no longer applies.
 */
test.use({ serviceWorkers: 'allow' });

let proxy: FaultProxy;
test.beforeEach(async () => { proxy = await startFaultProxy(); });
test.afterEach(async () => { await proxy?.close(); });

/** Install the worker on the proxy's origin (its own worker and caches) and wait until it controls the page. */
async function installWorker(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(proxy.origin + '/');
  // FF1: each proxy is a new origin, so every test installs the worker afresh (the whole shell); Firefox took up to 15 s.
  // This spec needs the production build (CI, or scripts/dev/e2e.sh): a worker that never registers or never gets ready
  // FAILS, never skips. A timing-based "dev server?" skip hid two slow Firefox registrations (gate, 28 Nov).
  const state = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'no worker support';
    const limit = Date.now() + 30_000;
    let reg;
    while (!(reg = await navigator.serviceWorker.getRegistration()) && Date.now() < limit) await new Promise((r) => setTimeout(r, 200));
    if (!reg) return 'never registered (a dev server has no worker: run the production build)';
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, Math.max(1, limit - Date.now())))]); return 'ready'; } catch { return 'registered, never ready'; }
  });
  expect(state, 'the service worker within 30 s').toBe('ready');
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}
/** Navigate as his browser does, from the page, and wait for the NEW document. */
async function open(page: Page, path: string) {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, path);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old).catch(() => false), { timeout: 30_000 }).toBe(true);
  await page.waitForLoadState('domcontentloaded');
}

for (const status of [502, 530, 429, 500, 503, 408]) {
  test(`a ${status} page from a proxy on the app: he gets the kept app, never the proxy's page`, async ({ context }) => {
    const page = await installWorker(context);
    proxy.fault('/', { kind: 'status', status });
    await open(page, '/?screen=home');
    expect(proxy.hits('/'), 'the fault fired: the worker really got the proxy page').toBeGreaterThan(0);
    await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
    await expect(page.locator('main.phone')).toBeVisible(); // the app, from the worker's cache
  });
}

test('a 502 from a proxy on a page with no kept copy: the help card, never the proxy page', async ({ context }) => {
  const page = await installWorker(context);
  proxy.fault('/directory', { kind: 'status', status: 502 });
  await open(page, '/directory');
  expect(proxy.hits('/directory')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  await expect(page).toHaveTitle('Talk to someone now');
});

test('/help with no kept card and a proxy error: the numbers as plain text, never the proxy page', async ({ context }) => {
  const page = await installWorker(context);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  expect(await page.evaluate(async () => Boolean(await caches.match('/help'))), 'no kept card anywhere after the delete').toBe(false);
  proxy.fault('/help', { kind: 'status', status: 502 });
  // FF1: /help is served max-age=86400, so Firefox's own HTTP cache answered the worker's fetch (0 hits): a real kept
  // copy, but not this test's case. A fresh query still matches the worker's /help branch and skips the HTTP cache.
  await open(page, '/help?no-kept-copy=' + Date.now());
  expect(proxy.hits('/help')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  const firstNumber = crisisLines.find((l) => l.href.startsWith('tel:'))?.number ?? '';
  expect(firstNumber.length).toBeGreaterThan(0); // the worker's own last-resort text (offline-fallback.ts) lists it
  await expect(page.locator('body')).toContainText(firstNumber);
  // the worker's own last-resort answer (offline-fallback.ts), not a kept card that happened to survive
  expect(await page.evaluate(() => document.contentType)).toBe('text/plain');
  await expect(page.locator('body')).toContainText('Offline, and the help card is not saved on this phone yet');
});

test('our own 404 still reaches him: only proxy and server failures are replaced', async ({ context }) => {
  const page = await installWorker(context);
  const res = await page.goto(proxy.origin + '/no-such-page-' + Date.now());
  expect(res?.status()).toBe(404);
  await expect(page).not.toHaveTitle('Talk to someone now');
});

test('a slow staff page (over 6 s) is waited for, and our own answer arrives — not the help card', async ({ context }) => {
  test.setTimeout(60_000);
  const page = await installWorker(context);
  proxy.fault('/expert', { kind: 'delay', ms: 8000 });
  await open(page, '/expert');
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
  // signed out, our server answers 403 "verified expert role required": its own page arrived, after the 8 s hold
  await expect(page).toHaveTitle('Something went wrong');
  await expect(page.locator('main.err h1')).toHaveText('403');
  // (this proves the wait is longer than 8 s; the 30 s figure itself is not pinned)
});

for (const path of ['/expert', '/moderate', '/review', '/verify', '/mfa', '/mfa/enrol']) {
  test(`staff page ${path} with no signal: "No connection" and a link to the numbers, not the help card`, async ({ context }) => {
    const page = await installWorker(context);
    proxy.fault(path, { kind: 'drop' });
    await open(page, path);
    expect(proxy.hits(path)).toBeGreaterThan(0);
    await expect(page).toHaveTitle('No connection');
    await expect(page.locator('a[href="/help"]')).toBeVisible();
  });
}

for (const path of ['/expertise', '/directory']) {
  test(`${path} is not a staff page: with no signal he gets the help card`, async ({ context }) => {
    const page = await installWorker(context);
    proxy.fault(path, { kind: 'drop' });
    await open(page, path);
    expect(proxy.hits(path)).toBeGreaterThan(0);
    await expect(page).toHaveTitle('Talk to someone now');
  });
}

test('a proxy error on a staff page: "Server not answering", never the proxy page and never "No connection"', async ({ context }) => {
  const page = await installWorker(context);
  proxy.fault('/expert', { kind: 'status', status: 530 });
  await open(page, '/expert');
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  await expect(page).toHaveTitle('Server not answering');
  await expect(page.locator('a[href="/help"]')).toBeVisible();
});
