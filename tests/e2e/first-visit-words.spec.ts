import { test, expect } from '@playwright/test';

/** L1112: a lesson and a sample expert still say everything, though their words come with their own screen now. */
test.use({ viewport: { width: 320, height: 700 } });

test('a lesson shows each step in its own words, forward and back', async ({ page }) => {
  await page.goto('/?screen=lesson');
  const h = page.locator('[data-screen-label="L2 Lesson"] [role="heading"]');
  await expect(h).toHaveText('Sleep goes first, and it comes back first.');
  await page.locator('[data-action="lessonNext"]').click();
  await expect(h).toHaveText('Phone face down at eleven.');
  await expect(page.locator('.try')).toContainText('Try tonight');
  await page.locator('[data-action="lessonPrev"]').click();
  await expect(h).toHaveText('Sleep goes first, and it comes back first.');
});

test('a sample expert still says who he is and how he works', async ({ page }) => {
  await page.route('**/api/experts**', (r) => r.fulfill({ json: { ok: true, experts: [] } }));
  await page.goto('/?screen=expertProfile');
  const s = page.locator('[data-screen-label="A23 Expert profile"]');
  await expect(s.locator('.bio')).not.toBeEmpty();
  await expect(s.locator('.how p')).not.toBeEmpty();
  await expect(s.locator('.facts > div')).toHaveCount(3);
});
