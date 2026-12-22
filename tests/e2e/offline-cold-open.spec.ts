import { expect, type Page, type BrowserContext } from '@playwright/test';
import { test } from './gate';
import { NUMBERS } from './lines';
import { goTrulyOffline } from './offline';
import { INDEX } from '../../src/lib/mockup/logic.js';

/** L131 (N3): the design's own code for each screen id (A4 for home …); the screen's label starts with it. */
const CODE = new Map((INDEX as [string, string, string][]).map(([code, id]) => [id, code]));

/**
 * Offline cold open (operator, 17 Oct 2026: "the app should be fully operational offline").
 * He opened MCSA once with signal; later, with NO signal, he opens it again from scratch.
 * Every member screen must open as the APP (not only the crisis card), from the service worker's
 * cache — and /help must still answer first, unchanged (CLAUDE.md §2: the help path needs no data).
 *
 * "From scratch" = every earlier page closed, a NEW document loaded while the network is off.
 * The old page is marked so an unchanged screen can never pass for a load (same proof as crisis-path).
 */
const MEMBER_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy'
];

test.use({ serviceWorkers: 'allow' });

async function installWorker(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto('/');
  const ready = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))]);
      return true;
    } catch {
      return false;
    }
  });
  test.skip(!ready, 'NO SERVICE WORKER (dev server?) — the offline leg DID NOT RUN; run against npm run preview');
  // the first visit is not yet controlled; a second load is, exactly as on his phone
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}

/**
 * Really offline. Measured 17 Oct: in Chromium, context.setOffline() alone did NOT stop the service
 * worker's own fetches — a cold open "passed" for 28 of 29 screens because the worker still reached the
 * server. Aborting every request at the context (which in Chromium includes the worker's) closes that gap.
 */
async function goOffline(context: BrowserContext, page: Page, browserName: string) {
  await goTrulyOffline(context, page, browserName); // L130: one way for every engine, and proven offline
}

/**
 * G32: the cached document always starts on Landing and the app then switches to the screen he asked for (seen: Landing
 * until readyState 'complete'). So wait for that switch; a screen that never comes still fails, with the label that stayed.
 */
async function settledLabel(page: Page, right: (label: string) => boolean): Promise<string | null> {
  let label: string | null = null;
  for (let i = 0; i < 50; i++) {
    label = await page.evaluate(() => document.querySelector('[data-screen-label]')?.getAttribute('data-screen-label') ?? null).catch(() => null);
    if (label && right(label)) break;
    await page.waitForTimeout(100);
  }
  return label;
}

/** Navigate as his browser does (from the page), then wait for a NEW document. */
async function offlineOpen(page: Page, url: string): Promise<boolean> {
  await page.evaluate((u) => {
    (window as unknown as { __old: boolean }).__old = true;
    setTimeout(() => { location.href = u; }, 0);
  }, url);
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(300);
    const fresh = await page
      .evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading')
      .catch(() => false);
    if (fresh) return true;
  }
  return false;
}

test('cold open with no signal: every member screen opens as the app, from the cache', async ({ context, browserName }) => {
  const page = await installWorker(context);
  await goOffline(context, page, browserName);
  const failures: string[] = [];
  for (const screen of MEMBER_SCREENS) {
    const loaded = await offlineOpen(page, `/?screen=${screen}`);
    if (!loaded) {
      // WebKit under Playwright completes no navigation while the network is blocked (probed 1 Oct, crisis-path)
      expect(browserName, 'only WebKit may fail to complete an offline navigation in the test tool').toBe('webkit');
      test.info().annotations.push({ type: 'not proven on WebKit', description: 'offline navigation not completed by the test tool' });
      return;
    }
    const label = await settledLabel(page, (l) => l.startsWith(CODE.get(screen) + ' '));
    // L131 (N3): the screen he asked for, not just any screen (before, an address not opened with signal started on Landing)
    if (!label?.startsWith(CODE.get(screen) + ' ')) failures.push(`${screen} (opened: ${label ?? 'not the app'})`);
  }
  expect(failures, `addresses that did NOT open on their own screen offline`).toEqual([]);
});

test('cold open with no signal: /help still answers first, with the numbers', async ({ context, browserName }) => {
  const page = await installWorker(context);
  await goOffline(context, page, browserName);
  const loaded = await offlineOpen(page, '/help?cold=1');
  if (!loaded) {
    expect(browserName).toBe('webkit');
    return;
  }
  await expect(page.locator(NUMBERS)).toBeVisible();
});

test('cold open with no signal: a page he opened with signal reopens on the SAME screen', async ({ context, browserName }) => {
  const page = await installWorker(context);
  const VISITED = ['home', 'privacy', 'rooms'];
  const online: Record<string, string | null> = {};
  for (const s of VISITED) {
    await page.goto(`/?screen=${s}`);
    online[s] = await page.locator('[data-screen-label]').first().getAttribute('data-screen-label');
  }
  await goOffline(context, page, browserName);
  for (const s of VISITED) {
    const loaded = await offlineOpen(page, `/?screen=${s}`);
    if (!loaded) { expect(browserName).toBe('webkit'); return; }
    const offline = await settledLabel(page, (l) => l === online[s]);
    expect(offline, `screen "${s}" reopened offline`).toBe(online[s]);
  }
});

test('cold open with no signal: from the app, the numbers are still one tap away', async ({ context, browserName }) => {
  const page = await installWorker(context);
  await goOffline(context, page, browserName);
  const loaded = await offlineOpen(page, '/?screen=home');
  if (!loaded) { expect(browserName).toBe('webkit'); return; }
  await expect(page.locator('[data-screen-label]').first()).toBeVisible();
  // L130: the help route on Home is the tab bar's Help tab; before, only Landing's controls matched, so in Chromium
  // (which opens an unvisited address on Landing) this never ran on Home, and in Firefox (which opens Home) it hung
  const help = page.locator('[data-action="goHelp"], [data-action="goCrisis"]').or(page.locator('[data-action="tb.go"]', { hasText: /help/i })).first();
  await help.click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

// L126 (worklist #6, P4-X4; Q11 answer: "simple placeholder art … when a picture isn't saved. No extra data"). First
// visit, then no signal: a face that was never saved showed as a broken image (24 of them on Landing, Showcase V5).
test('cold open with no signal: a face that was never saved shows plain placeholder art, never a broken image', async ({ context, browserName }) => {
  const page = await installWorker(context);
  // forget every saved face, as on a phone whose first visit never fetched them
  await page.evaluate(async () => { await caches.delete('mcsa-art-v1'); });
  await goOffline(context, page, browserName);
  const loaded = await offlineOpen(page, '/');
  if (!loaded) { expect(browserName).toBe('webkit'); return; }
  await expect(page.locator('[data-screen-label]').first()).toBeVisible();
  const imgs = page.locator('img[src^="/avatars/"]');
  expect(await imgs.count(), 'Landing shows faces').toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => [...document.images].filter((i) => i.getAttribute('src')?.startsWith('/avatars/') && !(i.complete && i.naturalWidth > 0)).length),
    { message: 'avatar images that did not decode (broken)' }).toBe(0);
  // the placeholder is never saved in place of a face, so the real one still arrives once there is signal. (Firefox's own
  // HTTP cache can answer the worker with a real face while offline, and a real face may be saved: that is correct.)
  const placeholders = await page.evaluate(async () => { const c = await caches.open('mcsa-art-v1'); let n = 0; for (const r of await c.keys()) { const res = await c.match(r); if (res?.headers.get('content-type')?.includes('svg')) n++; } return n; });
  expect(placeholders, 'placeholders saved in place of faces').toBe(0);
});
