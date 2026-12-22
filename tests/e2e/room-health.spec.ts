import { test, expect } from '@playwright/test';
import { signInAsDemoModerator } from './targets';

/**
 * U10 (operator 6 Dec: make the mock-up screens fully work): D1 Room health from the server for a moderator. Real rooms,
 * counts only, the state as a word; loading and failure said in words; never the design's sample rooms for staff.
 */
test('D1: a moderator sees the real rooms, each with a state word, counts and no man named', async ({ page }) => {
  test.skip(!(await signInAsDemoModerator(page)), 'NO DEMO MODERATOR — this leg DID NOT RUN');
  await page.goto('/?screen=health');
  const d1 = page.locator('[data-screen-label="D1 Room health"]');
  await expect(d1.locator('article').first()).toBeVisible({ timeout: 15000 });
  await expect(d1).not.toContainText('Last mod visit'); // the design's sample wording is gone
  await expect(d1).toContainText(/posts this week/);
  const n = await d1.locator('article').count();
  for (let i = 0; i < n; i++) await expect(d1.locator('article').nth(i).locator('.state')).toHaveText(/^(Needs a visit|Busy|Quiet|Steady)$/i);
  await expect(d1.getByRole('button', { name: 'Refresh' })).toBeVisible();
  await expect(page.locator('.status-tag')).toHaveCount(0); // not "On the fire" any more
});

test('D1: a summary that cannot load says so and offers Try again', async ({ page }) => {
  test.skip(!(await signInAsDemoModerator(page)), 'NO DEMO MODERATOR — this leg DID NOT RUN');
  await page.route('**/api/staff/summary', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await page.goto('/?screen=health');
  const d1 = page.locator('[data-screen-label="D1 Room health"]');
  await expect(d1.locator('[data-state="error"]')).toContainText("Couldn't load room health.", { timeout: 15000 });
  await expect(d1.locator('article')).toHaveCount(0); // never the design's sample instead
  await page.unroute('**/api/staff/summary');
  await d1.getByRole('button', { name: 'Try again' }).click();
  await expect(d1.locator('article').first()).toBeVisible({ timeout: 15000 });
});

test('D1: signed out, the design sample shows behind the DEMO DATA chip', async ({ page }) => {
  await page.goto('/?screen=health');
  await expect(page.locator('[data-screen-label="D1 Room health"] article').first()).toBeVisible();
  await expect(page.locator('.demo-chip')).toBeVisible();
});
