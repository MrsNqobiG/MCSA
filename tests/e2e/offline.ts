import fs from 'node:fs';
import { expect, type BrowserContext, type Page } from '@playwright/test';

const PRECACHED = JSON.parse(fs.readFileSync('src/service-worker.ts', 'utf8').match(/const PRECACHED_PAGES = (\[[^\]]*\]);/)![1].replace(/'/g, '"')) as string[];

/**
 * L130: go truly offline, the same way in every offline leg, and PROVE it (worklist #23, E-164: an offline guard that
 * passes with the network still reachable proves nothing).
 *
 * Measured 8 Nov 2026 (a probe in Firefox and Chromium, each mode separately):
 * - Chromium: setOffline + aborting every request at the context (L88: setOffline alone once let the worker's own
 *   fetches through, so both are kept).
 * - Firefox: setOffline alone and aborting alone EACH block page and worker requests; the two TOGETHER make Firefox
 *   refuse the navigation itself (NS_ERROR_OFFLINE) before the worker can answer — so every offline cold open
 *   "failed" in Firefox though the app serves the card. Firefox gets the abort only.
 * Then a request for an address no cache holds must fail, from the page and through the worker, or this throws.
 */
export async function goTrulyOffline(context: BrowserContext, page: Page, browserName: string): Promise<void> {
  // GC9 tried setOffline alone in Firefox (CI on 59ca0c7): six offline-session-hint legs broke and the worker STILL reached
  // the server (/admin/chain answered 403 from the server, not the worker's 503). Reverted: in this Firefox/Playwright
  // pairing neither mode takes the service worker's own fetches offline (GC12, ledger).
  if (browserName !== 'firefox') await context.setOffline(true);
  await context.route('**/*', (r) => r.abort('internetdisconnected'));
  const reached = await page.evaluate(async () => {
    try { const r = await fetch('/api/health?offline-proof=' + Date.now(), { cache: 'no-store' }); return r.status; } catch { return null; }
  });
  if (reached !== null) throw new Error(`not offline: an uncached request still reached the server (HTTP ${reached})`);
}

/**
 * G63: since the first visit saves the help card first and the app after it, a ready worker promises the numbers only.
 * A test about the APP with no signal waits here for the rest, as it would be on his phone a little later. A test about
 * HELP must not call this: help may never wait for it. The pages are kept last, so the last one means everything is there.
 */
export async function appSaved(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(async (PAGES) => {
    for (const k of await caches.keys()) {
      if (!k.startsWith('mcsa-shell-')) continue;
      const c = await caches.open(k);
      if ((await Promise.all(PAGES.map((p) => c.match(p)))).every(Boolean)) return true;
    }
    return false;
  }, ['/', ...PRECACHED]), { message: 'the rest of the app is saved after the help card', timeout: 30_000 }).toBe(true);
}
