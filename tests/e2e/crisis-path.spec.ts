import { expect, type Page } from '@playwright/test';
import { test } from './gate';
import fs from 'node:fs';
import { BASE } from './base';
import { TELS, TEXT_LINE, NUMBERS } from './lines';
import { goTrulyOffline } from './offline';

/**
 * crisis-path audit (CLAUDE.md §6). The UI is the converted mock-up, so this walks the
 * design's OWN controls (tagged data-action by tools/convert-mockup.mjs): from every one
 * of the mock-up's screens, the numbers must be on screen within 3 taps. Plus the card
 * guarantees: ≤50 KB, zero <script>, JS-off, offline from the service-worker cache.
 */
const EXPECTED_TELS = TELS; // read from docs/extracted/crisis-lines.json, never typed (L90)

const MOCKUP_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'
];
// L135 (N4): every native page, signed out (a staff page then shows its refusal or redirects — that page must carry help
// too). Signed-in staff pages are covered for keyboard reachability by scan-steps.spec.ts.
const NATIVE_PAGES = ['/signin', '/expert', '/directory', '/recover', '/review', '/moderate', '/verify', '/mfa', '/mfa/enrol'];

const numbersVisible = (page: Page) => page.locator(NUMBERS).first().isVisible();

/** One tap toward help using only controls the design provides. Returns what was tapped. */
async function tapTowardHelp(page: Page): Promise<string | null> {
  const candidates: [string, ReturnType<Page['locator']>][] = [
    ['goHelp', page.locator('[data-action="goHelp"]')],
    ['Help tab', page.locator('[data-action="tb.go"]', { hasText: /help/i })],
    ['goCrisis', page.locator('[data-action="goCrisis"]')],
    // E1's hidden-until-focused link is not a thumb control: the locked tap measure ignores it
    ['help link', page.locator('a[href="/help"]:not(.help-first)')],
    ['back', page.locator('[data-action="back"]')]
  ];
  for (const [name, loc] of candidates) {
    const el = loc.first();
    if ((await el.count()) && (await el.isVisible())) {
      await el.click();
      await page.waitForTimeout(120);
      return name;
    }
  }
  return null;
}

test('the crisis card: ≤50 KB, zero scripts, all six links present', async ({ page }) => {
  const res = await page.goto('/help');
  expect(res?.ok()).toBeTruthy();
  expect((await res!.body()).byteLength).toBeLessThanOrEqual(50 * 1024);
  expect(await page.locator('script').count()).toBe(0);
  for (const tel of EXPECTED_TELS) await expect(page.locator(`a[href="${tel}"]`)).toBeVisible();
  await expect(page.locator(`a[href="${TEXT_LINE}"]`)).toBeVisible();
});

test('crisis card renders with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + '/help');
  await expect(page.locator(NUMBERS)).toBeVisible();
  await ctx.close();
});

test('JS disabled: the app itself still offers a working route to the numbers', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + '/');
  await page.locator('noscript a[href="/help"], a.nojs-help').first().click();
  await expect(page.locator(NUMBERS)).toBeVisible();
  await ctx.close();
});

for (const screen of MOCKUP_SCREENS) {
  test(`numbers within 3 taps from mock-up screen "${screen}"`, async ({ page }) => {
    await page.goto(`/?screen=${screen}`);
    await expect(page.locator('.phone')).toHaveAttribute('data-screen', screen);
    await expect(page.getByText('Getting this page…')).toHaveCount(0); // F29: count from the screen itself, never from the waiting page's own Help
    const path: string[] = [];
    for (let taps = 0; taps < 3 && !(await numbersVisible(page)); taps++) {
      const tapped = await tapTowardHelp(page);
      if (!tapped) break;
      path.push(tapped);
    }
    expect(await numbersVisible(page), `no route to the numbers within 3 taps from "${screen}" (tried: ${path.join(' → ') || 'nothing tappable'})`).toBe(true);
  });
}

for (const url of NATIVE_PAGES) {
  test(`numbers within 3 taps from native page ${url}`, async ({ page }) => {
    await page.goto(url);
    await page.locator('a[href="/help"]').first().click();
    await expect(page.locator(NUMBERS)).toBeVisible();
  });
}

test('320px: no horizontal overflow on the crisis surfaces', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const s of ['/', '/?screen=crisis', '/?screen=help', '/help']) {
    await page.goto(`${BASE}${s}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${s} overflows at 320px`).toBe(false);
  }
  await ctx.close();
});

test.describe('the service worker itself', () => {
test.use({ serviceWorkers: 'allow' }); // L77: on in every engine for this test (WebKit projects default to off)
test('offline: card served from service-worker cache', async ({ page, context, browserName }) => {
  await page.goto('/');
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 20_000))]));
    } catch {
      return false;
    }
  });
  test.skip(!swReady, 'NO SERVICE WORKER (dev server?) — the offline leg DID NOT RUN; run against npm run preview');
  await page.goto('/help');
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)), 'the worker controls the help page').toBe(true);
  await goTrulyOffline(context, page, browserName); // L130 (E-164): abort every request too, and prove it is offline
  try {
    // L77: a NEW document must load — the old page is marked, so an unchanged screen cannot pass for a load.
    // Navigated from the page, as his browser does (Playwright's own reload/goto fail on WebKit while offline).
    await page.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/help?offline=1'; }, 0); });
    let loaded = false;
    for (let i = 0; i < 20 && !loaded; i++) {
      await page.waitForTimeout(500);
      loaded = await page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && location.search === '?offline=1').catch(() => false);
    }
    if (loaded) {
      await expect(page.locator(NUMBERS)).toBeVisible();
      return;
    }
    // Probed 1 Oct: in Playwright's WebKit NO navigation completes while the tool blocks the network (offline
    // emulation or routed aborts; page- or tool-initiated), even one a service worker would answer — the old
    // page simply stays. Chromium and Firefox load the card from the worker's cache here. On WebKit only, the
    // proof steps down one level, and the report says so: the worker controls /help, and its cache holds the
    // complete card — every line from crisis-lines.json — which is exactly what its fetch handler returns on
    // any network failure (tests/unit/sw-fallback.test.ts).
    expect(browserName, 'only WebKit may fall back to the cache-level proof').toBe('webkit');
    test.info().annotations.push({ type: 'cache-level proof', description: 'WebKit: offline navigation not completed by the test tool; the worker controls /help and its cache holds the full card' });
    const cached = await page.evaluate(async () => (await (await caches.match('/help'))?.text()) ?? '');
    const lines = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { href: string }[];
    for (const { href } of lines) expect(cached, href).toContain(`href="${href}"`); // the numbers are never typed here
  } finally {
    await context.setOffline(false);
  }
});
});
