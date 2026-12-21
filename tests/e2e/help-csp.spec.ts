import { test, expect, type Page } from '@playwright/test';

/**
 * L359 (workstream 6 item 5): /help sends a Content-Security-Policy, and the browser applying it changes nothing a man
 * sees. The card's own style block runs in full (every rule in it applied, its hash allowed), no CSP violation is
 * raised, the numbers stay real links; with JavaScript off and from the service worker's kept copy offline it is the
 * same card under the same policy. The hook's early answers and the worker's own answers carry their headers too.
 * The header's exact contents are in tests/unit/help-csp.test.ts. Review fixes (10 Nov): the browser's own
 * securitypolicyviolation event, not console text; the worker must CONTROL the page and its Cache Storage copy must hold
 * the policy, so the offline leg cannot pass on the HTTP cache.
 */
async function watchViolations(page: Page) {
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => { ((window as any).__v ??= []).push(e.violatedDirective); }));
}
const violations = (page: Page) => page.evaluate(() => (window as any).__v ?? []);
const rulesApplied = (page: Page) => page.evaluate(() => {
  const sheet = document.styleSheets[0];
  const text = document.querySelector('style')?.textContent ?? '';
  return { applied: sheet ? sheet.cssRules.length : 0, written: (text.match(/\{/g) ?? []).length };
});

test('online: the policy is sent, every rule of the card\'s style applies, no violation', async ({ page }) => {
  await watchViolations(page);
  const res = await page.goto('/help');
  const csp = res?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("script-src 'none'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(res?.headers()['x-content-type-options']).toBe('nosniff');
  const r = await rulesApplied(page);
  expect(r.applied, 'the style block was allowed and parsed').toBeGreaterThan(0);
  expect(r.applied, 'every rule written in the card applied').toBe(r.written);
  expect(await page.locator('a.line').first().evaluate((a) => getComputedStyle(a).display)).toBe('flex');
  expect(await page.locator('a[href^="tel:"]').count()).toBeGreaterThan(0);
  expect(await violations(page)).toEqual([]);
});

test('JavaScript off: the same card, the same policy, still styled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await ctx.newPage();
    const res = await page.goto('/help');
    expect(res?.headers()['content-security-policy']).toContain("default-src 'none'");
    expect(await page.locator('a[href^="tel:"]').count()).toBeGreaterThan(0);
    expect(await page.locator('a.line').first().evaluate((a) => getComputedStyle(a).display)).toBe('flex');
  } finally {
    await ctx.close();
  }
});

test('the cross-origin refusal from the hook carries every security header and a strict policy', async ({ request }) => {
  const res = await request.post('/api/crisis/tickets', { headers: { origin: 'https://evil.example' }, data: { source: 'help', hint: 'not_safe' } });
  expect(res.status()).toBe(403);
  const h = res.headers();
  expect(h['content-security-policy']).toContain("default-src 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['strict-transport-security']).toContain('max-age=');
});

test.describe('offline, from the worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the worker\'s kept copy holds the policy and serves the styled card; its own staff answer has a policy too', async ({ page, context, browserName }) => {
    test.skip(browserName === 'firefox', "Firefox: in this Firefox/Playwright pairing neither setOffline nor route-abort takes the service worker's own fetches offline (GC12), so this offline leg cannot run there — listed for operator review"); // GC13, user 21 Dec: "Skip and list them"
    await watchViolations(page);
    await page.goto('/');
    const ready = await page.evaluate(async () => { try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))])); } catch { return false; } });
    expect(ready, 'the service worker must install').toBe(true);
    await page.goto('/help'); // with signal: the worker refreshes its kept copy from this answer
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller), 'the worker controls the page').toBe(true);
    // the copy in Cache Storage (not the browser's HTTP cache) carries the policy
    await expect.poll(() => page.evaluate(async () => {
      for (const n of await caches.keys()) if (n.startsWith('mcsa-help')) { const r = await (await caches.open(n)).match('/help'); if (r) return r.headers.get('content-security-policy') ?? ''; }
      return '';
    }), { timeout: 10_000 }).toContain("script-src 'none'");
    await context.setOffline(true);
    try {
      // GC9: WebKit's driver cannot complete an offline navigation ("internal error"; see crisis-path.spec.ts). There the
      // cache-level proof stands: the kept copy above carries the policy, and it holds every number.
      const res = await page.goto('/help').catch((e: Error) => { if (browserName === 'webkit') return null; throw e; });
      if (res === null) {
        const kept = await page.evaluate(async () => (await (await caches.match('/help'))?.text()) ?? '');
        expect(kept, 'WebKit: the kept card holds the numbers').toMatch(/href="tel:/);
        return;
      }
      expect(res?.headers()['content-security-policy'] ?? '', 'the kept copy carries the policy').toContain("script-src 'none'");
      const r = await rulesApplied(page);
      expect(r.applied).toBe(r.written);
      expect(await page.locator('a[href^="tel:"]').count()).toBeGreaterThan(0);
      expect(await violations(page)).toEqual([]);
      // the worker's own answer for a staff page with no signal (no network at all here)
      const staff = await page.goto('/admin/chain');
      expect(staff?.status()).toBe(503);
      expect(staff?.headers()['content-security-policy']).toContain("default-src 'none'");
      expect(staff?.headers()['x-content-type-options']).toBe('nosniff');
    } finally {
      await context.setOffline(false);
    }
  });
});

// L365 (ASVS 5.0 V3.4.6 and V14.3.2, mapped in docs/security/ws6-asvs-map.md): every answer, the JSON API too, says no
// site may frame it (CSP frame-ancestors, not only the obsolete X-Frame-Options); and a staff page that can show a
// registration number or a man's words tells the browser not to keep it (Cache-Control: no-store).
test('an API answer carries frame-ancestors \'none\' in a policy of its own', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.headers()['content-security-policy'] ?? '').toContain("frame-ancestors 'none'");
});

test('the verification queue and its page data are never kept by the browser', async ({ page }) => {
  const { signInAsDemoModerator } = await import('./targets');
  test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  expect(await signInAsDemoModerator(page)).toBe(true);
  const res = await page.goto('/verify?why=' + encodeURIComponent('e2e header check'));
  expect(res?.headers()['cache-control'] ?? '').toContain('no-store');
  const data = await page.request.get('/verify/__data.json?x-sveltekit-invalidated=01&why=' + encodeURIComponent('e2e header check'));
  expect(data.headers()['cache-control'] ?? '').toContain('no-store');
});

// L365 review: signed out, so this always runs: every staff and privacy path says no-store, even on its redirect to sign
// in, and its page data too; a lookalike path and /help do not (the card keeps its own policy and long public cache)
test('no-store on every staff and privacy path and its page data, never on /help or a lookalike', async ({ request }) => {
  for (const p of ['/verify', '/admin', '/admin/security', '/expert', '/moderate', '/review', '/privacy', '/admin/__data.json']) {
    const res = await request.get(p, { maxRedirects: 0 });
    expect(res.headers()['cache-control'] ?? '', p).toContain('no-store');
  }
  const help = await request.get('/help');
  expect(help.headers()['cache-control'] ?? '').not.toContain('no-store');
  expect(help.headers()['content-security-policy'] ?? '').toContain("script-src 'none'");
  const look = await request.get('/privacyx', { maxRedirects: 0 });
  expect(look.headers()['cache-control'] ?? '').not.toContain('no-store');
});

test('an API refusal or a missing API address still carries frame-ancestors \'none\'', async ({ request }) => {
  for (const res of [await request.get('/api/does-not-exist'), await request.post('/api/posts', { data: {} })]) {
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.headers()['content-security-policy'] ?? '').toContain("frame-ancestors 'none'");
  }
});
