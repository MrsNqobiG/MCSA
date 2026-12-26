import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import http from 'node:http';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import { BASE } from './base';

/**
 * A corrected help card must reach a phone that already holds the old one. /help may be kept by the browser for a day, and
 * the worker asked through that copy, so a wrong number could be stored again after it had been corrected.
 * Plain http on this machine, not gate.ts: over the test certificate Chromium and WebKit keep no browser cache at all, so
 * nothing here could fail. Every test counts what reached the server.
 */
test.use({ serviceWorkers: 'allow' });
const OLD = '<!doctype html><title>Talk to someone now</title><p id="old-card">OLD CARD (test fixture)</p>';
let old = false;
let asked = 0;
let origin = '';
let server: http.Server;
test.beforeEach(async () => {
  old = false; asked = 0;
  server = http.createServer((req, res) => {
    const help = new URL(req.url ?? '/', BASE).pathname === '/help';
    if (help) asked++;
    if (help && old) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000', etag: '"old-card"' }).end(OLD); return; }
    const up = https.request(new URL(req.url ?? '/', BASE), { method: req.method, headers: { ...req.headers, host: new URL(BASE).host }, rejectUnauthorized: false }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
    up.on('error', () => res.destroy());
    req.pipe(up);
  });
  await new Promise<void>((ok) => { server.listen(0, 'localhost', ok); });
  origin = `http://localhost:${(server.address() as AddressInfo).port}`;
});
test.afterEach(async () => { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); });

const keptCard = (page: Page) => page.evaluate(async () => (await (await caches.match('/help'))?.text()) ?? '');
async function withWorker(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(origin + '/');
  const ready = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(r, 15_000, false))]));
  test.skip(!ready, 'NO SERVICE WORKER (dev server?) — this test DID NOT RUN; run against npm run preview');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}

test('the old card is on his phone twice (the worker\'s and the browser\'s): one open later both are gone', async ({ context }) => {
  old = true;
  const page = await withWorker(context);
  expect(await keptCard(page)).toContain('old-card');
  old = false; // the corrected card is live
  const before = asked;
  await page.goto(origin + '/help'); // the kept card at once, checked behind it
  await expect.poll(() => keptCard(page), { timeout: 15_000 }).toContain('href="tel:');
  expect(asked, 'our server was asked, not the browser\'s own copy').toBeGreaterThan(before);
  await page.goto(origin + '/help');
  await expect(page.locator('#old-card')).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('he opened the old card before the app was ever installed: the worker does not store that copy', async ({ context }) => {
  old = true;
  const first = await context.newPage();
  await first.goto(origin + '/help');
  await expect(first.locator('#old-card')).toBeVisible();
  await first.close();
  old = false;
  expect(await keptCard(await withWorker(context))).toContain('href="tel:');
});

test('an unchanged card is not sent again: the server answers "not changed"', async ({ request }) => {
  const card = await request.get('/help');
  const again = await request.get('/help', { headers: { 'if-none-match': card.headers().etag } });
  expect([card.status(), again.status(), (await again.body()).length]).toEqual([200, 304, 0]);
  expect((await request.get('/help', { headers: { 'if-none-match': '"old-card"' } })).status()).toBe(200);
});
