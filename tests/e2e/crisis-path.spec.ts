import { test, expect } from '@playwright/test';

/**
 * crisis-path audit (CLAUDE.md §6): from every screen ≤3 taps to the numbers;
 * the card is ≤50 KB, zero <script>, has tel: links; renders with JS disabled.
 * The offline/service-worker leg runs only against a production build (dev
 * serves no SW) and says so loudly instead of passing vacuously.
 */
const EXPECTED_TELS = ['tel:0800567567', 'tel:0800456789', 'tel:0861322322', 'tel:10111', 'tel:10177'];

// every routable screen that exists in this build — grows as milestones land
const SCREENS = ['/', '/home', '/crisis', '/signin', '/expert'];

test('the crisis card: ≤50 KB, zero scripts, all six links present', async ({ page }) => {
  const res = await page.goto('/help');
  expect(res?.ok()).toBeTruthy();
  const body = await res!.body();
  expect(body.byteLength).toBeLessThanOrEqual(50 * 1024);
  expect((await page.locator('script').count())).toBe(0);
  for (const tel of EXPECTED_TELS) {
    await expect(page.locator(`a[href="${tel}"]`)).toBeVisible();
  }
  await expect(page.locator('a[href="https://wa.me/27768822775"]')).toBeVisible();
});

test('crisis card renders with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/help');
  await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  await ctx.close();
});

for (const screen of SCREENS) {
  test(`≤3 taps to the numbers from ${screen}`, async ({ page }) => {
    await page.goto(screen);
    // tap 1: the always-on help control (rendered by the layout on every screen,
    // including error pages like an unauthenticated /expert)
    const help = page.locator('a.help-now');
    await expect(help).toBeVisible();
    const box = await help.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44); // ≥48dp target (44 css px floor)
    await help.click();
    await expect(page).toHaveURL(/\/crisis$/);
    // tap 2: any intent
    await page.locator('a.intent').first().click();
    await expect(page).toHaveURL(/\/help\/?$/);
    // tap 3 would be the tel: link itself
    await expect(page.locator('a[href="tel:0800567567"]')).toBeVisible();
  });
}

test('320px: no horizontal overflow on the crisis surfaces', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const s of ['/', '/crisis', '/help']) {
    await page.goto(`http://localhost:4173${s}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${s} overflows at 320px`).toBe(false);
  }
  await ctx.close();
});

test('offline: card served from service-worker cache', async ({ page, context }) => {
  const res = await page.goto('/');
  const isDev = (await res!.text()).includes('vite');
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, rej) => setTimeout(rej, 5000))
      ]);
      return Boolean(reg);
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
