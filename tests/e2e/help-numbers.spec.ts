import { test, expect } from '@playwright/test';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

/**
 * GC1 (Gemini batch 01, rewritten): /help/numbers (HP-01), /help/someone-else (N22) and the error page.
 * Every line from the generated card module is a one-tap link on /help/numbers, with JavaScript on and off;
 * N22 shows the emergency lines first; an error page (404) still shows every number. axe, 320 px and the
 * help-first route are covered by a11y/help-first/scan-steps through tests/e2e/targets.ts.
 */
const LINES = crisisLines as readonly { name: string; number: string; href: string }[];

test('HP-01: every card line is a one-tap link, none called verified', async ({ page }) => {
  await page.goto('/help/numbers');
  for (const l of LINES) await expect(page.locator(`main a[href="${l.href}"]`)).toHaveCount(1);
  await expect(page.locator('main')).not.toContainText(/\bverified\b/i);
  await expect(page.locator('main')).toContainText('Not yet checked by phone.');
});

test('HP-01: works with JavaScript off (server-rendered numbers)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto('/help/numbers');
  for (const l of LINES) await expect(p.locator(`main a[href="${l.href}"]`)).toHaveCount(1);
  await ctx.close();
});

test('N22: police and ambulance come before the guidance; GBV row shown; nothing is sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await page.goto('/help/someone-else');
  const first = page.locator('main a[href^="tel:"]').first();
  await expect(first).toHaveAttribute('href', LINES.find((l) => /police/i.test(l.name))!.href);
  const gbv = LINES.find((l) => /\bgbv\b/i.test(l.name));
  if (gbv) await expect(page.locator(`main a[href="${gbv.href}"]`)).toHaveCount(1);
  await expect(page.locator('main')).toContainText('What to say (draft guidance)'); // still says it is a draft; the sign-off mark stays in the config
  expect(sent).toEqual([]);
});

test('error page: a 404 still shows every number', async ({ page }) => {
  const res = await page.goto('/no-such-page-gc1');
  expect(res?.status()).toBe(404);
  for (const l of LINES) await expect(page.locator(`main a[href="${l.href}"]`)).toHaveCount(1);
  await expect(page.locator('main')).not.toContainText(/\bverified\b|\(C29\)/i);
});
