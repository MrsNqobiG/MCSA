import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';
import cfg from '../../config/expert-demo.v0.json' with { type: 'json' };

/** G61: PR-20, PR-25 and PR-50. Demos, but only a verified professional may open them. */
test.use({ viewport: { width: 320, height: 640 } });
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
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

test('G62: every other demo opens, waits until it is filled in, and says nothing happened', async ({ page }) => {
  test.setTimeout(240_000);
  expect((await page.goto('/expert/demo/pause'))?.status(), 'signed out').toBe(403);
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/expert/sessions');
  await page.getByText('More pages to try (demos)').click();
  await page.getByRole('link', { name: 'Pause or step back' }).click();
  await shell(page, 'PR-45');
  await page.getByRole('link', { name: 'Hand over your open work' }).click();
  await expect(page.locator('main[data-screen-code="PR-46"]')).toBeVisible();
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname); });
  type P = { code: string; blocks: { h: string; choices?: string[]; field?: string }[]; act?: string; after?: string };
  for (const [slug, p] of Object.entries(cfg.pages as Record<string, P>)) {
    await page.goto(`/expert/demo/${slug}`);
    await shell(page, p.code);
    if (!p.act) continue;
    const act = page.getByRole('button', { name: p.act, exact: true });
    const asks = p.blocks.filter((b) => b.choices || b.field);
    if (asks.length) await expect(act, slug).toBeDisabled();
    for (const b of asks) {
      if (b.choices) await page.getByLabel(b.choices[0], { exact: true }).check();
      if (b.field) await page.getByLabel(b.field, { exact: true }).fill('Example');
    }
    await act.click();
    await expect(page.locator('main > [role="status"]'), slug).toHaveText(p.after as string);
  }
  expect(writes, 'something left the phone').toEqual([]);
});
