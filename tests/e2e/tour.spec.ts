import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** ON-30 (L1110): the tour is a small card on the real screens. It never covers help, and needing help ends it. */
test.use({ viewport: { width: 320, height: 700 } });
const strip = (page: Page) => page.locator('.tour-strip'), press = (page: Page, a: string) => strip(page).locator(`[data-action="on30.${a}"]`).click();
const begin = async (page: Page) => { await page.goto('/welcome/tour'); await page.locator('[data-action="on30.start"]').click(); await expect(strip(page)).toHaveAttribute('data-tour-stop', '1', { timeout: 15_000 }); };

test('five stops on the real screens, back and forward, then done', async ({ page }) => {
  await page.goto('/welcome/tour');
  const [a, b] = await Promise.all(['start', 'self'].map((x) => page.locator(`[data-action="on30.${x}"]`).boundingBox()));
  expect([a!.width, a!.height], 'the two choices weigh the same').toEqual([b!.width, b!.height]);
  await begin(page);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  const help = await page.locator('.phone .tab.help').boundingBox(), box = await strip(page).boundingBox();
  expect(help!.y, 'never over Help').toBeGreaterThanOrEqual(box!.y + box!.height);
  expect(await strip(page).evaluate((e) => getComputedStyle(e).backgroundColor), 'the page does not show through it').toMatch(/^rgb\(/);
  expect((await new AxeBuilder({ page }).include('.tour-strip').analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await press(page, 'next'); await expect(strip(page)).toHaveAttribute('data-tour-stop', '2');
  await expect(strip(page).locator('.sr')).toContainText('Your Today card');
  await press(page, 'next'); await press(page, 'next');
  await expect(page).toHaveURL(/\/better-man/); await expect(strip(page)).toHaveAttribute('data-tour-stop', '4', { timeout: 15_000 });
  await press(page, 'next'); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'settings');
  await expect(strip(page)).toHaveAttribute('data-tour-stop', '5', { timeout: 15_000 });
  await press(page, 'back'); await expect(page).toHaveURL(/\/better-man/); await expect(strip(page)).toHaveAttribute('data-tour-stop', '4', { timeout: 15_000 });
  await press(page, 'next'); await expect(strip(page)).toHaveAttribute('data-tour-stop', '5', { timeout: 15_000 });
  await press(page, 'done'); await expect(strip(page)).toHaveCount(0);
  await page.reload(); await page.waitForTimeout(1500); await expect(strip(page)).toHaveCount(0);
});

test('needing help ends it, in the app and by the help page', async ({ page }) => {
  await begin(page);
  await page.locator('.phone .tab.help').click();
  await expect(strip(page)).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('mcsa.tour.v1'))).toBeNull();
  await begin(page);
  await page.goto('/tools'); await page.waitForTimeout(1500); await page.locator('a[href="/help"]').first().click();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.goto('/?screen=home'); await page.waitForTimeout(1500);
  await expect(strip(page)).toHaveCount(0);
});

test('it waits while he looks at something else, and he can carry on or skip', async ({ page }) => {
  await begin(page); await press(page, 'next');
  await page.goto('/tools'); await page.waitForTimeout(1500); await expect(strip(page)).toHaveCount(0);
  await page.goto('/welcome/tour'); await page.locator('[data-action="on30.carryOn"]').click();
  await expect(strip(page)).toHaveAttribute('data-tour-stop', '2', { timeout: 15_000 });
  await press(page, 'skip'); await expect(strip(page)).toHaveCount(0);
});

test('just one stop, with nothing to move on to', async ({ page }) => {
  await page.goto('/welcome/tour'); await page.locator('[data-action="on30.one"]').last().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'settings');
  await expect(strip(page).locator('[data-action="on30.done"]')).toBeVisible({ timeout: 15_000 });
  await expect(strip(page).locator('[data-action="on30.next"], [data-action="on30.back"], [data-action="on30.skip"]')).toHaveCount(0);
});

test('a moderator is shown his desk instead', async ({ page }) => {
  await page.route('**/api/me', (r) => r.fulfill({ json: { signedIn: true, role: 'moderator', handle: 'synthetic_mod' } }));
  await page.goto('/welcome/tour');
  await expect(page.getByRole('link', { name: 'Open moderator desk' })).toBeVisible();
  await expect(page.locator('[data-action="on30.start"]')).toHaveCount(0);
});
