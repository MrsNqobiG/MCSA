import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, fadesDone } from './targets';

/** G61: PR-20, PR-25 and PR-50. Demos, but only a verified professional may open them. */
test.use({ viewport: { width: 320, height: 640 } });
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  await fadesDone(page);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

test('signed out, none of the three opens', async ({ page }) => {
  for (const r of ['prepare', 'questions', 'task']) expect((await page.goto(`/expert/${r}`))?.status(), r).toBe(403);
});

test('a professional reaches all three from his sessions; nothing is sent and each page says so', async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const writes: string[] = [];
  const from = async (link: string) => { await page.goto('/expert/sessions'); await page.getByRole('link', { name: link }).click(); };

  await from('Questions for you');
  await expect(page.locator('main .lede')).toContainText("Men can't send questions yet");
  await expect(page.locator('main button')).toHaveCount(0);
  await expect(page.locator('main li').first()).toContainText('Overdue'); // the most urgent first
  await shell(page, 'PR-20');

  await from('Offer a task');
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname); });
  const send = page.getByRole('button', { name: 'Try sending it' });
  await expect(send).toBeDisabled();
  await page.getByLabel(/One small step/).fill('Take a short walk');
  await expect(page.getByRole('region', { name: 'What he will see' })).toContainText('Take a short walk');
  await send.click();
  await expect(page.locator('main > [role="status"]')).toContainText('nothing was sent');
  await shell(page, 'PR-50');

  await from('Before you start a session');
  const next = page.getByRole('button', { name: 'Next' });
  await expect(next).toBeDisabled(); // a check cannot be passed over
  await page.getByLabel('He agrees').check();
  await shell(page, 'PR-25');
  await next.click();
  await expect(page.getByRole('heading', { name: 'Do you know who he is?' })).toBeFocused();
  await expect(next).toBeDisabled();
  await page.getByLabel('I checked who he is').check();
  await next.click();
  await page.getByLabel('Town or area').fill('   ');
  await expect(next).toBeDisabled(); // spaces are not a place
  await page.getByLabel('Town or area').fill('Exampletown');
  await next.click();
  await page.getByLabel('What you agreed').fill('Example plan');
  await next.click();
  await expect(page.locator('main section [role="status"]')).toContainText('no session has started and nothing was recorded');
  await page.getByRole('button', { name: 'Go back a step' }).click();
  await expect(page.getByLabel('What you agreed')).toHaveValue('Example plan');
  expect(writes, 'something left the phone').toEqual([]);
});
