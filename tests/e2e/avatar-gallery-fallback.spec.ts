import { test, expect } from '@playwright/test';

// the service worker would otherwise serve the portraits from its cache, past the route that fails them
test.use({ serviceWorkers: 'block' });

/**
 * F4 (screens fix, 20 Dec; tester finding on gemini/screens-build f20c33c): /avatar/gallery put onerror on each <img>.
 * Svelte server-renders that as an inline attribute, the CSP blocks it (40 violations), and a picture that failed before
 * the page's code ran never showed its numbered placeholder. Here every portrait fails at the network, so most fail
 * before hydration: each must still become its placeholder, with no CSP violation on the way.
 */
test('a portrait that fails to load shows its numbered placeholder, without an inline handler', async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction('__cspViolation', (v: string) => violations.push(v));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __cspViolation: (v: string) => void }).__cspViolation(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.route('**/avatars/**', (r) => r.abort());
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/avatar/gallery');
  await page.waitForLoadState('networkidle').catch(() => {});
  // lazy images below the fold only fail once scrolled to: walk the grid
  for (const b of await page.locator('[data-preset-n]').all()) await b.scrollIntoViewIfNeeded();
  const total = await page.locator('[data-preset-n]').count();
  expect(total).toBeGreaterThan(0);
  await expect(page.locator('[data-preset-n] .placeholder')).toHaveCount(total);
  await expect(page.locator('[data-preset-n] img')).toHaveCount(0);
  expect(violations, 'no CSP violation while pictures fail').toEqual([]);
  const html = await (await page.request.get('/avatar/gallery')).text();
  expect(html, 'no inline event-handler attribute in the server HTML').not.toMatch(/\son(load|error)="/i);
});
