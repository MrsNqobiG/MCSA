import { test, expect } from '@playwright/test';

/** F16, F455: a calm tool he finishes on its own page. "Did that help?" is kept on this phone, becomes a pattern, and nothing about it is sent. */
test('the answer after a calm tool is kept on the phone and nothing is sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  await page.clock.install();
  await page.goto('/tools/box');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: i ? 'Again' : '1 minute' }).click();
    await expect(page.locator('#stop')).toBeFocused();
    await page.clock.runFor(125_000); // past the minute in which a second answer is the same finish
    await page.getByRole('button', { name: 'Yes', exact: true }).click();
    await expect(page.locator('#told')).toContainText('Kept on this phone only, for you.');
    await expect(page.locator('#told')).toBeFocused();
  }
  await page.goto('/better-man/tools/patterns');
  await page.getByRole('button', { name: 'Show my patterns' }).click();
  await expect(page.locator('main li').filter({ hasText: /box breathing/i })).toContainText('Because you answered 3 times: 3 yes, 0 a bit, 0 not really.');
  expect(sent).toEqual([]);
});

test('skipping the question keeps no answer', async ({ page }) => {
  await page.clock.install();
  await page.goto('/tools/box');
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.locator('#stop')).toBeFocused();
  await page.clock.runFor(65_000);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.locator('#told')).toBeFocused();
  await page.goto('/better-man/tools/patterns');
  await page.getByRole('button', { name: 'Show my patterns' }).click();
  await expect(page.getByText('Not enough answers yet.')).toBeVisible();
  await expect(page.getByText(/Because you answered/)).toHaveCount(0);
});
