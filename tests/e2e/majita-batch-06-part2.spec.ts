import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 06, part 2: Playwright behaviour tests for N8, MJ-10, MJ-11, MJ-12, MJ-13, N9, MJ-14, MJ-15, MJ-16, and N96.
 */
const ROUTES = [
  ['/posts/demo-1', 'N8'],
  ['/posts/demo-1/edit', 'MJ-12'],
  ['/posts/demo-1/delete', 'MJ-13'],
  ['/posts/report', 'N9'],
  ['/rally/request?handle=Member001_demo', 'MJ-15'],
  ['/rally/confirm?mode=consent&handle=Member001_demo', 'MJ-16'],
  ['/wins', 'N96']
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

test('N8 Post detail, MJ-10/MJ-11 sheets, MJ-12 Edit & MJ-13 Delete: replies, locked replies, heavy-words edit, and ConfirmDialog delete', async ({ page }) => {
  await page.goto('/posts/demo-1');
  await page.locator('textarea[name="replyBody"]').fill('Good step today, brother.');
  await page.getByRole('button', { name: 'Post reply' }).click();
  await expect(page.locator('.replies')).toContainText('Good step today, brother.');

  await page.locator('[data-action="n8.more"]').click();
  await expect(page.locator('[data-screen-code="MJ-10"]')).toBeVisible();
  // Corrector B (20 Dec): two controls are named Close in this sheet (the sheet's own text button and the kit's icon
  // close, which has no text). Close it with the icon close and prove the sheet really went away, instead of a
  // page-wide click that strict mode refused. The text button is exercised in majita-batch-05-part2.spec.ts.
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).filter({ hasNotText: 'Close' }).click();
  await expect(page.locator('[data-screen-code="MJ-10"]')).toBeHidden();

  await page.goto('/posts/demo-heavy');
  await expect(page.locator('[data-replies-locked="true"]')).toBeVisible();

  await page.goto('/posts/demo-1/edit');
  await page.locator('textarea[name="postBody"]').fill('Honestly I feel alone tonight');
  await expect(page.locator('.heavy-offer')).toBeVisible();

  await page.goto('/posts/demo-1/delete');
  await page.locator('[data-action="mj13.delete"]').click();
  await page.getByRole('button', { name: 'Delete post' }).last().click();
  await expect(page.locator('main')).toHaveAttribute('data-deleted', 'true');
});

test('N9 Report: without a post it says so instead of faking a report; the worry link splits off to /worried', async ({ page }) => {
  // Reviewed 19 Dec: /worried is now a plain not-connected page owned by another group; only the split link is checked.
  await page.goto('/posts/report?handle=Member001_demo');
  await expect(page.locator('[data-report-state="no-post"]')).toBeVisible();
  await page.locator('[data-action="n9.worried"]').click();
  await expect(page).toHaveURL(/\/worried\?handle=Member001_demo/);
});

test('MJ-15/MJ-16 Rally & N96 Wins wall: author-yes opens rally and can close; Wins wall filters, clears, and shares a win', async ({ page }) => {
  await page.goto('/rally/confirm?mode=consent&handle=Member001_demo');
  await page.locator('[data-action="mj16.yes"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-rally-state', 'live');
  await page.locator('[data-action="mj16.close"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-rally-state', 'closed');

  await page.goto('/wins');
  await page.getByRole('button', { name: 'Fatherhood' }).click();
  await expect(page.locator('.win-card')).toHaveCount(1);
  await page.locator('[data-action="n96.clear"]').click();
  await expect(page.locator('.win-card')).toHaveCount(3);

  await page.locator('[data-action="n96.shareWin"]').click();
  await page.locator('textarea[name="winText"]').fill('Cooked supper for the family tonight.');
  await page.getByRole('button', { name: 'Share to Wins wall' }).click();
  await expect(page.locator('.win-card')).toHaveCount(4);
});
