import { test, expect, type Page } from '@playwright/test';

/**
 * crisis-path audit (CLAUDE.md §6). The UI is the converted mock-up, so this walks the
 * design's OWN controls (tagged data-action by tools/convert-mockup.mjs): from every one
 * of the mock-up's screens, the numbers must be on screen within 3 taps. Plus the card
 * guarantees: ≤50 KB, zero <script>, JS-off, offline from the service-worker cache.
 */
const EXPECTED_TELS = ['tel:0800567567', 'tel:0800456789', 'tel:0861322322', 'tel:10111', 'tel:10177'];

const MOCKUP_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'
];
const NATIVE_PAGES = ['/signin', '/expert'];

const numbersVisible = (page: Page) => page.locator('a[href="tel:0800567567"]').first().isVisible();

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
  await expect(page.locator('a[href="https://wa.me/27768822775"]')).toBeVisible();
});

test('crisis card renders with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/help');
  await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  await ctx.close();
});

test('JS disabled: the app itself still offers a working route to the numbers', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  await page.locator('noscript a[href="/help"], a.nojs-help').first().click();
  await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  await ctx.close();
});

for (const screen of MOCKUP_SCREENS) {
  test(`numbers within 3 taps from mock-up screen "${screen}"`, async ({ page }) => {
    await page.goto(`/?screen=${screen}`);
    await expect(page.locator('.phone')).toHaveAttribute('data-screen', screen);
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
    await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  });
}

test('320px: no horizontal overflow on the crisis surfaces', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const s of ['/', '/?screen=crisis', '/?screen=help', '/help']) {
    await page.goto(`http://localhost:4173${s}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${s} overflows at 320px`).toBe(false);
  }
  await ctx.close();
});

test('offline: card served from service-worker cache', async ({ page, context }) => {
  await page.goto('/');
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 5000))]));
    } catch {
      return false;
    }
  });
  test.skip(!swReady, 'NO SERVICE WORKER (dev server?) — the offline leg DID NOT RUN; run against npm run preview');
  await page.goto('/help');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  await context.setOffline(false);
});
