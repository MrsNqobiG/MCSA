import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Shared Tier-2 smoke for one native page: help is the first Tab stop, no 320 px overflow, axe (incl. target-size) clean. */
async function smoke(page: Page, url: string, code: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(url);
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow, `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

/* Batch 04 part 2 (reviewed 19 Dec): N4 PIN set + unlock, a preview, NOT switched on. ON-09/ON-20/ON-21-23 dropped. */

const ROUTES = [
  ['/lock/pin', 'N4'],
  ['/lock/unlock', 'N4']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('N4: both PIN screens say the lock is not switched on yet', async ({ page }) => {
  for (const url of ['/lock/pin', '/lock/unlock']) {
    await page.goto(url);
    await expect(page.locator('main[data-screen-code="N4"]')).toContainText('Not switched on yet');
  }
});

test('N4: the PIN submit is disabled before JavaScript runs', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/lock/pin');
  await expect(page.locator('main[data-screen-code="N4"] button[type="submit"]')).toBeDisabled();
  await ctx.close();
});

test('N101: the milestone share says only what really happened', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).shareResult = 'cancel';
    Object.defineProperty(navigator, 'share', { configurable: true, get: () => (window as any).shareResult === 'none' ? undefined : async () => { if ((window as any).shareResult === 'cancel') throw new DOMException('closed', 'AbortError'); } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText: async () => { if ((window as any).copyFails) throw new Error('refused'); } }) });
  });
  await page.goto('/milestones/first-crew');
  const status = page.locator('main .status');
  const share = page.locator('[data-action="n101.share"]');
  await expect(async () => {
    await page.locator('.opt').last().click();
    await expect(page.locator('.opt').last()).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
  }).toPass();
  await share.click();
  await expect(status).toHaveText('Nothing was shared.');
  await page.evaluate(() => { (window as any).shareResult = 'ok'; });
  await share.click();
  await expect(status).toHaveText('Shared from your phone. MCSA posted nothing.');
  await page.evaluate(() => { (window as any).shareResult = 'none'; });
  await share.click();
  await expect(status).toHaveText('Text copied. MCSA posted nothing.');
  await page.evaluate(() => { (window as any).copyFails = true; });
  await share.click();
  await expect(status).toHaveText('Nothing was shared.');
});
