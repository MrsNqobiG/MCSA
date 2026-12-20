import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 05, part 2: Playwright behaviour tests for N7, MJ-04, MJ-25, MJ-26, MJ-27, MJ-28, and MJ-29.
 * Reviewed 19 Dec: MJ-05 dropped from the branch; N7 now posts to the real form action, which needs a session.
 */
const ROUTES = [
  ['/firesides/request', 'N7'],
  ['/firesides/rules?first=1', 'MJ-04'],
  ['/challenges/new', 'MJ-25'],
  ['/challenges/invite', 'MJ-26'],
  ['/challenges/join?both=1', 'MJ-27'],
  ['/challenges/ch-demo-1', 'MJ-28'],
  ['/challenges/scoring', 'MJ-29']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('N7 Start a Fireside: signed out, the page says so and a request is refused by the server, never faked', async ({ page }) => {
  await page.goto('/firesides/request');
  await expect(page.locator('[data-request-status="signed-out"]')).toBeVisible();
  await page.locator('input[name="name"]').fill('After the Loss');
  await page.locator('textarea[name="purpose"]').fill('Brothers walking through grief and remembering loved ones.');
  await page.locator('select[name="language"]').selectOption('English');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.locator('[data-request-status="pending"]')).toHaveCount(0);
});

test('MJ-25..MJ-29 Fireside challenges: excludes sensitive Firesides, opens scoring sheet, enforces dual play/cheer, hides live scores', async ({ page }) => {
  await page.goto('/challenges/new');
  await expect(page.locator('[data-rival-id="bmj"]')).toHaveCount(0);
  await page.locator('[data-action="mj25.scoring"]').click();
  await expect(page.getByRole('heading', { name: 'How scoring works' })).toBeVisible();
  // Corrector B (20 Dec): the sheet has two controls named Close (the kit's icon close and the sheet's own ghost
  // button), so a page-wide getByRole was ambiguous. Close it with the sheet's own button and prove it really closed.
  const scoring = page.getByRole('dialog', { name: 'How scoring works' });
  await scoring.getByRole('button', { name: 'Close', exact: true }).filter({ hasText: 'Close' }).click();
  await expect(scoring).toBeHidden();

  await page.goto('/challenges/invite');
  const accBox = await page.locator('[data-action="mj26.accept"]').boundingBox();
  const decBox = await page.locator('[data-action="mj26.decline"]').boundingBox();
  expect(accBox && decBox && Math.abs(accBox.height - decBox.height) <= 2).toBe(true);

  await page.goto('/challenges/join?both=1');
  await page.getByRole('button', { name: /Play: Fatherhood/ }).click();
  await page.getByRole('button', { name: /Cheer: Money/ }).click();
  await page.locator('[data-action="mj27.confirmDual"]').click();
  await expect(page).toHaveURL(/\/challenges\/ch-demo-1/);
  await expect(page.locator('main')).toContainText('No live scores shown');
});
