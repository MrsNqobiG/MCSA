import { test, expect } from '@playwright/test';

/**
 * F477 (N31, ON-08): on a slow phone he picks bigger words before the page's code has arrived. The code is held back, he picks, the code is let
 * go: what he picked must still be picked, be working, and be kept on the phone. One that he didn't touch stays as it was kept before.
 */
test('a size, a switch and dark, picked before the code arrives, are kept and work', async ({ page }) => {
  let go!: () => void; const held = new Promise<void>((r) => { go = r; }), JS = '**/_app/immutable/**/*.js';
  await page.goto('/access'); await page.waitForLoadState('networkidle');
  await page.getByRole('switch', { name: /Shorter lines/ }).check(); // kept from an earlier visit
  await expect(page.locator('html')).toHaveAttribute('data-access-lines', 'short');
  await page.route(JS, async (route) => { await held; await route.continue(); });
  await page.reload({ waitUntil: 'commit' });
  const big = page.getByRole('radio', { name: 'Biggest (double)' }), contrast = page.getByRole('switch', { name: /High contrast/ }), dark = page.getByRole('radio', { name: 'Dark', exact: true });
  await big.check(); await contrast.check(); await dark.check();
  go(); await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
  await expect(big).toBeChecked(); await expect(contrast).toBeChecked(); await expect(dark).toBeChecked();
  await page.unroute(JS); await page.reload();
  await expect(big).toBeChecked(); await expect(contrast).toBeChecked(); await expect(dark).toBeChecked(); await expect(page.getByRole('switch', { name: /Shorter lines/ })).toBeChecked();
});
