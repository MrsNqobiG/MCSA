import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { CERT_DIR } from '../../tools/dev-cert.mjs';
import { BASE } from './base';

/**
 * A real proxy in front of the test server, that a test can make misbehave per path (FF1, 28 Nov).
 *
 * Why: Playwright's context.route sees the service worker's own requests only in Chromium. In Firefox the worker's
 * fetch went round the route to the live server (CI run 45901650144: the page showed our own 403 and the real
 * directory; every route counted 0 hits), so a route cannot prove the worker's fallback there. A proxy sits on the
 * network itself, so every engine's worker meets the fault exactly as it would meet a gateway or a dropped line.
 *
 * Each proxy listens on its own port, so it is its own origin: its own service worker and its own caches. Tests stay
 * isolated without clearing anything. TEST ONLY: it uses the throwaway localhost certificate (tools/dev-cert.mjs).
 */
export type Fault =
  | { kind: 'status'; status: number } // a proxy's own error page (a gateway's 502, Cloudflare's 530, a 429)
  | { kind: 'drop' } // no signal: the connection is cut before any answer
  | { kind: 'delay'; ms: number } // a slow server: the request is held, then passed on unchanged (ms 0: just counted)
  | { kind: 'serve'; status: number; body: string; headers: Record<string, string> }; // L326: a canned answer, e.g. an old card

export const PROXY_PAGE = 'PROXY-ERROR-PAGE';

export interface FaultProxy {
  origin: string;
  /** Apply a fault to every GET of this exact pathname from now on. */
  fault(pathname: string, f: Fault): void;
  /** How many requests met this path's fault: proof the fault reached the browser at all. */
  hits(pathname: string): number;
  /** L326: the status the real server answered each request passed on under this path's 'delay' fault (e.g. 200, 304). */
  statuses(pathname: string): number[];
  close(): Promise<void>;
}

/**
 * `plain`: listen on http://127.0.0.1 (a secure context without a certificate, so the worker still registers). L326:
 * Chromium and WebKit keep NO HTTP cache for an origin with a certificate error, and the throwaway test certificate is
 * one: a test about the browser's own copy of the card could never fail there. Only for tests that need no sign-in
 * (the app's cookies are Secure).
 */
export async function startFaultProxy(opts: { plain?: boolean } = {}): Promise<FaultProxy> {
  const upstream = new URL(BASE);
  const faults = new Map<string, Fault>();
  const counts = new Map<string, number>();
  const seen = new Map<string, number[]>();
  /** L323 gate: a held request's timer, cleared when the proxy closes, so it never reaches the server during a later test */
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const tls = { key: fs.readFileSync(path.join(CERT_DIR, 'localhost.key')), cert: fs.readFileSync(path.join(CERT_DIR, 'localhost.crt')) };

  const handler = (req: http.IncomingMessage, res: http.ServerResponse) => {
    const pathname = new URL(req.url ?? '/', 'https://localhost').pathname;
    const f = req.method === 'GET' ? faults.get(pathname) : undefined;
    const pass = () => {
      const up = https.request(
        { host: upstream.hostname, port: upstream.port, method: req.method, path: req.url, headers: req.headers, ca: tls.cert },
        (upRes) => {
          if (f) seen.set(pathname, [...(seen.get(pathname) ?? []), upRes.statusCode ?? 0]);
          res.writeHead(upRes.statusCode ?? 502, upRes.headers); upRes.pipe(res);
        }
      );
      up.on('error', () => res.destroy());
      req.pipe(up);
    };
    if (!f) return pass();
    counts.set(pathname, (counts.get(pathname) ?? 0) + 1);
    if (f.kind === 'drop') return req.socket.destroy();
    if (f.kind === 'delay') { const t = setTimeout(() => { timers.delete(t); if (!req.destroyed) pass(); }, f.ms); timers.add(t); return; } // L323 gate: cleared on close
    if (f.kind === 'serve') { res.writeHead(f.status, f.headers); res.end(f.body); return; }
    res.writeHead(f.status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(`<!doctype html><title>Proxy ${f.status}</title><p>${PROXY_PAGE} ${f.status}</p>`);
  };
  const server = opts.plain ? http.createServer(handler) : https.createServer(tls, handler);
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const { port } = server.address() as AddressInfo;

  return {
    origin: `${opts.plain ? 'http' : 'https'}://127.0.0.1:${port}`, // loopback only (the certificate names IP:127.0.0.1); never every interface
    fault: (p, f) => { faults.set(p, f); },
    hits: (p) => counts.get(p) ?? 0,
    statuses: (p) => [...(seen.get(p) ?? [])],
    close: () => new Promise<void>((ok) => { for (const t of timers) clearTimeout(t); timers.clear(); server.closeAllConnections(); server.close(() => ok()); })
  };
}

/**
 * Install the worker on the proxy's origin (its own worker and caches) and wait until it controls the page.
 * Each proxy is a new origin, so every test installs the worker afresh (the whole shell); Firefox took up to 15 s. These
 * specs need the production build (CI, or scripts/dev/e2e.sh): a worker that never registers or never gets ready FAILS,
 * never skips (a timing-based "dev server?" skip hid two slow Firefox registrations, L323 gate).
 */
export async function installWorker(context: BrowserContext, proxy: FaultProxy): Promise<Page> {
  const page = await context.newPage();
  await page.goto(proxy.origin + '/');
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

/** Navigate as his browser does, from the page (so the worker answers), and wait for the NEW document. */
export async function openFromPage(page: Page, pathname: string, timeout = 30_000): Promise<void> {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, pathname);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old).catch(() => false), { timeout }).toBe(true);
  await page.waitForLoadState('domcontentloaded');
}

/**
 * A test whose context lives in its OWN browser (L323, 29 Nov). WebKit under the test tool carried network state from a
 * test that cut the connection into the next one: there the worker then never got ready, or the page never opened
 * (3 of 24 runs right after a cut, 0 of 30 without one). Each test owns its browser, so nothing is carried over. Not a
 * retry: a test still runs once and fails if it fails. The project's own device and launch settings are kept.
 */
export const isolatedTest = base.extend({
  context: async ({ playwright, browserName }, use, testInfo) => {
    const u = testInfo.project.use;
    const browser = await playwright[browserName].launch(u.launchOptions);
    const context = await browser.newContext({
      viewport: u.viewport, userAgent: u.userAgent, deviceScaleFactor: u.deviceScaleFactor, isMobile: u.isMobile, hasTouch: u.hasTouch,
      ignoreHTTPSErrors: true, serviceWorkers: 'allow'
    });
    await use(context);
    await browser.close();
  }
});
