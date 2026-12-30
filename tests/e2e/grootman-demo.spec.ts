import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** G59: the grootman demo pages. Each button answers honestly, and nothing he types leaves the page. */
test.use({ viewport: { width: 320, height: 640 } });
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
/** every request the page makes after it has loaded that is not a plain read */
function writes(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') seen.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  return seen;
}

test('GM-01, GM-02, GM-04: the application needs an answer to each question, then says nothing was sent', async ({ page }) => {
  await page.goto('/grootman/become');
  const go = page.getByRole('button', { name: 'Try the application' });
  await expect(go).toBeDisabled();
  await page.getByLabel('Skills and purpose').check();
  await page.getByLabel('Setswana').check();
  await expect(go).toBeDisabled();
  await page.getByLabel('Why do you want to do this?').fill('Someone did it for me.');
  await shell(page, 'GM-01');
  const sent = writes(page);
  await go.click();
  await expect(page.getByRole('status')).toContainText('nothing was sent');
  await shell(page, 'GM-01');
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Back to the form' }).click();
  await expect(page.getByLabel('Skills and purpose')).toBeChecked(); // his answers are still there
});

test('N54, GM-08, GM-27: the rules, the lessons still to write, and a check nobody marks yet', async ({ page }) => {
  await page.goto('/grootman/training');
  await expect(page.getByText('You never handle a crisis alone.')).toBeVisible();
  await page.getByLabel(/misses two check-ins/).fill('Ask him how he is.');
  await shell(page, 'N54');
  await page.getByRole('button', { name: 'Try the check' }).click();
  await expect(page.getByRole('status')).toContainText('nobody will read your answer');
});

