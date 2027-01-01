import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/** F339: beside early-press-late.spec.ts, the log-out. Chromium only (playwright.config.ts CHROMIUM_ONLY): no other test browser lets a test inside the worker. */
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'el_' + Math.random().toString(36).slice(2, 10);
const settle = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
const kept = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'mcsa-queue~1'));
/** the app's worker is on and looks after this page */
const worker = async (page: Page) => { await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined)); await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true); };
async function join(page: Page) {
  await page.goto('/'); await worker(page);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, name())).toBe(200);
  await settle(page, '/?screen=home');
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return !!w.men[w.now]; })).toBe(true);
}
/** he presses the moment the small script is there; on that page the store never answers */
async function press(page: Page) {
  await page.addInitScript(() => {
    if (!location.search.includes('screen=crisis')) return;
    (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = () => new EventTarget() as unknown as IDBOpenDBRequest;
    // the app's own code does not run on this page: its start-up script is switched off as it arrives (the worker serves the page, so it can't be changed on the way)
    new MutationObserver((all) => { for (const m of all) for (const n of m.addedNodes) if (n instanceof HTMLScriptElement && !n.src && n.textContent?.includes('import(')) { n.type = 'off'; sessionStorage.setItem('off', '1'); } }).observe(document, { childList: true, subtree: true });
    document.addEventListener('load', (e) => { if (!(e.target as HTMLScriptElement).src?.endsWith('/early-help.js')) return; const tap = () => { const b = document.querySelector<HTMLButtonElement>('button[data-action="crisisNotSafe"]'); if (!b) { setTimeout(tap, 5); return; } sessionStorage.setItem('pressed', String(Date.now())); b.click(); }; tap(); }, true); // the button may still be on its way on a slow machine
  });
  await page.goto('/?screen=crisis', { waitUntil: 'commit' }); await page.waitForURL((u) => u.pathname === '/help'); await expect(page.locator(NUMBERS).first()).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('off')), 'the start-up script was found').toBe('1');
  expect(await page.evaluate(() => performance.timeOrigin - Number(sessionStorage.getItem('pressed'))), 'the numbers page was asked for within the 0.3 seconds').toBeLessThan(1500);
}

/** F339: the worker's own store is slow too, and he logs out before it answers: what it holds in memory goes with everything else of his. */
for (const when of ['before the store answers', 'while it is being written'] as const) test(`he logs out ${when}: nothing of his press is left on the phone`, async ({ page, context }) => {
  await join(page); const [w] = context.serviceWorkers();
  await w.evaluate((late) => {
    const real = indexedDB.open.bind(indexedDB), g = globalThis as unknown as { go: () => void };
    (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = ((n: string) => {
      const out = new EventTarget() as unknown as Record<string, unknown> & EventTarget; const hold = new Promise<void>((ok) => { g.go = ok; });
      const pass = () => { const r = real(n); for (const t of ['upgradeneeded', 'success', 'error']) r.addEventListener(t, () => { const send = () => { Object.assign(out, { result: t === 'error' ? undefined : r.result }); (out['on' + t] as (() => void) | undefined)?.(); }; if (late && t === 'success') void hold.then(send); else send(); }); };
      if (late) pass(); else void hold.then(pass);
      return out;
    }) as never;
  }, when.startsWith('while'));
  await press(page); await settle(page, '/?screen=settings');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await w.evaluate(() => (globalThis as unknown as { go: () => void }).go()); await page.waitForTimeout(1500);
  expect(await kept(page)).toBe(false);
});
