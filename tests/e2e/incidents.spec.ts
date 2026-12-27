import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F237 (N63) — an admin opens a record, adds a step, says if men's data is touched, and closes it with what stops it now. 320 px, light and dark. */
test('from "something is wrong" to closed, on the page itself', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const main = page.locator('main'), clean = async () => {
    await page.waitForLoadState(); // F354
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  };
  await page.goto('/admin'); await page.getByRole('link', { name: /^When something goes wrong/ }).click(); await expect(main).toHaveAttribute('data-state', 'list'); await clean();
  const what = 'synthetic: alerts come late ' + Math.random().toString(36).slice(2, 8);
  await page.getByLabel(/^What is wrong/).fill(what); await page.getByRole('button', { name: 'Open it', exact: true }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(what); await expect(main).toHaveAttribute('data-state', 'open');
  // closing too early is refused, and what was typed is kept
  await page.getByLabel(/^What now stops it/).fill('tests/x.test.ts'); await page.getByRole('button', { name: 'Close it' }).click(); await expect(page.getByRole('alert')).toContainText("Say first if men's data may be touched"); await expect(page.getByLabel(/^What now stops it/)).toHaveValue('tests/x.test.ts');
  await page.getByLabel(/^What was done or found/).fill('synthetic: restarted the queue'); await page.getByRole('button', { name: 'Add this step' }).click(); await expect(page.locator('[data-step="note"]')).toContainText('synthetic: restarted the queue');
  await page.getByRole('button', { name: 'Yes, or maybe' }).click(); await expect(page.locator('[data-touched]')).toHaveText('Maybe'); await expect(main).toContainText('this app sends nothing');
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await clean();
  await page.goto('/admin'); await expect(page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^When something goes wrong \d+ open\./ })).toBeVisible(); await page.goto('/admin/incidents'); await page.getByRole('link', { name: what }).click();
  // it may touch men's data, so it can't close before somebody decides if it was a breach (N64, F240)
  await page.getByLabel(/^What now stops it/).fill('tests/x.test.ts'); await page.getByRole('button', { name: 'Close it' }).click(); await expect(page.getByRole('alert')).toContainText('Decide first if this was a breach');
  await page.getByRole('link', { name: 'Was it a breach?' }).click(); await expect(page.locator('[data-screen-code="N64"]')).toContainText('We have known for less than an hour'); await clean();
  await page.getByLabel(/^What happened, in words/).fill('synthetic: a list was sent to the wrong person'); await page.getByRole('checkbox', { name: 'check-ins, requests for help' }).check(); await page.getByLabel(/^How many men/).fill('about 12'); await page.getByLabel('What we did about it').fill('synthetic: we shut it'); await page.getByLabel('What a man can do now').fill('synthetic: change your passphrase'); await page.getByRole('button', { name: 'Save what was touched' }).click();
  await page.getByLabel('Why', { exact: true }).fill('synthetic: somebody read it'); await page.getByRole('button', { name: 'Write down the decision' }).click(); await expect(page.locator('[data-decision="breach"]')).toContainText('This was a breach.');
  const draft = page.getByLabel(/^For the men\./); await expect(draft).toHaveValue(/synthetic: a list was sent to the wrong person[\s\S]*check-ins, requests for help[\s\S]*help button is open/); await expect(page.getByLabel(/^For the Information Regulator/)).toHaveValue(/about 12/);
  await page.getByLabel('When you told them').first().fill('2020-01-01T10:00'); await page.getByRole('button', { name: 'I told the Regulator' }).click(); await expect(page.getByRole('alert')).toContainText('Pick a time after it began'); await expect(page.locator('[data-told="regulator"]')).toContainText('not told yet');
  for (const [who, b] of [['regulator', 'I told the Regulator'], ['men', 'I told the men']] as const) { await page.getByRole('button', { name: b }).click(); await expect(page.locator(`[data-told="${who}"]`)).toContainText('told, '); }
  // F265: a mistyped time put right; the one before stays on the steps
  const reg = page.locator('[data-told="regulator"]'); await reg.getByText('Put this time right').click(); await clean(); await reg.getByLabel('When you told the Regulator').fill('2020-01-01T10:00'); await reg.getByRole('button', { name: 'Save the right time' }).click(); await expect(page.getByRole('alert')).toContainText('Pick a time after it began'); await expect(reg).not.toContainText('2020');
  await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await clean(); await page.getByRole('link', { name: 'Back to the incident' }).click(); await expect(page.locator('[data-step="men_told"]')).toHaveCount(1);
  await page.getByLabel(/^What now stops it/).fill('tests/x.test.ts'); await page.getByRole('button', { name: 'Close it' }).click(); await expect(main).toHaveAttribute('data-state', 'closed'); await expect(page.locator('[data-step="closed"]')).toContainText('tests/x.test.ts'); await clean();
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), mod = await other.newPage(); if (await signInAsDemoModerator(mod)) expect((await other.request.get('/admin/incidents')).status()).toBe(403); await other.close();
});
