import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { letters } from './made-up';
import { openGate } from './gate';

/** N1: he taps the icon on his phone. Where the app opens comes from the phone's own list (start_url), signed out, signed in and with no signal. */
const start = (JSON.parse(readFileSync('static/manifest.webmanifest', 'utf8')) as { start_url: string }).start_url;

test('signed out he gets the front page; signed in his Home, with no signal too, and help each time', async ({ browser, browserName }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const gate = await openGate(), ctx = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' }), page = await ctx.newPage();
  const help = page.locator('a[href="/help"]').first(), home = page.getByRole('region', { name: 'Today' });
  try {
    await page.goto(start); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await expect(home).toHaveCount(0); await expect(help).toBeAttached();
    expect((await page.request.post('/api/auth/signup', { headers: { origin: gate.url }, data: { handle: `as_${letters()}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBe(true);
    await page.goto(start); await expect(home).toBeVisible(); await expect(help).toBeAttached();
    await page.evaluate(() => navigator.serviceWorker.ready); await expect.poll(() => page.evaluate(async () => !!(await caches.match('/')))).toBe(true); await page.waitForLoadState('networkidle');
    gate.cut(); if (browserName === 'chromium') await ctx.setOffline(true);
    await page.goto(start); await expect(page.locator('[data-action="tb.go"]').first(), 'his Home, with its tabs').toBeVisible(); await expect(help).toBeAttached();
    // logged out, the phone no longer knows him: with no signal the icon opens the front page, for whoever holds it
    gate.restore(); if (browserName === 'chromium') await ctx.setOffline(false);
    await page.goto('/?screen=home'); await expect(page.locator('main[data-session], [data-action="tb.go"]').first()).toBeVisible();
    expect(await page.evaluate(async () => (await fetch('/api/auth/signout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).ok)).toBe(true);
    await page.goto(start); await expect(page.locator('[data-action="tb.go"]')).toHaveCount(0); await page.waitForLoadState('networkidle');
    gate.cut(); if (browserName === 'chromium') await ctx.setOffline(true);
    await page.goto(start); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await page.waitForTimeout(2500); await expect(page.locator('[data-action="tb.go"]')).toHaveCount(0);
  } finally { await ctx.close(); await gate.close(); }
});
