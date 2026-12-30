import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F249 (PR-38) — a professional pastes a made-up paper and keeps its outline as a draft; without the rights nothing is saved. 320 px. */
test('a paper becomes a lesson draft, only with the rights to it', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' }); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async () => { await page.waitForLoadState(); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  await page.goto('/expert/lessons'); await page.getByRole('link', { name: 'Start from a paper you wrote' }).click(); await clean();
  await page.locator('[name="paper"]').fill('1. How fathers listen\nFathers wait, then answer. Fathers stay.\n\n2. What helps\nFathers need time.\n\nReferences\nNobody.'); await page.getByRole('button', { name: 'Find the headings' }).click(); await expect(page.getByRole('status')).toContainText('Found 2 headings'); await expect(page.locator('main')).toContainText('It may fit: Fatherhood'); await clean();
  const body = page.locator('[name="body"]'); await expect(body).toHaveValue('How fathers listen\n\nWhat helps'); await page.locator('[name="title"]').fill('Fathers who listen'); await page.locator('[name="sources"]').fill('A made-up paper for this test, 2020'); const save = page.getByRole('button', { name: 'Save as a draft' });
  await save.click(); await expect(page.getByRole('alert')).toContainText('Nothing was saved'); await expect(body).toHaveValue('How fathers listen\n\nWhat helps'); await expect(page.locator('[name="title"]')).toHaveValue('Fathers who listen');
  await page.getByRole('checkbox', { name: /I hold the rights/ }).check(); await save.click(); await expect(page.getByRole('status')).toContainText('Saved. Only you see it.'); await page.reload(); await expect(body).toHaveValue('How fathers listen\n\nWhat helps'); await expect(page.locator('[name="sources"]')).toHaveValue('A made-up paper for this test, 2020'); await expect(page.locator('[data-state="draft"]')).toHaveCount(1);
});
