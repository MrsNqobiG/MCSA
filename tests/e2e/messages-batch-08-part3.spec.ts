import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 08 part 3 (reviewed 19 Dec 2026): MS-18 Staff notices, MS-19 Decision notice and MS-24 Why am I seeing this —
 * all demo-labelled (no notice store yet). Appeals (MS-20/21) and the booking thread (MS-23) belong to another review
 * group; MS-25/26/27 were dropped.
 */
const ROUTES = [
  ['/messages/notices', 'MS-18'],
  ['/messages/notices/decision?kind=timeout&room=Fatherhood', 'MS-19'],
  ['/messages/why?source=booking', 'MS-24']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, demo-labelled, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await expect(page.locator('main')).toContainText('DEMO DATA');

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('MS-18 empty state, and MS-19 never shows words from the address bar as an official reason', async ({ page }) => {
  await page.goto('/messages/notices?empty=1');
  await expect(page.locator('main')).toContainText('No staff notices right now.');

  await page.goto('/messages/notices/decision?kind=removal&room=%3Cb%3EBanned%3C%2Fb%3E&reason=Call%20this%20number');
  await expect(page.locator('main')).toHaveAttribute('data-kind', 'removal');
  await expect(page.locator('main')).not.toContainText('Call this number');
  await expect(page.locator('main')).not.toContainText('Banned');
  await expect(page.locator('main')).toContainText('Help is never affected.');
});

test('MS-24 explains from his own actions, and says plainly when the source is unknown', async ({ page }) => {
  await page.goto('/messages/why?source=booking');
  await expect(page.locator('[data-explanation="true"]')).toContainText('because you booked a session');
  await page.goto('/messages/why?source=made-up');
  await expect(page.locator('main')).toHaveAttribute('data-source', 'unknown');
  await expect(page.locator('[data-explanation="true"]')).toContainText("can't show where this one came from");
});
