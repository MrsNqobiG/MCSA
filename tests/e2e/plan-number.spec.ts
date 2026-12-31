import { test, expect } from '@playwright/test';

/** F326: a store made anew numbers its records from the time, 13 digits. Every page that opens a Plan by its number must take one. */
test('a Plan started on a phone with a new store opens on every page that takes its number', async ({ page }) => {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d{13}\?started=1$/);
  const id = /plans\/(\d+)/.exec(page.url())![1], main = page.locator('main');
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();

  await page.goto(`/better-man/plans/${id}/journal`);
  await expect(page.locator('#gj-wish')).toBeVisible();
  for (const url of [`plans/${id}`, 'plans/cosign/choose?plan=' + id, 'plans/cosign/sent?plan=' + id, 'plans/cosign/answer?plan=' + id, 'plans/done?plan=' + id]) {
    await page.goto('/better-man/' + url);
    // signed out, the co-sign pages ask him to sign in and don't name the Plan (signed in: plans-batch-12-part2.spec.ts)
    if (/sent|answer/.test(url)) await expect(main.getByRole('link', { name: 'Back to the Plan' }), url).toHaveAttribute('href', new RegExp(`/${id}$`));
    else await expect(main, url).toContainText(url.includes('choose') ? 'Your Plan works without one' : 'Walk every morning');
    await expect(main, url).not.toContainText("isn't on this phone");
  }
});
