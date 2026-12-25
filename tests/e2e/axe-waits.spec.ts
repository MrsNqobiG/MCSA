import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

/** L779: a colour scan reads the screen as it stands, never half-way through a fade (tests/e2e/axe-in-page.ts). */
const FADING = '<!doctype html><html lang="en"><title>t</title><style>body{background:#fff}main{color:#222;animation:in 1.2s linear}@keyframes in{from{opacity:.1}to{opacity:1}}</style><main><h1>Words that fade in</h1></main></html>';
const ids = async (b: AxeBuilder) => (await b.withRules(['color-contrast']).analyze()).violations.map((v) => v.id);

test('a scan asked for in the middle of a fade waits for its end', async ({ page }) => {
  await page.setContent(FADING);
  expect(await ids(new AxeBuilder({ page }))).toEqual([]);
});

test('words that are really too faint are still found', async ({ page }) => {
  await page.setContent(FADING.replace('#222', '#bbb'));
  expect(await ids(new AxeBuilder({ page }))).toEqual(['color-contrast']);
});
