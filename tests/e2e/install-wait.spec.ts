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
const test = base.extend<{ slow: { url: string; hold: Set<string>; asked: Set<string> } }>({
  slow: async ({}, use) => {
    const hold = new Set<string>(), asked = new Set<string>();
    const pem = (f: string) => fs.readFileSync(path.join(CERT_DIR, f));
    const app = new URL(BASE);
    const relay = https.createServer({ key: pem('localhost.key'), cert: pem('localhost.crt') }, (req, res) => {
      const p = new URL(req.url ?? '/', BASE).pathname;
      asked.add(p);
      if (hold.has(p)) return; // never answers
      const up = https.request({ host: app.hostname, port: app.port, path: req.url, method: req.method, headers: { ...req.headers, host: app.host }, rejectUnauthorized: false }, (r: http.IncomingMessage) => {
        res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res);
      });
      up.on('error', () => res.destroy());
      req.pipe(up);
    });
    await new Promise<void>((r) => relay.listen(0, 'localhost', r));
    await use({ url: `https://localhost:${(relay.address() as AddressInfo).port}`, hold, asked });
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
