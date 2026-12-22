import { test, expect } from '@playwright/test';

/**
 * G25: on a slow connection the server's page is readable before the app has started. Words he types in that time are
 * kept, and heavy words still bring the help card (the app used to wipe them as it started: no words, no card).
 */
test('words typed in the composer before the app has started are kept, and the help card sees them', async ({ page }) => {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto('/?screen=composer', { waitUntil: 'commit' });
  const box = page.locator('textarea').first();
  await box.fill("I'm tired of everything");
  const screen = page.locator('[data-screen-label="A5 Composer + routing"]');
  await expect(screen, 'the app has not started yet').not.toContainText('Heavy day?');
  release();
  await expect(screen).toContainText('Heavy day?');
  await expect(box).toHaveValue("I'm tired of everything");
});
