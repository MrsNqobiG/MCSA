import { test, expect } from '@playwright/test';

/**
 * Operator addendum CRISIS_LABEL v1: 0800 456 789 is the Cipla Mental Health Helpline, not
 * "SADAG Mental Health Line" (the mock-up's label). A wrong label on a crisis surface is a
 * safety defect — so BOTH surfaces are checked: the zero-JS card and the in-app help screen.
 * The digits are unchanged; only the words moved.
 */
const OLD = 'SADAG Mental Health Line';
const NEW = 'Cipla Mental Health Helpline (via SADAG)';

test('the help card carries the corrected label, the same number, and no unverified hours/cost claim for it', async ({ page }) => {
  await page.goto('/help');
  const row = page.locator('a.line[href="tel:0800456789"]');
  await expect(row).toContainText(NEW);
  await expect(row).toContainText('0800 456 789');
  await expect(row).not.toContainText('24 hours');
  await expect(row).not.toContainText('Free');
  await expect(page.locator('body')).not.toContainText(OLD);
  // the GBV row is held to the same standard
  const gbv = page.locator('a.line', { hasText: 'GBV Command Centre' });
  await expect(gbv).not.toContainText('24 hours');
});

test('the in-app help screen says the same thing as the card', async ({ page }) => {
  await page.goto('/?screen=help');
  const screen = page.locator('[data-screen-label="A8 Help"]');
  await expect(screen).toContainText(NEW);
  await expect(screen).not.toContainText(OLD);
  await expect(page.locator('a[href="tel:0800456789"]').first()).toBeVisible();
});

test('the static fallback copy of the card is corrected too', async ({ page }) => {
  await page.goto('/help-card.html');
  await expect(page.locator('body')).toContainText(NEW);
  await expect(page.locator('body')).not.toContainText(OLD);
});
