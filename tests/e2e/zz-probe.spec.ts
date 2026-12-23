import { test, type Page } from '@playwright/test';
import fs from 'node:fs';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import { CERT_DIR } from '../../tools/dev-cert.mjs';

// Which kind of failure reads "page.goto: <unknown error>", and after how long? A tiny server with its own worker.
test.describe.configure({ mode: 'parallel', timeout: 170_000 });
const SW = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { const p = new URL(e.request.url).pathname;
  if (p === '/hang') e.respondWith(new Promise(() => {}));
  if (p === '/error') e.respondWith(Promise.resolve(Response.error()));
  if (p === '/throw') e.respondWith(Promise.reject(new Error('no')));
  if (p === '/hang-in-fetch') e.respondWith(fetch('/server-silent'));
  if (p === '/hang-own-request') e.respondWith(fetch(e.request));
  if (p === '/abort-then-hang') e.respondWith((async () => { const c = new AbortController(); setTimeout(() => c.abort(), 6000); try { return await fetch(e.request, { signal: c.signal }); } catch { return new Promise(() => {}); } })());
  if (p === '/abort-then-error') e.respondWith((async () => { const c = new AbortController(); setTimeout(() => c.abort(), 6000); try { return await fetch(e.request, { signal: c.signal }); } catch { return Response.error(); } })());
  if (p === '/slowbody') e.respondWith(new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('<p>half')); } }), { headers: { 'content-type': 'text/html' } }));
});`;
let server: https.Server, base = '';
test.beforeAll(async () => {
  server = https.createServer({ key: fs.readFileSync(`${CERT_DIR}/localhost.key`), cert: fs.readFileSync(`${CERT_DIR}/localhost.crt`) }, (q, s) => {
    const p = q.url ?? '/';
    if (p === '/sw.js') return void s.writeHead(200, { 'content-type': 'text/javascript' }).end(SW);
    if (p === '/server-drops') return void setTimeout(() => q.socket.destroy(), 1000);
    if (['/server-silent', '/hang-own-request', '/abort-then-hang', '/abort-then-error'].includes(p)) { console.log(`PROBE server got ${p}`); return; }
    s.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><p>ok');
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `https://localhost:${(server.address() as AddressInfo).port}`;
});
async function ready(page: Page) {
  await page.goto(`${base}/`);
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r)); });
}
for (const p of ['/error', '/server-drops', '/hang-in-fetch', '/hang-own-request', '/abort-then-hang', '/abort-then-error']) {
  test(`probe ${p}`, async ({ page }) => {
    await ready(page);
    const t = Date.now();
    const why = await page.goto(`${base}${p}`, { timeout: 100_000 }).then(() => 'loaded', (e: Error) => e.message.split('\n')[0]);
    console.log(`PROBE ${p}: ${why} after ${((Date.now() - t) / 1000).toFixed(1)}s, page now says: ${(await page.locator('body').innerText({ timeout: 3000 }).catch(() => '(unreadable)')).slice(0, 80).replace(/\n/g, ' ')}`);
    if (why !== 'loaded') throw new Error(`page.goto ${why}`);
  });
}
