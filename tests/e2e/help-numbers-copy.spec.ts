import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * L999: a page of help numbers has several blocks, and each kept its own "Copied". Two numbers could both read "Copied",
 * so a man couldn't tell which one he had. One "Copied" and one status line for the whole page: the last number he tapped.
 */
const copy = JSON.parse(fs.readFileSync(new URL('../../config/help-safety.v0.json', import.meta.url), 'utf8')).hp01 as { copiedLabel: string; copyFailedLabel: string };
/** What the page wrote to the clipboard, and how long each write takes: the same in every browser, with no permission asked. */
const clipboard = (page: Page, waits: (number | 'refused')[] = []) => page.addInitScript((w) => {
  const seen: string[] = []; let n = 0;
  Object.assign(window, { __clip: seen });
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => {
    const wait = w[n++] ?? 0;
    if (wait === 'refused') throw new Error('refused');
    if (wait) await new Promise((r) => setTimeout(r, wait));
    seen.push(t);
  } } });
}, waits);
const saysCopied = (page: Page) => page.locator('button.pn-copy').filter({ hasText: new RegExp(`^\\s*${copy.copiedLabel}\\s*$`) });
const status = (page: Page) => page.locator('.plain-numbers [role="status"]');
const open = async (page: Page, path: string) => { await page.goto(path); await page.waitForLoadState('networkidle'); };

for (const path of ['/help/numbers', '/help/someone-else']) {
  test(`${path}: whatever he copies, in any block, only the last number reads "Copied"`, async ({ page }) => {
    await clipboard(page);
    await open(page, path);
    expect(await page.locator('section.plain-numbers').count(), 'more than one block, or this proves nothing').toBeGreaterThan(1);
    const rows = page.locator('.pn-item'), n = await rows.count();
    for (const i of [...Array(n).keys(), 0]) {
      await rows.nth(i).locator('.pn-copy').click();
      await expect(rows.nth(i).locator('.pn-copy')).toHaveText(copy.copiedLabel);
      await expect(saysCopied(page)).toHaveCount(1);
      await expect(status(page)).toHaveCount(1);
      await expect(status(page)).toContainText((await rows.nth(i).locator('.pn-name').innerText()).trim());
      expect(await page.evaluate(() => (window as unknown as { __clip: string[] }).__clip.at(-1))).toBe((await rows.nth(i).locator('.pn-num').innerText()).trim());
    }
  });
}

test('a slow first copy never takes the word back from the number he tapped after it', async ({ page }) => {
  await clipboard(page, [600, 0]);
  await open(page, '/help/numbers');
  const blocks = page.locator('section.plain-numbers');
  await blocks.nth(0).locator('.pn-copy').first().click();
  const second = blocks.nth(1).locator('.pn-copy').first();
  await second.click();
  await expect(second).toHaveText(copy.copiedLabel);
  await page.waitForTimeout(900); // the first one's answer has come by now
  await expect(second).toHaveText(copy.copiedLabel);
  await expect(saysCopied(page)).toHaveCount(1);
});

test('a copy that is refused after one that worked: nothing reads "Copied", and he is told once', async ({ page }) => {
  await clipboard(page, [0, 'refused']);
  await open(page, '/help/numbers');
  const blocks = page.locator('section.plain-numbers');
  await blocks.nth(0).locator('.pn-copy').first().click();
  await expect(saysCopied(page)).toHaveCount(1);
  await blocks.nth(1).locator('.pn-copy').first().click();
  await expect(status(page)).toHaveText(copy.copyFailedLabel);
  await expect(saysCopied(page)).toHaveCount(0);
});

test('he goes to the other help page: nothing there says "Copied" yet', async ({ page }) => {
  await clipboard(page);
  await open(page, '/help/numbers');
  await page.locator('.pn-copy').first().click();
  await expect(saysCopied(page)).toHaveCount(1);
  await page.locator('nav.foot a[href="/help/someone-else"]').click();
  await expect(page).toHaveURL(/someone-else/);
  await expect(page.locator('.pn-copy').first()).toBeVisible();
  await expect(saysCopied(page)).toHaveCount(0);
  await expect(status(page)).toHaveCount(0);
});
