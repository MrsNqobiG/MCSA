import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { BASE } from './base';
import { CERT_DIR } from '../../tools/dev-cert.mjs';

/**
 * F157: the help card must not wait for a page he may never open. The worker keeps about fourteen other pages when it
 * installs; one that never answers must not stop it from taking over, or the card is not there when the signal goes.
 * The browser reaches the app through this test's own server, which passes everything on except the held addresses.
 */
const FILE = '/icons/icon-512.png'; // the worker keeps it; the page itself does not need it

const test = base.extend<{ slow: { url: string; hold: Set<string>; fail: Set<string>; asked: Set<string>; signal: (on: boolean) => void; worker?: (code: string) => string; html?: (page: string) => string } }>({
  slow: async ({}, use) => {
    const hold = new Set<string>(), fail = new Set<string>(), asked = new Set<string>();
    let up = true;
    const state: { worker?: (code: string) => string; html?: (page: string) => string } = {}; // what the worker's code is turned into on its way
    const pem = (f: string) => fs.readFileSync(path.join(CERT_DIR, f));
    const app = new URL(BASE);
    const relay = https.createServer({ key: pem('localhost.key'), cert: pem('localhost.crt') }, (req, res) => {
      const p = new URL(req.url ?? '/', BASE).pathname;
      if (!up) return void req.destroy();
      asked.add(p);
      if (hold.has(p)) return; // never answers
      if (fail.has(p)) { res.writeHead(502); res.end('bad gateway'); return; }
      const on = https.request({ host: app.hostname, port: app.port, path: req.url, method: req.method, headers: { ...req.headers, host: app.host, ...(p === '/service-worker.js' || state.html ? { 'accept-encoding': 'identity' } : {}) }, rejectUnauthorized: false }, (r: http.IncomingMessage) => {
        const change = p === '/service-worker.js' ? state.worker : String(r.headers['content-type']).includes('text/html') ? state.html : undefined;
        if (change) {
          const h = { ...r.headers }; delete h['content-length'];
          let body = ''; r.setEncoding('utf8').on('data', (d) => { body += d; }).on('end', () => { res.writeHead(200, h); res.end(change(body)); });
          return;
        }
        if (p === FILE) r.headers['cache-control'] = 'no-store'; // the browser's own copy must not stand in for it
        res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res);
      });
      on.on('error', () => res.destroy());
      req.pipe(on);
    });
    await new Promise<void>((r) => relay.listen(0, 'localhost', r));
    await use(Object.assign(state, { url: `https://localhost:${(relay.address() as AddressInfo).port}`, hold, fail, asked, signal: (on: boolean) => { up = on; if (!on) relay.closeAllConnections(); } }));
    relay.closeAllConnections(); relay.close();
  },
  baseURL: async ({ slow }, use) => { await use(slow.url); }
});
test.use({ serviceWorkers: 'allow' });

for (const [name, held, open] of [['one of the other pages', '/journal', '/'], ['the app page', '/', '/access']] as const) {
  test(`${name} never answers: the worker still takes over and the numbers open`, async ({ page, slow }) => {
    test.setTimeout(45_000);
    slow.hold.add(held);
    await page.goto(open);
    await expect.poll(() => slow.asked.has(held), { timeout: 10_000 }).toBe(true); // the worker did ask for it
    await expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active)), { message: 'the worker takes over', timeout: 20_000 }).toBe(true);
    slow.hold.add('/help');
    await page.goto('/help');
    expect(await page.locator('a[href^="tel:"]').count()).toBeGreaterThan(0);
  });
}

// F239: the same for the app's own files, on a first visit. There is no older version to fall back on, so the card must not wait.
const whole = (page: import('@playwright/test').Page) => page.evaluate(async (f) => { for (const n of await caches.keys()) if (n.startsWith('mcsa-shell-') && await caches.match(f, { cacheName: n })) return true; return false; }, FILE);
for (const how of ['hold', 'fail'] as const) {
  test(`first visit, one of the app's own files ${how === 'hold' ? 'never answers' : 'fails'}: the numbers open, nothing says "ready", and the file is saved later`, async ({ page, slow }) => {
    test.setTimeout(60_000);
    slow[how].add(FILE);
    await page.goto('/access');
    await expect.poll(() => slow.asked.has(FILE), { timeout: 10_000 }).toBe(true);
    await expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active)), { message: 'the worker takes over', timeout: 20_000 }).toBe(true);
    expect(await whole(page)).toBe(false);
    slow.hold.add('/help');
    await page.goto('/help');
    expect(await page.locator('a[href^="tel:"]').count()).toBeGreaterThan(0);
    slow.hold.delete('/help');
    await page.goto('/welcome/ready');
    await expect(page.locator('main')).toHaveAttribute('data-state', 'partly');
    slow[how].clear();
    if (how === 'fail') { // a held request still has its own two minutes to run
      await page.goto('/access');
      await expect.poll(() => whole(page), { message: 'the missing file is saved on the next open', timeout: 15_000 }).toBe(true);
      await page.goto('/welcome/ready');
      await expect(async () => { // the pages follow the files
        await page.getByRole('button', { name: 'Check again' }).click();
        await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 1000 });
      }).toPass({ timeout: 15_000 });
    }
  });
}

const numbers = (page: import('@playwright/test').Page) => page.locator('a[href^="tel:"]');
const active = (page: import('@playwright/test').Page) => expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active)), { message: 'the worker takes over', timeout: 20_000 }).toBe(true);

test('first visit, the signal goes while the app is still being saved: the card opens, for the app too', async ({ page, slow }) => {
  test.setTimeout(60_000);
  slow.hold.add(FILE);
  await page.goto('/access');
  await expect.poll(() => slow.asked.has(FILE), { timeout: 10_000 }).toBe(true); // asked for after the card is in
  const from = Date.now();
  slow.signal(false);
  await active(page);
  expect(Date.now() - from, 'it does not sit out the ten seconds').toBeLessThan(8000);
  for (const path of ['/help', '/', '/access', '/journal']) {
    await page.goto(path);
    expect(await numbers(page).count(), `${path}: the numbers, never a blank or half a page`).toBeGreaterThan(0);
  }
});

test('first visit, the signal goes after the worker took over with part of the app; the next open with signal fills the gap', async ({ page, slow }) => {
  test.setTimeout(90_000);
  slow.fail.add(FILE);
  await page.goto('/access');
  await active(page);
  slow.signal(false);
  for (const path of ['/help', '/', '/access']) {
    await page.goto(path);
    expect(await numbers(page).count(), path).toBeGreaterThan(0);
  }
  slow.signal(true); slow.fail.clear();
  await page.goto('/access');
  await expect.poll(() => whole(page), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/journal'))), { timeout: 15_000 }).toBe(true);
  slow.signal(false);
  await page.goto('/journal');
  await expect(page.locator('main h1').first()).toBeVisible();
  expect(await numbers(page).count(), 'the page itself now, not the card').toBe(0);
});

test('an update still waits for every file: until then the version he has stays', async ({ page, slow }) => {
  test.setTimeout(90_000);
  await page.goto('/access');
  await active(page);
  await expect.poll(() => whole(page), { timeout: 20_000 }).toBe(true);
  // the same worker with one byte more is an update; its own files are asked for again
  slow.worker = (code) => code + '\n// next'; slow.fail.add(FILE);
  slow.asked.clear();
  const state = await page.evaluate(async () => {
    const r = (await navigator.serviceWorker.getRegistration())!, was = r.active;
    const ended = new Promise<string>((ok) => r.addEventListener('updatefound', () => { const w = r.installing!; w.addEventListener('statechange', () => ok(w.state)); }));
    await r.update().catch(() => {});
    return { ended: await Promise.race([ended, new Promise<string>((ok) => setTimeout(ok, 20_000, 'nothing'))]), same: r.active === was };
  });
  expect(slow.asked.has(FILE), 'the update asked for the file').toBe(true);
  expect(state).toEqual({ ended: 'redundant', same: true });
});

test('he already has the app from before F239: never "partly saved", before or after the update, and his pages open with no signal', async ({ page, slow }) => {
  test.setTimeout(90_000);
  // the version before: its own cache name, and it knows neither of the two new messages
  slow.worker = (code) => {
    const old = code.replace(/mcsa-shell-/g, 'mcsa-shell-old-').replace(/(["'`])whole\?\1/g, '"-"').replace(/(["'`])keep\1/g, '"--"');
    if (old === code || /whole\?/.test(old)) throw new Error('the older worker was not made');
    return old;
  };
  const ready = async () => {
    await page.goto('/welcome/ready');
    await expect(async () => {
      await page.getByRole('button', { name: 'Check again' }).click();
      await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 3000 });
    }).toPass({ timeout: 20_000 });
  };
  await page.goto('/access');
  await active(page);
  await ready();
  expect((await page.evaluate(() => caches.keys())).filter((k) => k.startsWith('mcsa-shell-'))).toEqual([expect.stringContaining('mcsa-shell-old-')]);
  slow.worker = undefined;
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('mcsa-shell-') && !k.startsWith('mcsa-shell-old-')).length === 1 && !(await caches.keys()).some((k) => k.startsWith('mcsa-shell-old-'))), { message: 'the new version took over', timeout: 30_000 }).toBe(true);
  await ready();
  slow.signal(false);
  await page.goto('/journal');
  await expect(page.locator('main h1').first()).toBeVisible();
  expect(await numbers(page).count(), 'his page, not the card').toBe(0);
});

test('the browser threw one of the app\'s files away: the card with no signal, "partly" and then whole again with signal', async ({ page, slow }) => {
  test.setTimeout(90_000);
  await page.goto('/access');
  await active(page);
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/journal'))), { timeout: 20_000 }).toBe(true);
  slow.fail.add(FILE);
  await page.evaluate(async (f) => { for (const n of await caches.keys()) if (n.startsWith('mcsa-shell-')) await (await caches.open(n)).delete(f); }, FILE);
  slow.signal(false);
  for (const path of ['/journal', '/']) {
    await page.goto(path);
    expect(await numbers(page).count(), path).toBeGreaterThan(0);
  }
  slow.signal(true);
  await page.goto('/welcome/ready');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'partly');
  slow.fail.clear();
  await page.goto('/access');
  await expect.poll(() => whole(page), { timeout: 15_000 }).toBe(true);
});

for (const [how, breaks] of [['answers that it is there, and never finishes', 'new Promise(() => {})'], ['cannot look', 'Promise.reject(new Error("synthetic"))']] as const) {
  test(`the worker ${how}: never "ready"`, async ({ page, slow }) => {
    test.setTimeout(60_000);
    // the phone's store stops answering the worker once everything is saved; the page itself can still look
    slow.worker = (code) => `let stuck = false; self.addEventListener('message', (e) => { if (e.data === 'stick') stuck = true; }); { const real = Cache.prototype.keys; Cache.prototype.keys = function (...a) { return stuck ? ${breaks} : real.apply(this, a); }; }\n` + code;
    await page.goto('/access'); await active(page);
    await page.goto('/welcome/ready');
    const main = page.locator('main'), again = () => page.getByRole('button', { name: 'Check again' }).click();
    await expect(async () => { await again(); await expect(main).toHaveAttribute('data-state', 'ready', { timeout: 3000 }); }).toPass({ timeout: 30_000 });
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.active!.postMessage('stick'));
    await again();
    await expect(main).toHaveAttribute('data-state', 'partly', { timeout: 12_000 });
  });
}

test('a new release goes out before the pages are saved: one he opens is not kept beside the old files', async ({ page, slow }) => {
  test.setTimeout(90_000);
  const kept = (f: string) => page.evaluate(async (x) => { for (const n of await caches.keys()) if (n.startsWith('mcsa-shell-') && await caches.match(x, { cacheName: n })) return true; return false; }, f);
  slow.fail.add('/journal'); slow.fail.add('/goals');
  await page.goto('/access'); await active(page);
  await expect.poll(() => kept(FILE), { timeout: 20_000 }).toBe(true);
  await expect.poll(() => kept('/tools'), { timeout: 20_000 }).toBe(true);
  expect(await kept('/journal')).toBe(false);
  // the next release: every page names a file this phone does not have
  slow.html = (h) => h.replace('</head>', '<link rel="modulepreload" href="/_app/immutable/chunks/next-release.js"></head>');
  slow.fail.clear();
  await page.goto('/journal'); await expect(page.locator('main h1').first()).toBeVisible(); // he opens it, with signal
  await page.waitForTimeout(1500);
  expect(await kept('/journal'), 'opened by him').toBe(false);
  await page.goto('/welcome/ready');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'partly', { timeout: 12_000 });
  slow.signal(false);
  await page.goto('/journal');
  expect(await numbers(page).count(), 'the card, never a page that cannot run').toBeGreaterThan(0);
});

test('the worker itself gets pages of a newer release than its files: it keeps none of them, and the card still opens', async ({ page, slow }) => {
  test.setTimeout(60_000);
  slow.html = (h) => h.replace('</head>', '<link rel="modulepreload" href="/_app/immutable/chunks/next-release.js"></head>');
  await page.goto('/access'); await active(page);
  await expect.poll(() => ['/journal', '/goals', '/tools'].every((p) => slow.asked.has(p)), { timeout: 20_000 }).toBe(true);
  await page.waitForTimeout(2000);
  const pages = await page.evaluate(async () => { const all: string[] = []; for (const n of await caches.keys()) if (n.startsWith('mcsa-shell-')) for (const r of await (await caches.open(n)).keys()) all.push(new URL(r.url).pathname); return all.filter((p) => !/\.\w+$/.test(p)); });
  expect(pages).toEqual([]);
  slow.signal(false);
  await page.goto('/journal');
  expect(await numbers(page).count()).toBeGreaterThan(0);
});
