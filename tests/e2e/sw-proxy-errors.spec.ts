import { expect } from '@playwright/test';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { startFaultProxy, installWorker, openFromPage as open, PROXY_PAGE, type FaultProxy, isolatedTest as test } from './fault-proxy';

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


for (const status of [502, 530, 429, 500, 503, 408]) {
  test(`a ${status} page from a proxy on the app: he gets the kept app, never the proxy's page`, async ({ context }) => {
    const page = await installWorker(context, proxy);
    proxy.fault('/', { kind: 'status', status });
    await open(page, '/?screen=home');
    expect(proxy.hits('/'), 'the fault fired: the worker really got the proxy page').toBeGreaterThan(0);
    await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
    await expect(page.locator('main.phone')).toBeVisible(); // the app, from the worker's cache
  });
}

test('a 502 from a proxy on a page with no kept copy: the help card, never the proxy page', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/directory', { kind: 'status', status: 502 });
  await open(page, '/directory');
  expect(proxy.hits('/directory')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  await expect(page).toHaveTitle('Talk to someone now');
});

test('/help with no kept card and a proxy error: the worker\'s own tap-to-call page saying the server is not answering, never the proxy page', async ({ context }) => {
  const page = await installWorker(context, proxy);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  expect(await page.evaluate(async () => Boolean(await caches.match('/help'))), 'no kept card anywhere after the delete').toBe(false);
  proxy.fault('/help', { kind: 'status', status: 502 });
  // FF1: /help is served max-age=86400, so Firefox's own HTTP cache answered the worker's fetch (0 hits): a real kept
  // copy, but not this test's case. A fresh query still matches the worker's /help branch and skips the HTTP cache.
  await open(page, '/help?no-kept-copy=' + Date.now());
  expect(proxy.hits('/help')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  // the worker's own last-resort page (offline-fallback.ts), not a kept card that happened to survive: EVERY call line
  // as a tap-to-call link at least 48 dp tall, and (L328) it says the server is not answering, never "No connection",
  // because here a proxy answered
  expect(await page.evaluate(() => document.contentType)).toBe('text/html');
  const calls = crisisLines.filter((l) => l.href.startsWith('tel:'));
  expect(calls.length).toBeGreaterThan(0);
  for (const l of calls) {
    const link = page.locator(`a[href="${l.href}"]`);
    await expect(link, `the last-resort page lists ${l.name}`).toContainText(`${l.name}: ${l.number}`);
    expect((await link.boundingBox())!.height, `${l.name} is at least 48 dp tall`).toBeGreaterThanOrEqual(48);
  }
  await expect(page.locator('main[data-mcsa-fallback="not_answering"]')).toHaveCount(1);
  await expect(page.locator('body')).toContainText('not answering');
  await expect(page.locator('body')).not.toContainText(/No connection|Offline/);
});

test('our own 404 still reaches him: only proxy and server failures are replaced', async ({ context }) => {
  const page = await installWorker(context, proxy);
  const res = await page.goto(proxy.origin + '/no-such-page-' + Date.now());
  expect(res?.status()).toBe(404);
  await expect(page).not.toHaveTitle('Talk to someone now');
});

test('a slow staff page (over 6 s) is waited for, and our own answer arrives — not the help card', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/expert', { kind: 'delay', ms: 8000 });
  const t0 = Date.now();
  await open(page, '/expert');
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
  // signed out, our server answers 403 "verified expert role required": its own page arrived, after the 8 s hold
  await expect(page).toHaveTitle('Something went wrong');
  await expect(page.locator('main.err h1')).toHaveText('403');
  expect(Date.now() - t0, 'the page arrived only after the 8 s hold').toBeGreaterThanOrEqual(8000);
});

test('a page of his whose server stalls, with no kept copy: the help card within 10 s (the 6 s limit), not a long wait', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/directory', { kind: 'delay', ms: 20_000 });
  const t0 = Date.now();
  await open(page, '/directory');
  await expect(page).toHaveTitle('Talk to someone now');
  const took = Date.now() - t0;
  expect(took, 'the card came from the 6 s limit, not the 20 s answer').toBeLessThan(8_500);
  expect(took, 'and not before the 6 s limit (L323 gate: both sides)').toBeGreaterThanOrEqual(5_500);
  expect(proxy.hits('/directory')).toBeGreaterThan(0);
});

test('a page of his that is slow but arrives within the limit (4 s): the page itself, not the help card (L323 gate)', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/directory', { kind: 'delay', ms: 4000 });
  const t0 = Date.now();
  await open(page, '/directory');
  expect(Date.now() - t0).toBeGreaterThanOrEqual(4000);
  await expect(page).not.toHaveTitle('Talk to someone now');
  expect(proxy.hits('/directory')).toBeGreaterThan(0);
});

test('a cut line, then signal back in the SAME browser: the numbers and his pages come back (L323 gate: the WebKit case)', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/directory', { kind: 'drop' });
  await open(page, '/directory');
  await expect(page).toHaveTitle('Talk to someone now');
  proxy.fault('/directory', { kind: 'delay', ms: 0 }); // the line is back
  await open(page, '/help');
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 6_000 });
  await open(page, '/directory', 8_000);
  await expect(page).not.toHaveTitle('Talk to someone now');
});

test('a staff page whose server stalls: the wait ends (the 30 s limit) with the staff page and the numbers link, never the help card', async ({ context }) => {
  test.setTimeout(180_000);
  const page = await installWorker(context, proxy);
  proxy.fault('/expert', { kind: 'delay', ms: 45_000 });
  const t0 = Date.now();
  await open(page, '/expert', 45_000);
  // the wording (a timeout says "No answer", L326 gate) is pinned in sw-help-card.spec.ts; here the limit is
  await expect(page).toHaveTitle(/^(No connection|Server not answering|No answer)$/, { timeout: 40_000 });
  expect(Date.now() - t0, 'the staff wait ended at its limit, before the 45 s answer').toBeLessThan(40_000);
  await expect(page.locator('a[href="/help"]')).toBeVisible();
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
});

test('/help with no kept card and NO connection: the tap-to-call page says "No connection" (L328)', async ({ context }) => {
  const page = await installWorker(context, proxy);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  proxy.fault('/help', { kind: 'drop' });
  await open(page, '/help?no-kept-copy=' + Date.now());
  expect(proxy.hits('/help')).toBeGreaterThan(0);
  await expect(page.locator('main[data-mcsa-fallback="offline"]')).toHaveCount(1);
  await expect(page.locator('body')).toContainText('No connection');
  await expect(page.locator('body')).not.toContainText('not answering');
  const first = crisisLines.find((l) => l.href.startsWith('tel:'))!;
  await expect(page.locator(`a[href="${first.href}"]`)).toBeVisible();
});

test('a page of his with NOTHING kept (no page, no app, no card) and no signal: the tap-to-call page, never the browser error page (L323 gate)', async ({ context }) => {
  const page = await installWorker(context, proxy);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  proxy.fault('/directory', { kind: 'drop' });
  await open(page, '/directory');
  expect(proxy.hits('/directory')).toBeGreaterThan(0);
  await expect(page.locator('main[data-mcsa-fallback="offline"]')).toHaveCount(1);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

for (const path of ['/expert', '/moderate', '/review', '/verify', '/mfa', '/mfa/enrol']) {
  test(`staff page ${path} with no signal: "No connection" and a link to the numbers, not the help card`, async ({ context }) => {
    const page = await installWorker(context, proxy);
    proxy.fault(path, { kind: 'drop' });
    await open(page, path);
    expect(proxy.hits(path)).toBeGreaterThan(0);
    await expect(page).toHaveTitle('No connection');
    await expect(page.locator('a[href="/help"]')).toBeVisible();
    expect((await page.locator('a[href="/help"]').boundingBox())!.height, 'L328: the link to the numbers is at least 48 dp tall').toBeGreaterThanOrEqual(48);
  });
}

// /signin and /recover: operator 10 Nov (OPERATOR_ANSWERS_2026-11-08.md, "Keep the help card"): men use them too
for (const path of ['/expertise', '/directory', '/signin', '/recover']) {
  test(`${path} is not a staff page: with no signal he gets the help card`, async ({ context }) => {
    const page = await installWorker(context, proxy);
    proxy.fault(path, { kind: 'drop' });
    await open(page, path);
    expect(proxy.hits(path)).toBeGreaterThan(0);
    await expect(page).toHaveTitle('Talk to someone now');
    await expect(page.locator('main[data-mcsa-fallback]'), 'the kept help card, not the worker last resort').toHaveCount(0);
  });
}

test('a proxy error on a staff page: "Server not answering", never the proxy page and never "No connection"', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/expert', { kind: 'status', status: 530 });
  await open(page, '/expert');
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  await expect(page).toHaveTitle('Server not answering');
  await expect(page.locator('a[href="/help"]')).toBeVisible();
});
