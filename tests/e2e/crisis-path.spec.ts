import { test, expect, type Page } from '@playwright/test';
import { BASE } from './base';
import { TELS, TEXT_LINE, NUMBERS } from './lines';
import { test as signalTest, openFresh } from './signal';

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
      const screen = () => page.locator('.phone').getAttribute('data-screen', { timeout: 100 }).catch(() => null);
      // F322: read in full, not in 0.1 s: empty, on a busy machine, made any screen count as "the next one"
      const before = await page.locator('.phone').getAttribute('data-screen', { timeout: 10_000 });
      await el.click();
      // L813: wait for what the tap leads to (the numbers, or the app's next screen), never a fixed pause; a tap that leads nowhere fails
      await expect.poll(async () => {
        if (await numbersVisible(page)) return true;
        const now = await screen();
        return now !== null && now !== before;
      }, { message: `tapping ${name} on "${before}" led nowhere`, timeout: 5_000, intervals: [50] }).toBe(true);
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
    const seen = await numbersVisible(page);
    const there = seen ? '' : await page.evaluate((sel) => { // F322: a failure says what was there, read from the page itself: isVisible() also answers false when its own read fails
      const how = (e: Element | null) => { const r = e?.getBoundingClientRect(); return e && r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(e).visibility}` : 'none'; };
      return `${location.pathname} ${document.readyState} ${document.querySelector('.phone')?.getAttribute('data-screen')}; first number ${how(document.querySelector(sel))}; Back ${how(document.querySelector('[data-action="back"]'))}; "${(document.body?.innerText ?? '').slice(0, 80)}"`;
    }, NUMBERS).catch((e) => String(e));
    expect(seen, `no route to the numbers within 3 taps from "${screen}" (tried: ${path.join(' → ') || 'nothing tappable'}; on screen: ${there})`).toBe(true);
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
signalTest.use({ serviceWorkers: 'allow' }); // L77: on in every engine for this test (WebKit projects default to off)
signalTest('offline: card served from service-worker cache', async ({ page, signal }) => {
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
  // GC17: the connection itself is cut, so this is one proof in every engine (WebKit used to step down to reading the cache)
  await signal.cut(page);
  await openFresh(page, '/help?offline=1');
  expect(new URL(page.url()).search).toBe('?offline=1');
  await expect(page.locator(NUMBERS)).toBeVisible();
});
});
