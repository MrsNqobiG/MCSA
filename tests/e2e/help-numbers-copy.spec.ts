import { test, expect } from '@playwright/test';
import fs from 'node:fs';

/**
 * F-06 (review/findings-crisis.md, crisis tester 19 Dec): on /help/numbers (HP-01) each of the three number groups kept
 * its own "Copied" state and its own role="status" line, so after copying in Talk and then in Text, two buttons read
 * "Copied" and two or three status lines stood at once — a man could not tell which number was on his clipboard.
 * Now one copy state is shared by every block on the page: exactly one button reads "Copied" (the last one tapped) and
 * exactly one status line names that line.
 */
const copy = JSON.parse(fs.readFileSync(new URL('../../config/help-safety.v0.json', import.meta.url), 'utf8')).hp01 as { copiedLabel: string };

test('HP-01: after copying in two groups, only the last number reads "Copied" and one status names it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('/help/numbers');
  await page.waitForLoadState('networkidle');
  const blocks = page.locator('main section.plain-numbers');
  expect(await blocks.count()).toBeGreaterThanOrEqual(2);
  const first = blocks.nth(0).locator('button.pn-copy').first();
  const second = blocks.nth(1).locator('button.pn-copy').first();
  const secondName = (await blocks.nth(1).locator('.pn-name').first().innerText()).trim();

  await first.click();
  await expect(first).toHaveText(copy.copiedLabel);
  await second.click();
  await expect(second).toHaveText(copy.copiedLabel);

  await expect(page.locator('main button.pn-copy', { hasText: new RegExp(`^${copy.copiedLabel}$`) })).toHaveCount(1);
  await expect(first).not.toHaveText(copy.copiedLabel);
  const status = page.locator('main .plain-numbers [role="status"]');
  await expect(status).toHaveCount(1);
  await expect(status).toContainText(secondName);
});
