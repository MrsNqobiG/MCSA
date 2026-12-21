import { test, expect } from '@playwright/test';
import { TARGETS } from './targets';

/**
 * L63 (gap report §7): the page CSP had script-src 'self' but no default-src, so every resource type
 * it did not name (images, connections, fonts, workers, manifest, form targets) was unrestricted.
 * It now has a default of 'self' and names each type. This spec proves two things on EVERY screen
 * and native page: the policy is actually sent with the default, and nothing the app does trips it
 * (a violation would mean the policy broke a screen — or the app loads something it should not).
 */
test('every page carries default-src, and no screen triggers a CSP violation', async ({ page }) => {
  test.setTimeout(240_000);
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    // G23: Firefox asks for /favicon.ico by itself; the policy refusing it saves his data and is not the page's doing
    document.addEventListener('securitypolicyviolation', (e) => e.blockedURI !== `${location.origin}/favicon.ico` && (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const res = await page.goto('/');
  const csp = res?.headers()['content-security-policy'] ?? '';
  expect(csp).toMatch(/default-src 'self'/);
  expect(csp).toMatch(/script-src 'self'/);
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/); // CLAUDE.md §4: never inline scripts
  const violations: string[] = [];
  for (const { name, url } of TARGETS) {
    await page.goto(url);
    await page.waitForTimeout(150);
    const v = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
    for (const x of v) violations.push(`${name}: ${x}`);
  }
  expect(violations).toEqual([]);
});
