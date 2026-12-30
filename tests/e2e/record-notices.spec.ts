import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F356 (PR-42): what he was told, and when he read it, on his own record. A professional has two notices. 320 px. */
test('a professional reads a notice, and his record says when', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const row = (name: string) => page.locator('[data-notices] li').filter({ hasText: name }), clean = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  };
  await page.goto('/staff/record'); await expect(row('The notice for professionals')).toContainText('You read it on'); await expect(row('What is written down about you')).toContainText("You haven't read it yet."); await clean();
  await row('What is written down about you').getByRole('link').click(); await expect(page.locator('h1')).toBeVisible(); await submitForm(page, page.locator('main form button').first());
  await page.goto('/staff/record'); await expect(row('What is written down about you')).toContainText('You read it on'); await expect(row('What is written down about you')).not.toContainText('changed'); await clean();
});
