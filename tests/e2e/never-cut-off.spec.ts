import { test, expect } from '@playwright/test';
import { asVerifiedPro } from './made-up-pro';

/**
 * L184 — 7 Nov "Details that leave no doubt": controls are never cut off. A post's Report button was pushed past the
 * right edge on Home; the action row now wraps. And the badge the design types in capitals takes the label font.
 */
for (const width of [320, 390]) {
  test(`Home at ${width} px: every post's Respect, Solidarity and Report buttons are fully on screen, 48 px tall`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/?screen=home');
    for (const action of ['p.respect', 'p.solidarity', 'p.report']) {
    const reports = page.locator(`[data-action="${action}"]`);
    expect(await reports.count(), action).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(await reports.count(), 4); i++) {
      const r = reports.nth(i);
      await r.scrollIntoViewIfNeeded();
      const box = await r.boundingBox();
      expect(box, `${action} ${i}`).not.toBeNull();
      expect((box?.x ?? -1), `${action} ${i} left edge`).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0), `${action} ${i} right edge`).toBeLessThanOrEqual(width);
      expect(Math.round((box?.height ?? 0) * 1000) / 1000).toBeGreaterThanOrEqual(48); // to a thousandth: Firefox reads 48 as 47.99997 (§9 touch target kept)
      const label = await r.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(label.sw, 'its word is not clipped').toBeLessThanOrEqual(label.cw);
    }
    }
  });
}

test('the VERIFIED badge on the expert dashboard takes the label font, like its twins', async ({ page }) => {
  await asVerifiedPro(page); await page.goto('/?screen=expert');
  const badge = page.locator('.phone span', { hasText: /^VERIFIED$/ }).first();
  await expect(badge).toBeVisible();
  expect(await badge.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?Montserrat"?,/);
});
