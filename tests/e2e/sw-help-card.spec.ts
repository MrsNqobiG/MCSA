import { expect, type Page } from '@playwright/test';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { startFaultProxy, installWorker, openFromPage, PROXY_PAGE, type FaultProxy, isolatedTest as test } from './fault-proxy';
// L326 gate 3: each test in its own browser, as in sw-proxy-errors (WebKit carried a cut line into the next test)

/**
 * L326 (FF1 gate, 28 Nov: two blockers on the help path, found while proving the worker's fallbacks in Firefox).
 *  1. With no kept card, the worker waited on the network for /help with NO time limit: a server or proxy that holds
 *     the line kept him on a blank load for minutes, instead of the numbers. Now: at most 6 s, then the worker's own
 *     list of numbers; the slow answer, if it comes, still refills the kept card.
 *  2. The worker fetched the card through the browser's own HTTP cache (/help is max-age=86400): its install and its
 *     background refresh could store a day-old card, so a corrected number could stay on a phone (pre-mortem C10).
 *     help-guard.spec.ts planted staleness only in the worker's cache, where the HTTP cache then hid this. Now the
 *     install reloads from the network and the refresh asks the server itself, sending the kept card's ETag (an
 *     unchanged card costs an empty 304 in every engine).
 *  3. (29 Nov, first browser run) WebKit kept the worker's own answer for the card's lifetime and showed it again without
 *     asking the worker: the worker's answer is now marked no-store.
 * Every engine; each test counts its fault's hits at the proxy. The proxy is plain http on loopback here: Chromium and
 * WebKit keep no HTTP cache for an origin with a certificate error, so over the test certificate these could not fail.
 */
test.use({ serviceWorkers: 'allow' });

let proxy: FaultProxy;
test.beforeEach(async () => { proxy = await startFaultProxy({ plain: true }); });
test.afterEach(async () => { await proxy?.close(); });

const firstNumber = crisisLines.find((l) => l.href.startsWith('tel:'))?.number ?? '';
const keptCard = (page: Page) => page.evaluate(async () => {
  const r = await caches.match('/help');
  return r ? r.text() : null;
});

test('no kept card and a server that never answers: the numbers within 10 s, not a blank load', async ({ context }) => {
  test.setTimeout(120_000);
  expect(firstNumber.length).toBeGreaterThan(0);
  const page = await installWorker(context, proxy);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  proxy.fault('/help', { kind: 'delay', ms: 60_000 });
  const started = Date.now();
  await openFromPage(page, '/help?hung=' + Date.now(), 10_000);
  await expect(page.locator('body')).toContainText(firstNumber);
  expect(Date.now() - started, 'the numbers arrived within 10 s').toBeLessThan(10_000);
  expect(proxy.hits('/help')).toBeGreaterThan(0);
  await expect(page.locator('body')).not.toContainText(PROXY_PAGE);
  // the worker's own page, and it says only what it knows: nothing came back in time (gate 3)
  await expect(page.locator('main[data-mcsa-fallback="no_answer"]')).toHaveCount(1);
  await expect(page.locator('body')).toContainText('your connection or our server may be down');
  await expect(page.locator('body')).not.toContainText(/No connection|not answering/);
});

test('no kept card and the card arrives: it is shown AND kept for the next open with no signal (L326 gate 3)', async ({ context }) => {
  const page = await installWorker(context, proxy);
  await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-help')) await caches.delete(k); });
  proxy.fault('/help', { kind: 'delay', ms: 0 });
  await openFromPage(page, '/help?fresh=' + Date.now());
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator('main[data-mcsa-fallback]')).toHaveCount(0);
  await expect.poll(async () => (await keptCard(page)) ?? '', { timeout: 10_000, message: 'the card that arrived is kept' }).toContain('href="tel:');
});

test('a corrected card reaches a phone whose browser still holds the old one: the kept card is replaced', async ({ context }) => {
  test.setTimeout(120_000);
  // the old card is what the server answered when the worker installed: it sits in the worker's cache AND the browser's
  // HTTP cache, with the card's own long lifetime and an old validator — as on a real phone after a corrected deploy
  const OLD = '<!doctype html><title>Talk to someone now</title><p id="old-card">OLD CARD (test fixture)</p>';
  proxy.fault('/help', { kind: 'serve', status: 200, body: OLD, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000', etag: '"old-card"' } });
  const page = await installWorker(context, proxy);
  expect(await keptCard(page)).toContain('old-card');
  // the corrected card is deployed: the proxy now passes /help to the real server, counting every request
  proxy.fault('/help', { kind: 'delay', ms: 0 });
  const hitsBefore = proxy.hits('/help'); // the install's own fetch already counted: only the re-check's own hit proves it
  await openFromPage(page, '/help'); // cache-first: the old card at once, re-checked in the background
  await expect.poll(async () => (await keptCard(page)) ?? '', { timeout: 15_000, message: 'the kept card was replaced by the current one' }).toContain('href="tel:');
  expect(await keptCard(page)).not.toContain('old-card');
  expect(proxy.hits('/help') - hitsBefore, 'the re-check reached the network, not the browser cache').toBeGreaterThan(0);
  await openFromPage(page, '/help');
  await expect(page.locator('#old-card')).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  // the worker's answer is never kept by the browser itself: WebKit showed its own copy of the old card on every later
  // open without asking the worker (29 Nov). The header is checked in every engine; the opens above prove it in WebKit.
  expect(await page.evaluate(async () => (await fetch('/help')).headers.get('cache-control'))).toBe('no-store');
});

test('a new worker never stores the card the browser kept from before a correction', async ({ context }) => {
  test.setTimeout(120_000);
  const OLD = '<!doctype html><title>Talk to someone now</title><p id="old-card">OLD CARD (test fixture)</p>';
  proxy.fault('/help', { kind: 'serve', status: 200, body: OLD, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000', etag: '"old-card"' } });
  // he opened the card before the correction (no worker yet: the card itself has no script), so his browser keeps it
  const first = await context.newPage();
  await first.goto(proxy.origin + '/help');
  await expect(first.locator('#old-card')).toBeVisible();
  await first.close();
  proxy.fault('/help', { kind: 'delay', ms: 0 }); // the corrected card is deployed
  const page = await installWorker(context, proxy);
  expect(await keptCard(page), 'the worker installed the current card, not the old copy the browser kept').toContain('href="tel:');
  expect(await keptCard(page)).not.toContain('old-card');
});

test('an unchanged card costs an empty 304 on the re-check, never the whole card again', async ({ context }) => {
  const page = await installWorker(context, proxy);
  proxy.fault('/help', { kind: 'delay', ms: 0 }); // pass through, counting and recording the status
  await openFromPage(page, '/help');
  await expect.poll(() => proxy.statuses('/help'), { timeout: 15_000 }).toContain(304);
  expect(proxy.statuses('/help')).not.toContain(200);
});

test('a staff page whose server stalls past the 30 s limit: "No answer" (the worker cannot tell a stalled server from a stalled line), never "No connection" or "Server not answering"', async ({ context }) => {
  test.setTimeout(180_000);
  const page = await installWorker(context, proxy);
  proxy.fault('/expert', { kind: 'delay', ms: 45_000 });
  await openFromPage(page, '/expert', 45_000);
  await expect(page).toHaveTitle('No answer', { timeout: 40_000 });
  await expect(page.locator('body')).toContainText('your connection or our server may be down');
  await expect(page.locator('a[href="/help"]')).toBeVisible();
  expect(proxy.hits('/expert')).toBeGreaterThan(0);
});
