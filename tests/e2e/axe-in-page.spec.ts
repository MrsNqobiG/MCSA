import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// L761: in Firefox the blank tab axe opened to finish a check could hang for the whole test.
test('an accessibility check opens no other tab, and still finds a fault', async ({ page }) => {
  await page.goto('/help');
  let tabs = 0;
  page.context().on('page', () => { tabs++; });
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.evaluate(() => { document.body.append(document.createElement('button')); });
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toContain('button-name');
  expect(tabs).toBe(0);
});
