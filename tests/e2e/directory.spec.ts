import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

/**
 * Block X6 — Tier-2 smoke + axe for the directory read path. The page serves ONLY what the human
 * verification loop published. Whatever that file holds, two things must be true: a callable
 * number appears only on a record whose number was dialled, and the route to help is one tap away.
 */
const directory = JSON.parse(fs.readFileSync(new URL('../../src/lib/generated/directory.json', import.meta.url), 'utf8'));
const records = (directory.records as { status: string; numberState: string; numbers: unknown[] }[]).filter((r) => r.status !== 'dead');

test('directory: renders what was published, states its own state, passes axe, and fits 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/directory');
  await expect(page.getByRole('heading', { level: 1, name: 'Help directory' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');

  if (records.length === 0) await expect(page.getByText('No organisations have been checked yet')).toBeVisible();
  else await expect(page.locator('article.rec')).toHaveCount(records.length);

  // the rule above the routing: callable numbers == numbers a human dialled, never more
  const dialled = records.filter((r) => r.numberState === 'dialled').reduce((a, r) => a + r.numbers.length, 0);
  await expect(page.locator('main a[href^="tel:"], main a[href^="https://wa.me/"]')).toHaveCount(dialled);
  await expect(page.locator('.state.pending')).toHaveCount(records.filter((r) => r.numberState !== 'dialled').length);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('directory works with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/directory');
  await expect(page.getByRole('heading', { level: 1, name: 'Help directory' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'I need help now' })).toBeVisible();
  await ctx.close();
});
