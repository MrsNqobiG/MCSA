import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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

test('GM-10: reached from My pros; asks for a theme and a language, never why', async ({ page }) => {
  await page.goto('/profile/pros');
  await page.getByRole('link', { name: 'Ask for a grootman' }).click();
  await page.getByLabel('Money and hustle').check();
  await page.getByLabel('isiZulu').check();
  await expect(page.locator('main textarea, main input[type="text"]')).toHaveCount(0);
  await shell(page, 'GM-10');
  await page.getByRole('button', { name: 'Try the request' }).click();
  await expect(page.getByRole('status')).toContainText('Nobody has your request. You picked Money and hustle and isiZulu.');
});

test('N54, GM-08, GM-27: the rules, the lessons still to write, and a check nobody marks yet', async ({ page }) => {
  await page.goto('/grootman/training');
  await expect(page.getByText('You never handle a crisis alone.')).toBeVisible();
  await page.getByLabel(/misses two check-ins/).fill('Ask him how he is.');
  await shell(page, 'N54');
  await page.getByRole('button', { name: 'Try the check' }).click();
  await expect(page.getByRole('status')).toContainText('nobody will read your answer');
});

test('GM-30, GM-34, GM-35: a break or stepping back changes nothing, and says what would happen', async ({ page }) => {
  await page.goto('/grootman/support');
  await page.getByLabel('Take a break').check();
  await page.getByRole('button', { name: 'See what would happen' }).click();
  await expect(page.getByRole('status')).toContainText('nothing has changed');
  await expect(page.getByRole('status')).toContainText("He's taking a break");
  await page.getByRole('button', { name: 'Go back' }).click();
  await page.getByLabel('Step back for good').check();
  await page.getByRole('button', { name: 'See what would happen' }).click();
  await expect(page.getByRole('status')).toContainText('hand over each man first');
  await shell(page, 'GM-30');
});

test('GM-15, GM-16, GM-28: a made-up crew, how to run a huddle, and no button that pretends', async ({ page }) => {
  await page.goto('/grootman/crews');
  await expect(page.locator('main .lede')).toContainText('This crew is made up.');
  await expect(page.locator('main button')).toHaveCount(0);
  await shell(page, 'GM-15');
});

test('GM-47: he sees exactly what the man would get, and nothing is sent', async ({ page }) => {
  await page.goto('/grootman/tasks');
  await page.getByLabel('Update my CV').check();
  await page.getByLabel(/Add a line/).fill('We can look at it together.');
  await shell(page, 'GM-47');
  const sent = writes(page);
  await page.getByRole('button', { name: "See what he'd get" }).click();
  await expect(page.getByRole('status')).toContainText('nothing was sent');
  await expect(page.getByRole('status')).toContainText('We can look at it together.');
  expect(sent).toEqual([]);
});
