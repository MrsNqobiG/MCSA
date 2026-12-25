import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 08 part 3 (reviewed 19 Dec 2026): MS-18 Staff notices, MS-19 Decision notice and MS-24 Why am I seeing this —
 * signed out here; the real flow is in notices.spec.ts (F5). Appeals (MS-20/21) and the booking thread (MS-23) belong to another review
 * group; MS-25/26/27 were dropped.
 */
const ROUTES = [
  ['/messages/notices', 'MS-18'],
  ['/messages/notices/decision', 'MS-19'],
  ['/messages/why', 'MS-24']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('MS-19 never shows words from the address bar as an official reason', async ({ page }) => {
  await page.goto('/messages/notices/decision?id=nope&kind=removal&room=%3Cb%3EBanned%3C%2Fb%3E&reason=Call%20this%20number');
  await expect(page.locator('main')).not.toHaveAttribute('data-state', 'loading');
  await expect(page.locator('main')).not.toContainText(/Call this number|Banned/);
});
