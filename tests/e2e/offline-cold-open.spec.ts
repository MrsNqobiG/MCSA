import { appSaved } from './offline';
import type { Page, BrowserContext } from '@playwright/test';
import { NUMBERS } from './lines';
import { test, expect, openFresh } from './signal';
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
  await appSaved(page); // G63
  return page;
}

/**
 * GC20: the screen he is left on. The worker answers every address with the one kept page (Landing), which moves to his
 * screen as the app starts (L131), 30 to 110 ms later here and longer on a busy machine. Waits up to 10 s for the screen
 * he asked for, and returns it as read: a second read could be cut off by a busy browser and report nothing (GC21).
 * If it never comes, returns the last screen seen, so a wrong one is still named and still fails.
 */
async function shownScreen(page: Page, wanted: string, waitMs = 10_000): Promise<string | null> {
  let seen: string | null = null;
  for (const end = Date.now() + waitMs; Date.now() < end; await page.waitForTimeout(100)) {
    seen = (await page.locator('[data-screen-label]').first().getAttribute('data-screen-label', { timeout: 1000 }).catch(() => null)) ?? seen;
    if (seen?.startsWith(wanted)) break;
  }
  return seen;
}

/** GC21: and it stays there once the app has started. Waits for a busy browser; a screen that went away fails. */
async function stays(page: Page, label: string | null): Promise<void> {
  await page.waitForTimeout(500);
  await expect(page.locator('[data-screen-label]').first(), 'the screen stays').toHaveAttribute('data-screen-label', label ?? '?');
}

test('GC21: a screen that was read is reported even if the browser is then too busy to answer; a wrong one is named', async () => {
  const phone = (reads: (string | null)[]) => ({
    waitForTimeout: () => new Promise((r) => setTimeout(r, 5)),
    locator: () => ({ first: () => ({ getAttribute: async () => { const r = reads.length ? reads.shift() : null; if (!r) throw new Error('timed out'); return r; } }) })
  }) as unknown as Page;
  expect(await shownScreen(phone(['A0 Landing', 'S2 Privacy centre']), 'S2 ', 200)).toBe('S2 Privacy centre');
  expect(await shownScreen(phone(['A0 Landing']), 'S2 ', 200)).toBe('A0 Landing');
  expect(await shownScreen(phone([]), 'S2 ', 200)).toBeNull();
});

test('cold open with no signal: every member screen opens as the app, from the cache', async ({ context, signal }) => {
  const page = await installWorker(context);
  await signal.cut(page);
  const failures: string[] = [];
  for (const screen of MEMBER_SCREENS) {
    await openFresh(page, `/?screen=${screen}`);
    const label = await shownScreen(page, CODE.get(screen) + ' ');
    // L131 (N3): the screen he asked for, not just any screen (before, an address not opened with signal started on Landing)
    if (!label?.startsWith(CODE.get(screen) + ' ')) failures.push(`${screen} (opened: ${label ?? 'not the app'})`);
    if (failures.length === 3) break; // enough to name the fault before the test's own time limit
  }
  expect(failures, `addresses that did NOT open on their own screen offline`).toEqual([]);
});

test('cold open with no signal: /help still answers first, with the numbers', async ({ context, signal }) => {
  const page = await installWorker(context);
  await signal.cut(page);
  await openFresh(page, '/help?cold=1');
  await expect(page.locator(NUMBERS)).toBeVisible();
});

test('cold open with no signal: a page he opened with signal reopens on the SAME screen', async ({ context, signal }) => {
  const page = await installWorker(context);
  const VISITED = ['home', 'privacy', 'rooms'];
  const online: Record<string, string | null> = {};
  for (const s of VISITED) {
    await page.goto(`/?screen=${s}`);
    online[s] = await page.locator('[data-screen-label]').first().getAttribute('data-screen-label');
  }
  await signal.cut(page);
  for (const s of VISITED) {
    await openFresh(page, `/?screen=${s}`);
    const offline = await shownScreen(page, online[s] ?? '?');
    expect(offline, `screen "${s}" reopened offline`).toBe(online[s]);
    await stays(page, online[s]);
  }
});

test('cold open with no signal: from the app, the numbers are still one tap away', async ({ context, signal }) => {
  const page = await installWorker(context);
  await signal.cut(page);
  await openFresh(page, '/?screen=home');
  await expect(page.locator('[data-screen-label]').first()).toBeVisible();
  // L130: the help route on Home is the tab bar's Help tab; before, only Landing's controls matched, so in Chromium
  // (which opens an unvisited address on Landing) this never ran on Home, and in Firefox (which opens Home) it hung
  const help = page.locator('[data-action="goHelp"], [data-action="goCrisis"]').or(page.locator('[data-action="tb.go"]', { hasText: /help/i })).first();
  await help.click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

// L126 (worklist #6, P4-X4; Q11 answer: "simple placeholder art … when a picture isn't saved. No extra data"). First
// visit, then no signal: a face that was never saved showed as a broken image (24 of them on Landing, Showcase V5).
// G97: the first page draws no faces now, so this opens Home, which does; he has been there with signal.
test('cold open with no signal: a face that was never saved shows plain placeholder art, never a broken image', async ({ context, signal }) => {
  const page = await installWorker(context);
  await page.goto('/?screen=home'); await expect(page.locator('img[src^="/avatars/"]').first()).toBeAttached();
  // forget every saved face, as on a phone whose first visit never fetched them
  await page.evaluate(async () => { await caches.delete('mcsa-art-v1'); });
  await signal.cut(page);
  await openFresh(page, '/?screen=home');
  await expect(page.locator('[data-screen-label]').first()).toBeVisible();
  const imgs = page.locator('img[src^="/avatars/"]');
  expect(await imgs.count(), 'Home shows faces').toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => [...document.images].filter((i) => i.getAttribute('src')?.startsWith('/avatars/') && !(i.complete && i.naturalWidth > 0)).length),
    { message: 'avatar images that did not decode (broken)' }).toBe(0);
  // the placeholder is never saved in place of a face, so the real one still arrives once there is signal. (Firefox's own
  // HTTP cache can answer the worker with a real face while offline, and a real face may be saved: that is correct.)
  const placeholders = await page.evaluate(async () => { const c = await caches.open('mcsa-art-v1'); let n = 0; for (const r of await c.keys()) { const res = await c.match(r); if (res?.headers.get('content-type')?.includes('svg')) n++; } return n; });
  expect(placeholders, 'placeholders saved in place of faces').toBe(0);
});
