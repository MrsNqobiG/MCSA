import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, turn } from './targets';

/** F418 (BM-10): he reached a goal. The day is kept on his phone, it rests, and he can share it or carry on. Nothing is sent by itself. */
const TITLE = 'Walk with my son on Sundays';
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'fits').toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};

test('he reaches a goal: it is kept with its day after a reload, he can share it as a win, and he can pick it up again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.postData() ?? ''); });
  await page.goto('/better-man/plans/new');
  await page.getByRole('radio').first().check();
  const box = page.locator('main form');
  await box.getByRole('textbox').nth(0).fill(TITLE); await box.getByRole('textbox').nth(1).fill('after lunch on Sunday'); await box.getByRole('textbox').nth(2).fill('put on my shoes');
  await page.getByRole('button', { name: 'Start', exact: true }).click(); await expect(page.getByText('Your Plan has started.').first()).toBeVisible(); // it is on his phone now
  await page.goto('/better-man/plans'); await page.getByRole('link', { name: new RegExp(TITLE) }).click();
  await page.getByRole('button', { name: 'I reached this goal' }).click(); await page.waitForURL('**/better-man/plans/done?plan=*');
  await expect(page.getByRole('heading', { name: 'You did it.' })).toBeVisible(); await expect(page.locator('main')).toContainText(TITLE);
  await page.reload(); await expect(page.locator('main')).toContainText(TITLE); await expect(page.locator('main')).toContainText(/Reached on \d{4}-\d\d-\d\d/); await clean(page);

  await page.goto('/better-man/plans'); await expect(page.getByRole('heading', { name: 'Reached', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Active', exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Paused', exact: true })).toHaveCount(0); await clean(page);
  await page.goto('/goals'); await expect(page.locator('main')).toContainText('· reached');

  await page.goBack(); await page.getByRole('link', { name: new RegExp(TITLE) }).click(); await expect(page.locator('main')).toContainText('You reached this goal on');
  await expect(page.getByRole('button', { name: 'I reached this goal' })).toHaveCount(0);
  const at = page.url().match(/plans\/(\d+)/)![1];
  await page.goto(`/better-man/plans/done?plan=${at}`); await page.getByRole('button', { name: 'Share it as a win' }).click(); await page.waitForURL('**/wins/new');
  await expect(page.locator('textarea')).toHaveValue(TITLE); expect(sent.some((b) => b.includes('Walk with my son')), 'nothing is posted by itself').toBe(false);

  await page.goto(`/better-man/plans/${at}`); await page.getByRole('button', { name: 'Pick it up again' }).click(); await expect(page.getByRole('button', { name: 'I reached this goal' })).toBeVisible();
  await page.goto('/better-man/plans'); await expect(page.getByRole('heading', { name: 'Active', exact: true })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Reached', exact: true })).toHaveCount(0);
});

test('opened with no goal reached, the page says how, and never "You did it."', async ({ page }) => {
  await page.goto('/better-man/plans/done?plan=999'); await expect(page.getByRole('heading', { name: 'Reached a goal?' })).toBeVisible();
  await expect(page.getByText('You did it.')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Share it as a win' })).toHaveCount(0); await clean(page);
});
