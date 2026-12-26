import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { NUMBERS } from '../e2e/lines';

/**
 * L185 — which offline features work OVER THE DEMO LINK with the phone's network cut (operator, 9 Nov). Four claims,
 * each its own test (not serial: "which of these work" needs every claim tried even when another fails), each result
 * written fresh to test-results/offline-link.json for the demo script's claims table:
 *   1. cold open   2. the help card   3. "I'm not safe" kept and sent later   4. a check-in kept and sent later.
 * App code is not changed by this loop. The flows mirror tests/e2e/offline-cold-open.spec.ts, crisis-retry.spec.ts and
 * offline-queue.spec.ts, which prove the same things on the local test server.
 * LIMIT: a phone-sized Chromium with a software network cut, and Playwright answers the gate's password prompt every time;
 * a real phone in airplane mode, Safari, the installed home-screen app and a browser killed while offline are not tested.
 * Writes synthetic rows (two new accounts, one help request, one check-in) to the link's demo database: reset it after.
 */
const DRY = process.env.LINK_DRYRUN === '1';
const URL_OK = DRY || /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/.test(process.env.LINK_URL ?? '');
const results: Record<string, { passed: boolean; at: string; where: string; handle?: string }> = {};
const record = (name: string, passed: boolean) => { results[name] = { passed, at: new Date().toISOString(), where: DRY ? 'local dry run' : 'the demo link' }; };
test.afterAll(() => {
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(path.resolve('test-results', 'offline-link.json'), JSON.stringify(results, null, 2)); // fresh each run
});
test.beforeAll(() => { if (!URL_OK) throw new Error('LINK_URL must be the trycloudflare.com address demo-link.mjs printed (or set LINK_DRYRUN=1)'); });

/** The phone loses its network: the browser's offline switch AND every request refused (L88, L130: either alone leaked). */
async function cutNetwork(context: BrowserContext, page: Page) {
  await context.setOffline(true);
  await context.route('**/*', (r) => r.abort('internetdisconnected'));
  const reached = await page.evaluate(async () => { try { const r = await fetch('/api/health?cut=' + Date.now(), { cache: 'no-store' }); return r.status; } catch { return null; } });
  if (reached !== null) throw new Error(`network not cut: the server answered (HTTP ${reached})`);
}
async function restoreNetwork(context: BrowserContext) {
  await context.unroute('**/*');
  await context.setOffline(false); // the browser's own 'online' event fires, as when airplane mode goes off
}
/** Every request that completes WITHOUT the service worker answering it: while the network is cut, this must stay empty. */
function watchForLeaks(context: BrowserContext): string[] {
  const leaked: string[] = [];
  context.on('requestfinished', async (r) => { const res = await r.response().catch(() => null); if (res && !res.fromServiceWorker()) leaked.push(r.url()); });
  return leaked;
}
/** One visit with signal installs the app; the second load is controlled by its service worker, as on his phone. */
async function installApp(page: Page, url = '/?screen=home') {
  await page.goto(url);
  const ready = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 60000))]); return true; } catch { return false; }
  });
  expect(ready, 'the service worker installed over the link').toBe(true);
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 60000 }).toBe(true);
}
async function join(page: Page): Promise<string> {
  const handle = 'link_' + Math.random().toString(36).slice(2, 9);
  await page.goto('/');
  await page.locator('[data-action="goRole"]').click();
  await page.locator('[data-action="goPopiaMember"]').click();
  await page.locator('[data-action="on28.skip"]').click(); // F22: the short story comes before the notice
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'consent');
  await page.locator('[data-action="goAvatar"]').click(); // the A2b defaults: app experience + crisis features on
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-action="goHome"]:visible').first().click();
  await page.locator('[data-action="n99.skip"]').click(); // F22: the walk-out, once
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  return handle;
}
/** Open a screen and let his session check answer first (cutting before it is the no-signal-at-start-up case). */
async function openSignedIn(page: Page, url: string) {
  const me = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/me' && r.ok());
  await page.goto(url);
  await me;
}
/** Navigate from the page, as his browser does, and wait for a NEW document. */
async function openWithNoSignal(page: Page, url: string) {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, url);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false), { timeout: 30000 }).toBe(true);
}
/** What waits in the phone's encrypted queue (as tests/e2e/offline-queue.spec.ts reads it). */
const queued = (page: Page) => page.evaluate(async () => new Promise<{ n: number; bytes: string }>((resolve) => {
  const r = indexedDB.open('mcsa-queue');
  r.onsuccess = () => {
    const db = r.result;
    if (!db.objectStoreNames.contains('items')) { db.close(); resolve({ n: 0, bytes: '' }); return; }
    const g = db.transaction('items').objectStore('items').getAll();
    g.onsuccess = () => { const items = g.result as { ct: Uint8Array }[]; resolve({ n: items.length, bytes: items.map((i) => Array.from(i.ct, (c) => String.fromCharCode(c)).join('')).join('|') }); db.close(); };
  };
  r.onerror = () => resolve({ n: 0, bytes: '' });
}));

test('1 · cold open with the network cut: the app opens from the phone, at its own address and at /, and Help is one tap away', async ({ page, context }) => {
  let ok = false;
  try {
    await installApp(page);
    const leaked = watchForLeaks(context);
    await cutNetwork(context, page);
    await openWithNoSignal(page, '/'); // what the home-screen icon opens (manifest start_url)
    await expect(page.locator('.phone [data-screen-label]').first()).toBeVisible(); // the app, not only the card
    await openWithNoSignal(page, '/?screen=home');
    await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
    await expect(page.locator('[data-screen-label="A4 Home feed"]')).toBeVisible();
    await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    expect(leaked, 'nothing came from the network while it was cut').toEqual([]);
    ok = true;
  } finally { record('coldOpen', ok); }
});

test('2 · the help card with the network cut: /help answers from the phone with all seven rows', async ({ page, context }) => {
  let ok = false;
  try {
    await installApp(page);
    const leaked = watchForLeaks(context);
    await cutNetwork(context, page);
    await openWithNoSignal(page, '/help');
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    // the card's seven rows: six phone numbers and the WhatsApp line (claims table: "seven numbers")
    expect(await page.locator('a[href^="tel:"]').count()).toBe(6);
    expect(await page.locator('a[href^="https://wa.me/"]').count()).toBe(1);
    expect(leaked, 'nothing came from the network while it was cut').toEqual([]);
    ok = true;
  } finally { record('helpCard', ok); }
});

test('3 · "I\'m not safe" with the network cut: numbers at once, kept encrypted on the phone, sent when the network returns', async ({ page, context }) => {
  let ok = false;
  try {
    await installApp(page);
    await join(page);
    await openSignedIn(page, '/?screen=crisis');
    await expect(page.locator('[data-action="crisisNotSafe"]')).toBeVisible();
    await cutNetwork(context, page);
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone, not sent yet');
    const q = await queued(page);
    expect(q.n, 'kept on the phone').toBeGreaterThanOrEqual(1);
    expect(q.bytes).not.toMatch(/crisis|not_safe|tickets|help/); // ciphertext only
    const sent: string[] = []; // only requests the server ANSWERED, never attempts aborted while cut
    page.on('response', (r) => { if (r.request().method() === 'POST' && r.ok()) sent.push(new URL(r.url()).pathname); });
    await restoreNetwork(context);
    await expect.poll(() => sent.includes('/api/crisis/tickets'), { timeout: 60000 }).toBe(true);
    await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 60000 });
    ok = true;
  } finally { record('notSafeKeptAndSent', ok); }
});

let checkinHandle = '';
test('4 · a check-in with the network cut: kept encrypted on the phone, not sent while cut, sent when the network returns', async ({ page, context }) => {
  let ok = false;
  try {
    await installApp(page);
    checkinHandle = await join(page); // synthetic; security-proof.mjs (1) shows this man's row
    await openSignedIn(page, '/?screen=home&overlay=checkin');
    await expect(page.locator('[data-screen-label="A9 Daily check-in"]')).toBeVisible();
    await cutNetwork(context, page);
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.locator('[data-action="checkIn"]').click(); // "Okay"
    await expect(page.locator('[data-host-screen="queued"]')).toContainText('not sent yet');
    const q = await queued(page);
    expect(q.n, 'kept on the phone').toBe(1);
    expect(q.bytes).not.toMatch(/okay|moodId|checkin/); // ciphertext only
    // page.request carries his cookie and the gate's password and is not blocked by the page's cut
    expect((await (await page.request.get('/api/me')).json()).checkedInToday, 'not sent while cut').toBe(false);
    await restoreNetwork(context);
    await expect.poll(async () => page.evaluate(async () => (await (await fetch('/api/me')).json()).checkedInToday), { timeout: 60000 }).toBe(true);
    expect((await queued(page)).n).toBe(0);
    ok = true;
  } finally { record('checkinKeptAndSent', ok); if (checkinHandle) results.checkinKeptAndSent.handle = checkinHandle; }
});
