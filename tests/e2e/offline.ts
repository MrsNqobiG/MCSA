import type { BrowserContext, Page } from '@playwright/test';
import { currentGate } from './gate';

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
 * - G23: the abort above no longer reaches Firefox's worker, so a spec that imports `test` from gate.ts has its connection
 *   really cut, in every engine. Chromium is also told it is offline, as a phone would be.
 * Then a request for an address no cache holds must fail, from the page and through the worker, or this throws.
 */
export async function goTrulyOffline(context: BrowserContext, page: Page, browserName: string): Promise<void> {
  const gate = currentGate();
  if (gate) {
    gate.cut();
    if (browserName === 'chromium') await context.setOffline(true);
  } else {
    if (browserName !== 'firefox') await context.setOffline(true);
    await context.route('**/*', (r) => r.abort('internetdisconnected'));
  }
  const reached = await page.evaluate(async () => {
    try { const r = await fetch('/api/health?offline-proof=' + Date.now(), { cache: 'no-store' }); return r.status; } catch { return null; }
  });
  if (reached !== null) throw new Error(`not offline: an uncached request still reached the server (HTTP ${reached})`);
}
