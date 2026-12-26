import { test, expect } from '@playwright/test';

/** F286 (operator: "Yes, deletion keeps it"): after his account is deleted, the help page still opens on this phone with no signal. */
test('after a deletion the help card opens with no signal, and nothing of his is left beside it', async ({ page, context, browserName }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.skip(browserName !== 'chromium', 'Playwright serves no offline page from a service worker in the other browsers here');
  await page.goto('/help');
  await page.evaluate(async (h) => fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }), 'dc_' + Math.random().toString(36).slice(2, 10));
  await page.goto('/?screen=privacy'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForLoadState('networkidle');
  await page.evaluate(() => localStorage.setItem('mcsa.probe', 'his'));
  await page.locator('[data-action="deleteData"]').click();
  await page.locator('[data-host-screen="delete-confirm"] input[name="passphrase"]').fill('correct horse battery'); await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible({ timeout: 15_000 });
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBeNull();
  await context.setOffline(true); await page.goto('/help');
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await context.setOffline(false);
});
