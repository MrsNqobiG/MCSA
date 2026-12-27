import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** L1103 (ON-09, ON-20): the PIN is offered once, in joining or the first time he comes back to Home; never twice, never with a PIN on. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
const bar = (page: Page) => page.locator('[data-notice="pin"]');
const away = (page: Page) => page.evaluate(() => {
  for (const s of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: s, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }
});
const asked = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.pin.offered.v1'));
async function home(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'po_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=home');
  await expect(page.getByRole('region', { name: 'Today' })).toBeVisible();
}

test('ON-20: offered when he comes back to Home, once; "No thanks" is for good', async ({ page }) => {
  await home(page);
  await expect(bar(page)).toHaveCount(0);
  await expect.poll(async () => { await away(page); return bar(page).count(); }).toBe(1);
  await expect(bar(page)).toContainText('Share this phone? Add a PIN so only you open MCSA.');
  expect((await new AxeBuilder({ page }).include('.app-notice').analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.locator('.app-notice').evaluate((e) => getComputedStyle(e).backgroundColor), 'the page does not show through it (L1111)').toMatch(/^rgb\(/);
  await bar(page).getByRole('button', { name: 'No thanks' }).click();
  await away(page); await page.reload(); await expect(page.getByRole('region', { name: 'Today' })).toBeVisible(); await away(page); await page.waitForTimeout(500);
  await expect(bar(page)).toHaveCount(0);
});

test('ON-20: "Set a PIN" opens the PIN page', async ({ page }) => {
  await home(page);
  await expect.poll(async () => { await away(page); return bar(page).count(); }).toBe(1);
  await bar(page).getByRole('link', { name: 'Set a PIN' }).click();
  await expect(page.locator('main[data-screen-code="N4"]')).toBeVisible();
});

test('ON-20: never signed out, never off Home, never where the phone keeps nothing, and then it is not used up', async ({ page }) => {
  await page.goto('/?screen=home'); await away(page); await page.waitForTimeout(500);
  await expect(bar(page)).toHaveCount(0); expect(await asked(page)).toBeNull();
  await home(page);
  await page.goto('/goals'); await away(page); await page.waitForTimeout(500);
  await expect(bar(page)).toHaveCount(0); expect(await asked(page)).toBeNull();
});

test('ON-09: after "Make it work better for me", the PIN is offered in joining; a PIN set there leads on to the tour', async ({ page }) => {
  await page.goto('/welcome/customise');
  await page.getByRole('link', { name: 'Skip' }).click();
  await expect(page.locator('main[data-screen-code="ON-09"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await asked(page)).toBe('1');
  await page.getByRole('link', { name: 'Set a PIN' }).click();
  await page.getByLabel('New PIN (4 to 6 digits)').fill('4826'); await page.getByLabel('Enter PIN again').fill('4826');
  await page.getByRole('button', { name: 'Save PIN on this phone' }).click();
  await page.locator('main').getByRole('link', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/welcome\/tour/);
  await page.goto('/welcome/privacy');
  await expect(page.locator('main')).toContainText('Your PIN is on'); await expect(page.getByRole('link', { name: 'Set a PIN' })).toHaveCount(0);
});

test('ON-09: "Continue" goes on without a PIN, and he is not asked again on Home', async ({ page }) => {
  await page.goto('/welcome/privacy');
  await page.locator('main').getByRole('link', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/welcome\/tour/);
  await home(page); await away(page); await page.waitForTimeout(500);
  await expect(bar(page)).toHaveCount(0);
});
