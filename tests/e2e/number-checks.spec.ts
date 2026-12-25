import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticExpert, submitForm } from './targets';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import cfg from '../../config/number-checks.v0.json' with { type: 'json' };

/** AD-08, AD-09, PR-19 at 320 px, axe clean. The form is opened but never sent: a check, once saved, can't be removed. */
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}

test('an admin sees every line and whether a person has checked it, and can open the form', async ({ page }) => {
  test.skip(!(await signInAsDemoModerator(page, { fresh: true })), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin/numbers');
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'AD-08');
  for (const l of crisisLines) await expect(page.locator('li').filter({ has: page.getByRole('heading', { name: l.name, exact: true }) })).toContainText(l.number);
  await fits(page, 'AD-08');
  expect(cfg.recordBy, 'as shipped').toEqual(['admin']);
  await expect(page.getByText('Recording is switched off')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Record a check/ })).toHaveCount(crisisLines.length);
  await page.goto('/admin/numbers/check?line=0');
  await expect(page.getByRole('button', { name: 'Save this check' })).toBeVisible();
  await fits(page, 'AD-09');
  const csv = await page.request.get('/admin/numbers/log');
  expect(csv.headers()['content-type']).toContain('text/csv');
  expect(await csv.text()).toContain('"line","how","result"');
  await page.goto('/admin/practice');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Practice shifts');
  await fits(page, 'practice list');
  expect((await page.goto('/admin/numbers/check?line=99'))!.status()).toBe(404);
});

test('a practice shift runs from start to end, and only how far he got is kept', async ({ page }) => {
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/expert');
  await page.getByRole('link', { name: 'Practice shift: made-up requests' }).click();
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.url()} ${r.postData()}`); });
  for (let i = 1; i <= 7; i++) {
    await expect(page.getByText(`Step ${i} of 7`)).toBeVisible();
    await expect(page.getByText('PRACTICE: not a real person.')).toBeVisible();
    await fits(page, `PR-19 step ${i}`);
    const box = page.locator('#try');
    if (await box.count()) await box.fill('synthetic words');
    if (i < 7) await submitForm(page, page.locator('main form button'));
    expect(page.url(), 'what he typed goes nowhere').not.toContain('synthetic');
  }
  expect(sent).toHaveLength(6);
  expect(sent.join(' '), 'what he typed is in none of them').not.toContain('synthetic');
  await expect(page.getByText('This practice is in your record.')).toBeVisible();
  await page.getByRole('link', { name: 'Start again' }).click();
  await expect(page.locator('li').filter({ hasText: ': finished' }).first()).toBeVisible();
  await fits(page, 'PR-19 with a record');
});
