import { test, expect } from '@playwright/test';

/**
 * L909j/L909m (crisis path): the worker's INSTALL keeps the help card whatever happens to the other files it fetches.
 * Chromium only (listed in playwright.config.ts CHROMIUM_ONLY): Playwright tells a worker's own requests apart
 * (request.serviceWorker()) on Chromium alone. Production build only (CI, or E2E_PREVIEW=1).
 */
// L909j: one built chunk FAILING during install must not fail the install (which would throw away the kept card)
test('a built chunk that fails during install does not lose the crisis card', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  let failed = 0;
  await context.route('**/_app/immutable/**', (r) => {
    if (r.request().serviceWorker() && failed === 0) { failed++; return r.abort(); }
    return r.continue();
  });
  const page = await context.newPage();
  await page.goto('/');
  const state = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 15000))]); } catch { return 'not-ready'; }
    for (const k of await caches.keys()) if (k.startsWith('mcsa-help') && (await (await caches.open(k)).match('/help'))) return 'kept';
    return 'not-kept';
  });
  expect(failed, 'a chunk really failed during install').toBe(1);
  expect(state).toBe('kept');
});

// L909m: one built chunk that STALLS (never answers) during install must not hold the install open for ever
test('a built chunk that hangs during install does not stop the worker serving the crisis card', async ({ context }) => {
  test.setTimeout(120_000);
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  let hung = 0;
  await context.route('**/_app/immutable/**', (r) => {
    if (r.request().serviceWorker() && hung === 0) { hung++; return new Promise(() => {}); }
    return r.continue();
  });
  const page = await context.newPage();
  await page.goto('/');
  const state = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 60000))]); } catch { return 'not-ready'; }
    for (const k of await caches.keys()) if (k.startsWith('mcsa-help') && (await (await caches.open(k)).match('/help'))) return 'kept';
    return 'not-kept';
  });
  expect(hung, 'a chunk really hung during install').toBe(1);
  expect(state).toBe('kept');
});

// L909n: a chunk the install missed is kept the first time it is fetched (the partial install heals)
test('a chunk the install missed is kept on its first use', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  let missed = '';
  await context.route('**/_app/immutable/**', (r) => {
    if (r.request().serviceWorker() && !missed) { missed = new URL(r.request().url()).pathname; return r.abort(); }
    return r.continue();
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // L909s: ready can resolve before clients.claim(); the page must be CONTROLLED for its fetch to go through the worker
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  expect(missed, 'a chunk was really missed during install').not.toBe('');
  const inShell = (p: string) => page.evaluate(async (path) => {
    for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match(path))) return true;
    return false;
  }, p);
  expect(await inShell(missed), 'not kept by the install').toBe(false);
  // the page needs it (via the worker): now it is kept
  await page.evaluate((p) => fetch(p).then((r) => r.status), missed);
  await expect.poll(() => inShell(missed)).toBe(true);
});

// L909u (crisis path): no kept card and a network that never answers — /help still gives the numbers, from the worker
test('no kept card and a hung network: /help answers with the numbers from the worker', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  let hung = 0;
  await context.route('**/help', (r) => { if (r.request().serviceWorker()) { hung++; return new Promise(() => {}); } return r.continue(); });
  await page.goto('/help', { timeout: 30_000 });
  await expect(page.locator('body')).toContainText('You can still call:', { timeout: 20_000 });
  expect(hung, 'the worker\'s own network attempt really hung').toBeGreaterThan(0);
});

// L909ae (crisis path): a 200 that is NOT the card (a host's maintenance page) never replaces the kept card
test('a maintenance page answered for /help does not replace the kept crisis card', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const kept = () => page.evaluate(async () => { const r = await caches.match('/help'); return r ? (await r.text()).includes('href="tel:') : false; });
  await expect.poll(kept).toBe(true);
  let served = 0;
  await context.route('**/help', (r) => { if (r.request().serviceWorker()) { served++; return r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Down for maintenance</h1>' }); } return r.continue(); });
  await page.goto('/help');
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); // he sees the kept card
  await expect.poll(() => served).toBeGreaterThan(0); // the background refresh really got the maintenance page
  await page.waitForTimeout(1000);
  expect(await kept(), 'the kept card still holds the numbers').toBe(true);
});

// L909af (re-gate 10): NO kept card and a 200 maintenance page for /help → the worker answers with the numbers, never that page
test('no kept card and a 200 maintenance page for /help: the worker answers with the numbers', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  let served = 0;
  await context.route('**/help', (r) => { if (r.request().serviceWorker()) { served++; return r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Down for maintenance</h1>' }); } return r.continue(); });
  await page.goto('/help');
  await expect(page.locator('body')).toContainText('You can still call:');
  await expect(page.locator('body')).not.toContainText('Down for maintenance');
  expect(served).toBeGreaterThan(0);
});

// L909ag (re-gate 10): a host's 200 maintenance page on an ordinary navigation is not shown: the kept page instead
test('a 200 page our server did not send (no app marker) is never shown on a navigation: the kept page instead', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/access')))).toBe(true); // kept at install
  let served = 0;
  await context.route('**/access', (r) => { if (r.request().serviceWorker()) { served++; return r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Down for maintenance</h1>' }); } return r.continue(); });
  await page.goto('/access');
  await expect(page.getByRole('heading', { name: 'Accessibility and read-aloud' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Down for maintenance');
  expect(served).toBeGreaterThan(0);
});

// L909ah (re-gate 10 major, test rigour): the re-gate 9 blocker run in the REAL worker. Its cache reads reject (a storage
// error) and the network fails: /help and an ordinary navigation still answer with the numbers, never a network error.
test('a storage error on every cache read, offline: /help and a navigation still give the numbers', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const [sw] = context.serviceWorkers();
  expect(sw, 'the worker is reachable').toBeTruthy();
  await sw.evaluate(() => {
    const s = self as unknown as { __broken?: boolean };
    CacheStorage.prototype.match = function () { s.__broken = true; return Promise.reject(new Error('storage error')); };
  });
  let failed = 0;
  await context.route('**/*', (r) => { if (r.request().serviceWorker()) { failed++; return r.abort('internetdisconnected'); } return r.continue(); });
  for (const path of ['/help', '/journal']) {
    await page.goto(path);
    await expect(page.locator('body')).toContainText('You can still call:');
  }
  expect(await sw.evaluate(() => Boolean((self as unknown as { __broken?: boolean }).__broken)), 'the broken read really ran').toBe(true);
  expect(failed).toBeGreaterThan(0);
});
