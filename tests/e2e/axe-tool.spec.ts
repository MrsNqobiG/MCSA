import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';

/** G76: the axe check opens no page of its own (it hung there in Firefox on CI), and still finds what it should. */
const FAINT = '<!doctype html><html lang="en"><title>t</title><main><h1>Words</h1><p style="color:#ccc;background:#fff">Too faint to read</p></main>';

test('G76: a page with no frames is checked in place, and its faults are found', async ({ page, context }) => {
  await page.setContent(FAINT);
  let opened = 0;
  context.on('page', () => opened++);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual(['color-contrast']);
  expect(axe.passes.length, 'the other rules ran too').toBeGreaterThan(5);
  expect(opened, 'axe opened a page of its own').toBe(0);
});

test('G76: a fault inside a frame is still found', async ({ page }) => {
  await page.setContent(`<!doctype html><html lang="en"><title>t</title><main><h1>Words</h1><iframe title="f" srcdoc='${FAINT}'></iframe></main>`);
  await expect(page.frameLocator('iframe').getByText('Too faint to read')).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toContain('color-contrast');
});
