import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** G45: ON-29 make it work better, ST-02 fine-tune, MS-09 read receipts, ST-06 messages and privacy, PF-05 Man Power — recovered from Gemini. */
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
  await expect(page.getByRole('link', { name: 'Done' })).toHaveAttribute('href', '/welcome/tour');
  await page.reload();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-access-text', '2');
  await expect(html).toHaveAttribute('data-access-calm', '');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-mode', 'saver');
  await expect(page.getByRole('button', { name: 'Biggest' })).toHaveAttribute('aria-pressed', 'true');
  expect(posts.filter((u) => !u.includes('/api/auth/')), 'a setting left the phone').toEqual([]);
});

test('ST-02: the switches are the app\'s own, and Reset goes back to the mode', async ({ page }) => {
  await page.goto('/settings/phone-mode');
  await page.locator('[data-fine-link]').click();
  const main = page.locator('main');
  await expect(main).toHaveAttribute('data-mix', 'mode');
  await page.getByRole('switch', { name: 'Sounds' }).click();
  await page.getByRole('switch', { name: 'Calm screen' }).click();
  await expect(main).toHaveAttribute('data-mix', 'custom');
  await expect(page.locator('html')).toHaveAttribute('data-access-calm', '');
  expect(await page.evaluate(() => localStorage.getItem('mcsa.sound.v1'))).toBe('on');
  await page.getByRole('switch', { name: 'Photos' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'offline');
  await shell(page, 'ST-02');
  await page.getByRole('button', { name: 'Reset to Offline-ready' }).click();
  await expect(main).toHaveAttribute('data-mix', 'mode');
  await expect(page.getByRole('switch', { name: 'Sounds' })).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('html')).not.toHaveAttribute('data-access-calm', '');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'offline');
});

test('ST-06 and MS-09: reached from Notifications, say what happens today, and offer no dead switch', async ({ page }) => {
  await page.goto('/settings/notifications');
  await page.locator('[data-mp-link]').click();
  await expect(page.locator('main')).toContainText('He needs at least 2 posts of his own first.');
  await expect(page.getByRole('switch')).toHaveCount(0);
  await shell(page, 'ST-06');
  await page.getByRole('link', { name: 'Read receipts' }).click();
  await expect(page.locator('main')).toContainText("He can't see when you've read his message.");
  await expect(page.getByRole('switch')).toHaveCount(0);
  await shell(page, 'MS-09');
});

test('PF-05: says first that nothing earns it yet, then the planned rules', async ({ page }) => {
  await page.goto('/better-man/man-power/terms');
  await page.locator('[data-how-link]').click();
  await expect(page.locator('main .lede')).toContainText('Man Power is not working yet.');
  await expect(page.locator('main')).toContainText('up to 25 a day');
  await expect(page.locator('main')).not.toContainText(/⟦|Δ/);
  await shell(page, 'PF-05');
});
