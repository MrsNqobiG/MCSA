import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F302: the admin page says whether a clinical lead is named and whether the setting works. EXPECT_LEAD: the state the server under test was started with (unset = none). */
const SAYS: Record<string, RegExp> = {
  none: /^\s*No clinical lead is named yet\. Urgent requests nobody takes go to the admins\.\s*$/,
  ok: /^\s*A clinical lead is named\. Urgent requests nobody takes go to them and to the admins\..* Who it is stands under "Requests nobody can reach"\.\s*$/,
  broken: /^\s*The clinical lead setting does not work: .* go to the admins only\.\s*$/
};

test('the admin page says who urgent requests go to when nobody takes them, at 320 px and with large text', async ({ page }, info) => {
  test.skip(!process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  test.skip(!(await signInAsSyntheticAdmin(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const state = process.env.EXPECT_LEAD ?? 'none';
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/admin');
  const line = page.locator('[data-clinical-lead]');
  await expect(line).toHaveAttribute('data-clinical-lead', state);
  await expect(line).toHaveText(SAYS[state]);
  for (const size of [1, 2]) {
    await page.evaluate((s) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: s })), size); // the app's own setting
    await page.reload();
    await expect.poll(() => line.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), { message: 'the line grows with it' }).toBe(15 * size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `text x${size}: no sideways scroll`).toBe(true);
    if (process.env.SHOTS) { await line.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/lead-${state}-${size}-${info.project.name}.png` }); }
  }
  expect((await new AxeBuilder({ page }).include('[data-clinical-lead]').analyze()).violations.map((v) => v.id)).toEqual([]);
  // F302: who it is stands on one page, for the admins only; the home page names nobody
  await page.goto('/admin/unreachable'); await expect(page.getByRole('heading', { name: 'Requests nobody can reach' })).toBeVisible();
  const who = page.locator('[data-lead-name]');
  if (state !== 'ok') { await expect(who).toHaveCount(0); return; }
  const handle = (await page.evaluate(async () => (await (await fetch('/api/me')).json()).handle)) as string; // the lead under test is this admin
  await expect(who).toHaveText(`Clinical lead: ${handle}. This names who is alerted. It signs nothing.`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll').toBe(true);
  await page.goto('/admin'); await expect(page.locator('main')).not.toContainText(handle);
});
