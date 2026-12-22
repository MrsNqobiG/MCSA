import { test, expect } from '@playwright/test';
import { RELABELLED, RELABELLED_LINE } from './lines';

/**
 * Operator addendum CRISIS_LABEL v1: the line the mock-up labels "SADAG Mental Health Line" is the Cipla Mental
 * Health Helpline (number and new label read from the override file, never typed). A wrong label on a crisis surface is a
 * safety defect — so BOTH surfaces are checked: the zero-JS card and the in-app help screen.
 * The digits are unchanged; only the words moved.
 */
const OLD = 'SADAG Mental Health Line';
// L132: if the relabelled row has been withdrawn, there is no label to check on any surface
test.skip(!RELABELLED || !RELABELLED_LINE, 'the relabelled row is withdrawn (docs/runbooks/crisis-number-change.md) — no label to check');
const NEW = RELABELLED?.value ?? ''; // from the override file
const LINE = RELABELLED_LINE ?? { href: '', number: '' };

test('the help card carries the corrected label, the same number, and no unverified hours/cost claim for it', async ({ page }) => {
  await page.goto('/help');
  const row = page.locator(`a.line[href="${LINE.href}"]`);
  await expect(row).toContainText(NEW);
  await expect(row).toContainText(LINE.number);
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
  await expect(page.locator(`a[href="${LINE.href}"]`).first()).toBeVisible();
});

test('the static fallback copy of the card is corrected too', async ({ page }) => {
  await page.goto('/help-card.html');
  await expect(page.locator('body')).toContainText(NEW);
  await expect(page.locator('body')).not.toContainText(OLD);
});
