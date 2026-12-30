import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { goTrulyOffline, appSaved } from './offline';

/** L1101 (N4, X-31): a man who set a PIN is asked for it, nothing of his shows before it, and help is never behind it. */
const PIN = '4826', LOCKED = '#locked';
async function setPin(page: Page) {
  await page.goto('/lock/pin');
  await page.getByLabel('New PIN (4 to 6 digits)').fill(PIN);
  await page.getByLabel('Enter PIN again').fill(PIN);
  await page.getByRole('button', { name: 'Save PIN on this phone' }).click();
  await expect(page.locator('main')).toContainText('Your PIN is on');
}
const unlock = async (page: Page, pin = PIN) => { await page.getByLabel('PIN (4 to 6 digits)', { exact: true }).fill(pin); await page.getByRole('button', { name: 'Unlock MCSA' }).click(); };
/** a new visit on the same phone: the browser forgets what belongs to one visit */
const nextVisit = async (page: Page, url: string) => { await page.evaluate(() => sessionStorage.clear()); await page.goto(url); };

test('no signal: the PIN is still asked for, and opens', async ({ page, context, browserName }) => {
  await setPin(page);
  await page.goto('/goals'); await page.evaluate(() => navigator.serviceWorker.ready.then(() => {})); await appSaved(page);
  await page.goto('/goals'); await page.waitForLoadState('networkidle');
  await page.evaluate(() => sessionStorage.clear());
  await goTrulyOffline(context, page, browserName);
  await page.goto('/goals');
  await unlock(page);
  await expect(page.locator(LOCKED)).toHaveCount(0); await expect(page.locator('main').first()).toBeVisible();
});
