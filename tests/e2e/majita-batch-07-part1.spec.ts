import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 07, part 1: Playwright behaviour tests for MJ-17, N97, N102, N103, N86, N87, MJ-18, and MJ-19.
 */
const ROUTES = [
  ['/wins/new', 'MJ-17'],
  ['/pass-it-down', 'N97'],
  ['/shoutouts/new', 'N102'],
  ['/shoutouts', 'N103'],
  ['/crews', 'N86'],
  ['/crews/join', 'N87'],
  ['/crews/browse', 'MJ-18'],
  ['/crews/charter', 'MJ-19']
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

test('MJ-17 Post a win & N97 Pass it down: audience defaults to crew (wall when no crew), asker marks helpful', async ({ page }) => {
  await page.goto('/wins/new');
  await expect(page.locator('main')).toHaveAttribute('data-audience', 'crew');
  await page.locator('textarea[name="winLine"]').fill('Cooked supper and sat with my kids.');
  await page.getByRole('button', { name: 'Post' }).click();
  await expect(page.locator('[data-win-posted="true"]')).toBeVisible();

  await page.goto('/wins/new?crew=0');
  await expect(page.locator('main')).toHaveAttribute('data-audience', 'wall');

  await page.goto('/pass-it-down');
  const helpBtn = page.locator('[data-action="n97.helpful"]').first();
  await helpBtn.click();
  await expect(helpBtn).toHaveAttribute('aria-pressed', 'true');
});

test('N102/N103 Shoutouts & N87/MJ-18/MJ-19 Crews: no reason pre-picked, pro blocked, code lookup & charter join', async ({ page }) => {
  await page.goto('/shoutouts/new?role=pro');
  await expect(page.locator('main')).toHaveAttribute('data-pro-blocked', 'true');

  await page.goto('/shoutouts/new');
  const pressedReasons = await page.locator('[data-reason-chip][aria-pressed="true"]').count();
  expect(pressedReasons).toBe(0);
  await page.locator('textarea[name="shoutoutLine"]').fill('Appreciate your steady words this week.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('[data-shoutout-sent="true"]')).toContainText('Demo only: nothing was sent');

  await page.goto('/shoutouts');
  await page.getByRole('button', { name: 'Show on my profile' }).first().click();
  await expect(page.locator('[data-shoutout-id="sh-1"]')).toHaveAttribute('data-vis', 'profile');

  await page.goto('/crews/join');
  await page.locator('[data-action="n87.match"]').click();
  await expect(page.locator('[data-match-box="true"]')).toContainText('Thursday Dads');

  await page.goto('/crews/browse');
  await page.locator('input[name="crewCode"]').fill('DADS-2026');
  await page.getByRole('button', { name: 'Check code' }).click();
  await expect(page).toHaveURL(/\/crews\/charter\?crew=crew-dads-gp/);
});
