import { test, expect } from '@playwright/test';
import { BASE } from './base';
import { TELS, NUMBERS } from './lines';

/**
 * L90 — guard tests before any v2 restyle (START 2b; Amendment 02 Phase 1 item 1; pre-mortem A1/A2/C10; Trust S-151).
 * The existing specs already hold the card to ≤50 KB, zero scripts, JS off and offline (crisis-path, offline-cold-open).
 * This spec adds what they did not prove:
 *   1. a stale crisis card in the WORKER's cache is replaced by the current card on the next visit with signal (pre-mortem
 *      C10). L326: this plants the stale copy only where the worker keeps it; the case of a stale copy in the BROWSER's own
 *      cache (/help is max-age=86400, which this test cannot see) is proven in tests/e2e/sw-help-card.spec.ts;
 *   2. the card is plain: no web font, no stylesheet or image from anywhere, no script — the restyle must never reach it;
 *   3. JS off: every tel: line on the card is a real link.
 * The "checked on" wording is NOT tested here: every proposed wording was refuted (Master Plan #13); it is its own unit.
 */
test.describe('stale card replacement (service worker)', () => {
  test.use({ serviceWorkers: 'allow' });
  test('a stale card in the cache is replaced by the current card on the next visit with signal', async ({ page }) => {
    await page.goto('/');
    const ready = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))])); } catch { return false; }
    });
    expect(ready, 'the service worker must install (run against the production build: npm run build + preview)').toBe(true);
    await page.goto('/help');
    // plant a stale card where the worker keeps the real one (the cache name is the worker's stable help cache)
    const planted = await page.evaluate(async () => {
      const names = await caches.keys();
      const help = names.find((n) => n.startsWith('mcsa-help-'));
      if (!help) return null;
      const stale = '<!doctype html><title>stale</title><p id="stale-card">STALE CARD (test fixture, no numbers)</p>';
      await (await caches.open(help)).put('/help', new Response(stale, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
      return help;
    });
    expect(planted, 'the worker keeps a help cache').not.toBeNull();
    // visit 1 with signal: cache-first answers at once (the stale copy) and refreshes in the background
    await page.goto('/help');
    // visit 2: the refreshed card must be the one served — poll, the background refresh is not awaited by the page
    let replaced = false;
    for (let i = 0; i < 20 && !replaced; i++) {
      replaced = await page.evaluate(async () => {
        const r = await caches.match('/help');
        const t = r ? await r.text() : '';
        return !t.includes('stale-card') && t.includes('href="tel:');
      });
      if (!replaced) await page.waitForTimeout(250);
    }
    expect(replaced, 'the stale card was replaced in the cache').toBe(true);
    await page.goto('/help');
    await expect(page.locator('#stale-card')).toHaveCount(0);
    await expect(page.locator(NUMBERS)).toBeVisible();
  });
});

test('the card stays plain: no external or web-font resource, no script, no image', async ({ page }) => {
  const res = await page.goto('/help');
  const html = await res!.text();
  expect(html).not.toMatch(/<script\b/i);
  expect(html).not.toMatch(/<link\b[^>]*rel=["']?stylesheet/i);
  expect(html).not.toMatch(/@font-face|font-family:\s*["']?(Cormorant|DM Sans|Montserrat)/i);
  expect(html).not.toMatch(/<img\b|url\(/i);
  expect(html).not.toMatch(/https?:\/\/(?!wa\.me\/)/i); // the only outside address is the text line
});

test('JS off: every tel: line on the card is a working link', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + '/help');
  for (const tel of TELS) await expect(page.locator(`a[href="${tel}"]`)).toBeVisible();
  await ctx.close();
});
