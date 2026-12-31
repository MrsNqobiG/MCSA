import { test, expect } from '@playwright/test';
import http from 'node:http';
import { sayAfter, whatIsOpen } from './never-quiet';

/** L781: a wait for a quiet network that does not end says why, and one that ends says nothing (tests/e2e/never-quiet.ts). */
test.use({ serviceWorkers: 'block' });
const was = [...sayAfter.ms];
test.afterEach(() => { sayAfter.ms = was; });

test('a request nobody answers is named, without its query, and the wait still fails', async ({ page }) => {
  const said: string[] = [], log = console.log;
  await page.route('**/never-answered*', () => {});
  await page.goto('/directory');
  await page.waitForLoadState('networkidle');
  sayAfter.ms = [100];
  console.log = (...a) => { said.push(a.join(' ')); };
  try {
    await page.evaluate(() => { void fetch('/never-answered?q=his-words').catch(() => {}); });
    await expect(page.reload({ waitUntil: 'commit' }).then(() => page.evaluate(() => { void fetch('/never-answered?q=his-words').catch(() => {}); })).then(() => page.waitForLoadState('networkidle', { timeout: 5000 }))).rejects.toThrow(/Timeout 5000ms/);
  } finally { console.log = log; }
  const all = said.join('\n');
  expect(all).toContain('NEVER QUIET — /directory');
  expect(all).toMatch(/GET \/never-answered \(fetch\): no answer yet/);
  expect(all).toMatch(/service worker: /);
  expect(all).not.toContain('his-words');
});

test('an answer that began and never ended is named', async ({ page }) => {
  const server = http.createServer((q, s) => {
    if (q.url !== '/half') { s.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>x</title>'); return; }
    s.writeHead(200, { 'content-type': 'text/plain', 'content-length': '1000' }); s.write('begun');
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/`);
    await page.evaluate(() => { void fetch('/half').then((r) => r.text()).catch(() => {}); });
    await expect.poll(async () => (await whatIsOpen(page)).join('\n'), { timeout: 10_000 }).toMatch(/GET \/half \(fetch\): answered 200, still arriving/);
  } finally { server.closeAllConnections(); server.close(); }
});

test('a page that is quiet has nothing open, and nothing is said', async ({ page }) => {
  const said: string[] = [], log = console.log;
  sayAfter.ms = [60_000];
  console.log = (...a) => { said.push(a.join(' ')); };
  try { await page.goto('/directory'); await page.waitForLoadState('networkidle'); } finally { console.log = log; }
  expect(said.join('\n')).not.toContain('NEVER QUIET');
  expect((await whatIsOpen(page))[0]).toMatch(/^still open, of the last \d+ requests: none$/);
});

// L1016: no app here. The page is busy before it has loaded, and one request comes and goes meanwhile.
test('a page that went quiet before it had loaded is still seen to be quiet', async ({ page }) => {
  const server = http.createServer((q, s) => {
    if (q.url === '/late.js') return void setTimeout(() => s.writeHead(200, { 'content-type': 'text/javascript' })
      .end("const end = performance.now() + 1500; while (performance.now() < end); const r = new XMLHttpRequest(); r.open('GET', '/one', false); r.send();"), 150);
    s.writeHead(200, { 'content-type': 'text/html' }).end(q.url === '/' ? '<!doctype html><title>x</title><script defer src="/late.js"></script>' : 'x');
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/`);
    await page.waitForLoadState('networkidle', { timeout: 15_000 });
    expect((await whatIsOpen(page))[0]).toMatch(/: none$/);
  } finally { server.closeAllConnections(); server.close(); }
});
