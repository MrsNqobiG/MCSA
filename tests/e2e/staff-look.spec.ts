import { test, expect } from '@playwright/test';

/**
 * U6a (UI audit 6 Dec, gap 7): E4's on-call switch is in the look's own colours and says its state in a dot, a word and
 * aria-pressed (never colour alone, never a black block beside brown buttons). D2's rally choices each fit on one line.
 */
test('E4: on call says its state in words and aria-pressed, and flips both together', async ({ page }) => {
  await page.goto('/?screen=expert');
  const sw = page.locator('[data-action="toggleOnCall"]');
  await expect(sw).toHaveAttribute('aria-pressed', 'true');
  await expect(sw).toHaveText('On call');
  await expect(sw.locator('.pip')).toHaveCount(1);
  await expect(sw).not.toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-pressed', 'false');
  await expect(sw).toHaveText('Off');
});

test('D2 at 375px: each rally choice is one line, full width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/?screen=mod');
  for (const a of ['rq.approve', 'rq.decline']) {
    const b = page.locator(`[data-action="${a}"]`);
    const box = (await b.boundingBox())!;
    const lines = await b.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; });
    expect(lines, `${a} wraps`).toBe(1);
    expect(box.width).toBeGreaterThan(250);
  }
});
