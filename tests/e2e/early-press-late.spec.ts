import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F339 (built first as F274): he presses "I'm not safe" before the app is running, and the phone's store is slower than the 0.3 seconds the numbers may wait. The page is
 * gone before the note can be kept, so the app's worker keeps it. The worker is on here, as on a real phone. The store is slow for the page he
 * presses on only. Not run on WebKit (playwright.config.ts WORKER_REQUESTS_SEEN): Playwright can't follow a page there that a worker looks after.
 */
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'el_' + Math.random().toString(36).slice(2, 10);
const settle = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
const ask = (page: Page) => page.locator('[data-host="ask-now"]');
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

test('the numbers come at once, and he is still asked when he comes back; only his Yes sends it', async ({ page }) => {
  await join(page); const sent: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') sent.push(''); });
  await press(page); await expect.poll(() => kept(page)).toBe(true); expect(sent).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })), 'nothing readable says it').not.toMatch(/notSafe|crisis|early/i);
  await settle(page, '/'); await expect(ask(page)).toContainText('That press has not been sent.'); await expect(page.locator(NUMBERS).first()).toBeVisible(); expect(sent).toEqual([]);
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team'); expect(sent).toHaveLength(1);
  await expect.poll(() => kept(page)).toBe(false);
});

test('another man is next: he is not asked, and it is deleted unsent', async ({ page, context }) => {
  await join(page); await press(page); await expect.poll(() => kept(page)).toBe(true); await context.clearCookies();
  const sent: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') sent.push(''); });
  await join(page); await expect.poll(() => kept(page)).toBe(false); await page.waitForTimeout(800); await expect(ask(page)).toHaveCount(0); expect(sent).toEqual([]);
});

test('nobody has signed in on this phone: the numbers, and nothing is made', async ({ page }) => {
  await page.goto('/'); await worker(page);
  await press(page); await page.waitForTimeout(1000); expect(await kept(page)).toBe(false);
});
