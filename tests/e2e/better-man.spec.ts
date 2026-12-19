import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Better Man pages reviewed from Gemini batches 12–14 (19 Dec 2026). Each: help link first in focus, the page shell, no
 * overflow at 320 px, axe (with target-size) clean. Then behaviour: a lesson becomes a real Plan in the encrypted goals
 * store and shows on N114 with a working Done tick; the look-back lands in the encrypted journal; a solo challenge counts a
 * day once; and no page here writes to the server.
 */
const ROUTES = [
  ['/better-man', 'N114'],
  ['/better-man/welcome', 'BM-01'],
  ['/better-man/courses', 'L1'],
  ['/better-man/courses/fatherhood-steady', 'BM-02'],
  ['/better-man/courses/fatherhood-steady/lesson/l1', 'L2'],
  ['/better-man/courses/fatherhood-steady/complete?lesson=l1', 'BM-03'],
  ['/better-man/courses/fatherhood-steady/finished', 'BM-04'],
  ['/better-man/courses/extra', 'BM-05'],
  ['/better-man/plans/from-lesson?course=fatherhood-steady&lesson=l1', 'N115'],
  ['/better-man/plans/done', 'BM-10'],
  ['/better-man/tasks/confirm', 'BM-32'],
  ['/better-man/tools', 'BM-35'],
  ['/better-man/tools/grounding', 'BM-36'],
  ['/better-man/tools/grounding/evidence', 'BM-37'],
  ['/better-man/tools/grounding/after', 'BM-38'],
  ['/better-man/tools/is-this-normal', 'BM-39'],
  ['/better-man/lookback', 'N93'],
  ['/better-man/challenges', 'N94'],
  ['/better-man/challenges/ch-walk', 'N95'],
  ['/better-man/journal/privacy', 'BM-13'],
  ['/better-man/pros', 'BM-40'],
  ['/better-man/brothers-fund', 'BM-45'],
  ['/better-man/man-power/terms', 'BM-24']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} ${url}: help first, page shell, 320 px, axe`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
    const r = await page.evaluate(() => {
      const shell = document.querySelector('.lk-page');
      const help = document.querySelector('a[href="/help"]');
      return { shell: Boolean(shell), helpInside: Boolean(help && shell?.contains(help)), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    });
    expect(r.shell).toBe(true);
    expect(r.helpInside).toBe(false);
    expect(r.overflow, `${code} overflows at 320 px`).toBe(false);
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('the breathing tools open the existing calm shell', async ({ page }) => {
  await page.goto('/better-man/tools/box-breathing');
  await expect(page).toHaveURL(/\/tools\/box$/);
});

test('a lesson becomes a real Plan (encrypted goals) that N114 ticks, with no server write', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/better-man/plans/from-lesson?course=fatherhood-steady&lesson=l1');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByRole('button', { name: /15 minutes of phone-free time/ }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Your Plan has started.')).toBeVisible();
  const href = await page.getByRole('link', { name: 'Open my Plan' }).getAttribute('href');
  expect(href).toMatch(/^\/better-man\/plans\/\d+$/);

  await page.goto('/better-man');
  await expect(page.getByText('15 minutes of phone-free time with my child')).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Done today' })).toBeVisible();
  await expect(page.getByText(/^1 day/)).toBeVisible();
  expect(writes).toEqual([]);
});

test('the weekly look-back is kept in the encrypted journal, not plain storage', async ({ page }) => {
  await page.goto('/better-man/lookback');
  await expect(page.getByRole('button', { name: 'Save on this phone' })).toBeEnabled();
  await page.getByLabel('What did you do this week?').fill('Walked twice with my brother');
  await page.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page.getByText('Saved on this phone, in your journal.')).toBeVisible();
  const plain = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  expect(plain).not.toContain('Walked twice');
  await page.goto('/journal');
  await expect(page.getByText('Walked twice with my brother')).toBeVisible();
});

test('a solo challenge counts Done once a day and leaving keeps the days', async ({ page }) => {
  await page.goto('/better-man/challenges/ch-walk');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.big')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Done today' })).toBeDisabled();
  await page.reload();
  await expect(page.locator('.big')).toHaveText('1');
  await page.getByRole('button', { name: 'Leave the challenge' }).click();
  await expect(page.getByRole('button', { name: 'Start again' })).toBeVisible();
  await expect(page.locator('.big')).toHaveText('1');
});
