import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** G45: ON-29 make it work better, recovered from Gemini. G78: main has the real ST-02, MS-09, ST-06 and PF-05, with their own tests. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
test.use({ viewport: { width: 320, height: 640 } });

test('ON-29: each choice applies at once, survives a reload, and nothing is sent', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
  await page.goto('/welcome/ready');
  await page.locator('[data-custom-link]').click();
  await page.getByRole('button', { name: 'Biggest' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
  await expect(page.getByRole('status')).toHaveText('Biggest. Saved on this phone.');
  await shell(page, 'ON-29');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('button', { name: /Keep it calm/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await shell(page, 'ON-29');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: /Battery saver/ }).click();
  await expect(page.getByRole('link', { name: 'Done' })).toHaveAttribute('href', '/welcome/working-towards?from=joining');
  await page.reload();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-access-text', '2');
  await expect(html).toHaveAttribute('data-access-calm', '');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-mode', 'saver');
  await expect(page.getByRole('button', { name: 'Biggest' })).toHaveAttribute('aria-pressed', 'true');
  expect(posts.filter((u) => !u.includes('/api/auth/')), 'a setting left the phone').toEqual([]);
});
