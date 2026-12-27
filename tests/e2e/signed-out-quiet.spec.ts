import { test, expect } from '@playwright/test';
import unlighthouse from '../../unlighthouse.config.mjs';

/**
 * L769 — a man who is not signed in opens a public page and the server refuses it nothing. Firesides and My goals each
 * asked for something of his and got a 401, which every browser logs as an error (Lighthouse, best practices 96).
 */
for (const path of unlighthouse.urls) {
  test(`signed out, ${path} asks the server for nothing it is refused`, async ({ page }) => {
    const refused: string[] = [];
    page.on('response', (r) => { if (r.status() >= 400) refused.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    const asks = { '/firesides': '/api/firesides', '/goals': '/api/cosign' }[path];
    const asked = asks ? page.waitForResponse((r) => new URL(r.url()).pathname === asks) : null;
    await page.goto(path);
    await asked;
    await page.waitForLoadState('networkidle');
    expect(refused).toEqual([]);
  });
}

test('signed out, Firesides still says to sign in, and neither answer holds anything but that', async ({ page }) => {
  await page.goto('/firesides');
  await expect(page.getByText('Sign in to see the private Firesides.')).toBeVisible();
  for (const path of ['/api/firesides', '/api/cosign']) {
    const r = await page.request.get(path);
    expect(r.status()).toBe(200);
    expect(await r.json()).toEqual({ ok: false, reason: 'signed_out' });
  }
});
