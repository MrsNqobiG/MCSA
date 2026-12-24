import { test, expect } from '@playwright/test';

/**
 * F119: the sample questions on the Ask-an-expert page are not his. With GP chosen (a sample question waits for a GP)
 * Send used to say he already had a question waiting. Proof: a man who has asked nothing is never told he has.
 */
test('Ask an expert: the sample questions are not counted as his', async ({ page }) => {
  await page.goto('/ask-expert');
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  const types = page.locator('main form fieldset').first().locator('button.chip');
  const n = await types.count();
  expect(n).toBeGreaterThan(1);
  for (let i = 0; i < n; i++) {
    const t = types.nth(i);
    await t.click();
    await page.locator('main textarea').first().fill('A synthetic question about a sore knee');
    await page.locator('main form button[type="submit"]').click();
    await expect(page.locator('main [role="alert"]'), `type ${i}`).toHaveCount(0);
  }
});
