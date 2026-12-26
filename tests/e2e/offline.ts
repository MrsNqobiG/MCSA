import type { BrowserContext, Page } from '@playwright/test';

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
 * F239: wait until the worker has taken over and the whole app is on the phone, or fail and say what state it was in. The
 * offline tests used to skip themselves after 8 seconds, so a phone left with no offline help looked like a pass.
 * 30 seconds: on a first visit the worker takes at most ten after the card is in (src/service-worker.ts), and asks again for
 * a missing file on the next page; the slowest start seen here under full load was over 8. Longer than that is a fault.
 * Needs `npm run preview`: the dev server has no worker.
 */
export async function workerReady(page: Page, ms = 30_000): Promise<void> {
  const state = await page.evaluate(async (limit) => {
    if (!('serviceWorker' in navigator)) return 'this browser has no service worker here';
    const until = Date.now() + limit;
    let seen = 'never registered';
    while (Date.now() < until) {
      const r = await navigator.serviceWorker.getRegistration();
      const w = r?.active;
      if (r) seen = w ? `active (${w.state}), but not every file of the app is saved` : r.waiting ? 'waiting' : r.installing ? `still installing (${r.installing.state})` : 'registered, then thrown away: its install failed';
      if (w) {
        const whole = await new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => { if (e.data !== 'here') ok(e.data); }; /* 'here' only says it heard */ setTimeout(ok, 2000, false); w.postMessage('whole?', [c.port2]); });
        if (whole === true) return null;
      }
      await new Promise((ok) => setTimeout(ok, 200));
    }
    const kept = await Promise.all((await caches.keys()).map(async (k) => `${k}: ${(await (await caches.open(k)).keys()).length}`));
    return `${seen}; saved: ${kept.join(', ') || 'nothing'}`;
  }, ms);
  if (state) throw new Error(`the service worker was not ready after ${ms / 1000} s: ${state}`);
}
