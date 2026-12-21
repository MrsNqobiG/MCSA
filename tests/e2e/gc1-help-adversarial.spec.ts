import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { goTrulyOffline } from './offline';

/**
 * Tester (gemini/crisis-tests, 19 Dec 2026): adversarial e2e for GC1 (Gemini batch 01/22, rewritten by the builder):
 * /help/numbers (HP-01), /help/someone-else (N22) and the numbers on the error page. The builder's
 * tests/e2e/help-numbers.spec.ts covers the happy path (HP-01 JS on/off, N22 first link, a 404 with JS on); these cases
 * try the ways a man could still end up without a number. Numbers are read from docs/extracted/crisis-lines.json via the
 * generated module, never typed.
 */
const LINES = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { name: string; href: string }[];
import { crisisLines } from '../../src/lib/generated/crisis-lines';
const CARD = crisisLines as readonly { name: string; href: string }[];
const EMERGENCY = CARD.filter((l) => /\b(police|ambulance)\b/i.test(l.name));

async function expectEveryNumber(scope: import('@playwright/test').Locator) {
  for (const l of CARD) await expect(scope.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible();
}

test('error page with JavaScript OFF: a 404 still shows every number as a link', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  const res = await p.goto('/no-such-page-gc1-js-off');
  expect(res?.status()).toBe(404);
  await expectEveryNumber(p.locator('main'));
  await ctx.close();
});

test('error page reached by an in-app (client-side) navigation still shows every number', async ({ page }) => {
  await page.goto('/help/numbers');
  await page.waitForLoadState('networkidle');
  // a link inside the app to an address that does not exist: SvelteKit renders +error.svelte in the browser
  await page.evaluate(() => {
    const a = document.createElement('a');
    a.href = '/no-such-page-gc1-client';
    a.textContent = 'x';
    document.querySelector('main')!.appendChild(a);
    a.click();
  });
  await expect(page).toHaveURL(/no-such-page-gc1-client/);
  await expectEveryNumber(page.locator('main'));
});

test('a missing page UNDER /help (e.g. a rejected Gemini page) is a 404 with the numbers — never a stub that claims to send', async ({ page }) => {
  for (const path of ['/help/request', '/help/status?state=claimed', '/help/saved-offline', '/help/callback', '/help/location', '/help/care', '/help/text', '/help/home-safety']) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    await expectEveryNumber(page.locator('main'));
    await expect(page.locator('main'), path).not.toContainText(/saved on this phone|counsellor is here|attached|shared/i);
  }
});

test('a malformed address (bad percent-encoding) still leads to the numbers', async ({ page }) => {
  const res = await page.goto('/help/%E0%A4%A');
  const status = res?.status() ?? 0;
  expect(status, 'a client error, never a crash').toBeGreaterThanOrEqual(400);
  expect(status).toBeLessThan(500);
  // whatever SvelteKit answers, a man on it must be one tap from the numbers
  const tel = await page.locator('a[href^="tel:"]').count();
  const helpLink = await page.locator('a[href="/help"]').count();
  expect(tel + helpLink, 'numbers or the help link on a malformed-address page').toBeGreaterThan(0);
});

test('N22: police and ambulance BOTH come before any other number and before the guidance', async ({ page }) => {
  await page.goto('/help/someone-else');
  expect(EMERGENCY.length).toBeGreaterThanOrEqual(2);
  const hrefs = await page.locator('main a[href^="tel:"], main a[href^="https://wa.me/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  const firstN = hrefs.slice(0, EMERGENCY.length);
  expect(new Set(firstN)).toEqual(new Set(EMERGENCY.map((l) => l.href)));
  const guidanceTop = await page.locator('#n22-say-h').boundingBox();
  for (const l of EMERGENCY) {
    const b = await page.locator(`main a[href="${l.href}"]`).boundingBox();
    expect(b!.y, `${l.name} above the guidance`).toBeLessThan(guidanceTop!.y);
  }
});

test('HP-01: every source line is shown exactly once, under its group heading, in the card order', async ({ page }) => {
  await page.goto('/help/numbers');
  for (const s of LINES) await expect(page.locator(`main a[href="${s.href}"]`), s.href).toHaveCount(1);
  // the GBV row is on HP-01 too (in Talk); every card href is there exactly once
  for (const l of CARD) await expect(page.locator(`main a[href="${l.href}"]`), l.name).toHaveCount(1);
  const shown = await page.locator('main section.plain-numbers a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(shown.length).toBe(CARD.length);
});

test('HP-01: Copy and Read aloud send nothing anywhere (no request leaves the phone)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('/help/numbers');
  await page.waitForLoadState('networkidle');
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.method()} ${r.url()}`));
  const copies = page.locator('main button.pn-copy');
  const n = await copies.count();
  expect(n).toBe(CARD.length);
  for (let i = 0; i < n; i++) await copies.nth(i).click();
  await page.getByRole('button', { name: /read the numbers aloud/i }).click();
  await page.waitForTimeout(500);
  expect(sent, 'no request after load').toEqual([]);
  // whatever the clipboard did, a status line is shown — never a silent failure (each numbers block has its own)
  await expect(page.locator('main .pn-status').first()).toBeVisible();
});

test('the new help pages and the error page fit 320 px and every number link is a 48 px target', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const p = await ctx.newPage();
  for (const path of ['/help/numbers', '/help/someone-else', '/no-such-page-gc1-320']) {
    await p.goto(path);
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${path} overflows at 320px`).toBe(false);
    for (const a of await p.locator('main a[href^="tel:"], main a[href^="https://wa.me/"]').all()) {
      const b = await a.boundingBox();
      expect(b!.height, `${path} ${await a.getAttribute('href')}`).toBeGreaterThanOrEqual(48);
    }
  }
  await ctx.close();
});

test('the new help pages are never rate limited: 40 quick loads all answer 200 with the numbers', async ({ request }) => {
  for (let i = 0; i < 40; i++) {
    const path = i % 2 ? '/help/numbers' : '/help/someone-else';
    const r = await request.get(path);
    expect(r.status(), `${path} #${i}`).toBe(200);
    if (i % 10 === 0) for (const l of (path === '/help/numbers' ? CARD : EMERGENCY)) expect(await r.text()).toContain(`href="${l.href}"`);
  }
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('with no signal, opening /help/numbers or /help/someone-else gives the offline card (every number)', async ({ page, context, browserName }) => {
    test.skip(browserName === 'firefox', "Firefox: in this Firefox/Playwright pairing neither setOffline nor route-abort takes the service worker's own fetches offline (GC12), so this offline leg cannot run there — listed for operator review"); // GC13, user 21 Dec: "Skip and list them"
    await page.goto('/');
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 5000))])); } catch { return false; }
    });
    expect(swReady, 'the service worker must be running (production build) — this leg may not silently skip').toBe(true);
    await page.goto('/help/numbers');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 10_000 });
    await goTrulyOffline(context, page, browserName);
    try {
      for (const target of ['/help/someone-else?offline=1', '/help/numbers?offline=2']) {
        await page.evaluate((t) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = t; }, 0); }, target);
        let loaded = false;
        for (let i = 0; i < 20 && !loaded; i++) {
          await page.waitForTimeout(500);
          loaded = await page.evaluate(() => !(window as unknown as { __old?: boolean }).__old).catch(() => false);
        }
        if (!loaded) {
          // WebKit only (see crisis-path.spec.ts): the tool cannot complete an offline navigation there
          expect(browserName, 'only WebKit may fall back to the cache-level proof').toBe('webkit');
          const cached = await page.evaluate(async () => (await (await caches.match('/help'))?.text()) ?? '');
          for (const { href } of LINES) expect(cached, href).toContain(`href="${href}"`);
          return;
        }
        for (const { href } of LINES) await expect(page.locator(`a[href="${href}"]`).first(), `${target} offline: ${href}`).toBeVisible();
      }
    } finally {
      await context.setOffline(false);
    }
  });
});
