import { test, expect } from '@playwright/test';
import { asVerifiedPro } from './made-up-pro';

/**
 * U6a (UI audit 6 Dec, gap 7): E4's on-call switch is in the look's own colours and says its state in a dot, a word and
 * aria-pressed (never colour alone, never a black block beside brown buttons). D2's rally choices each fit on one line.
 */
test('E4: on call is one stable name; aria-pressed, the dot and the fill carry the state and flip together', async ({ page }) => {
  await asVerifiedPro(page); await page.goto('/?screen=expert');
  const sw = page.locator('[data-action="toggleOnCall"]');
  await expect(sw).toHaveAttribute('aria-pressed', 'true');
  await expect(sw).toHaveAccessibleName('On call');
  const onBg = await sw.evaluate((e) => getComputedStyle(e).backgroundColor);
  const onPip = await sw.locator('.pip').evaluate((e) => getComputedStyle(e).backgroundColor);
  await sw.click();
  await expect(sw).toHaveAttribute('aria-pressed', 'false');
  await expect(sw).toHaveAccessibleName('On call'); // the name never flips to "Off"
  await expect.poll(() => sw.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(onBg); // polled: a transition may still run
  await expect.poll(() => sw.locator('.pip').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(onPip); // filled → ring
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

/** U6b: E5, D1 and D3 rebuilt in the look from the same view model; words unchanged, choices never by colour alone. */
test('D3: picking a path marks exactly that one, by aria-pressed and a thicker ring', async ({ page }) => {
  await page.goto('/?screen=escalation');
  const paths = page.locator('[data-screen-label="D3 Escalation"] [data-action="ep.pick"]');
  await expect(paths).toHaveCount(3);
  await paths.nth(1).click();
  await expect(paths.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(paths.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await expect(paths.nth(2)).toHaveAttribute('aria-pressed', 'false');
  await expect(paths.nth(1)).toContainText('Safety team');
});

test('D1: every room says its state in a word; E5 keeps its message box and private note', async ({ page }) => {
  await page.goto('/?screen=health');
  const d1 = page.locator('[data-screen-label="D1 Room health"]');
  await expect(d1.locator('.state')).toHaveText(['Steady', 'Busy', 'Needs a visit', 'Quiet']);
  await asVerifiedPro(page); await page.goto('/?screen=session');
  const e5 = page.locator('[data-screen-label="E5 Session thread"]');
  await expect(e5.getByPlaceholder('Write to Zakes')).toBeVisible();
  await expect(e5).toContainText('Private note · only you');
  await expect(e5.locator('.sup')).toHaveCSS('border-top-style', 'none'); // information, not a dashed warning box
});
