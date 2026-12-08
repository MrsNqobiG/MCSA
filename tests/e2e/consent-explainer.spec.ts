import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * U12 (operator 8 Dec: "plain explainer with an expansion option in a button leading to the full notice"): A2b's
 * "What each one means" opens, on the screen, each switch in its own words with its state, and a button that shows the
 * full notice exactly as A2 shows it. The help pathway line and the switches are untouched.
 */
test('A2b: What each one means explains each switch in its own words, and the full notice is one button away', async ({ page }) => {
  await page.goto('/?screen=popia');
  const a2 = page.locator('[data-screen-label^="A2 "]');
  await a2.waitFor();
  const a2Text = (await a2.innerText()).replace(/\s+/g, ' ');

  await page.goto('/?screen=consent');
  const a2b = page.locator('[data-screen-label="A2b Your data, your call"]');
  const link = a2b.locator('[data-action="consentExplain"]');
  await expect(link).toHaveAccessibleName('What each one means');
  await expect(link).toHaveAttribute('aria-expanded', 'false');
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  const box = a2b.locator('#a2b-explain');
  await expect(box).toBeHidden();
  await link.click();
  await expect(link).toHaveAttribute('aria-expanded', 'true');
  await expect(box).toBeVisible();
  await expect(box.getByRole('heading', { name: 'What each one means' })).toBeFocused();

  // each switch: its own title and line, and its state in a word that follows the switch
  const rows = a2b.locator('[data-action="c.toggle"]');
  const n = await rows.count();
  expect(n).toBe(4);
  const items = box.locator('dl .item');
  await expect(items).toHaveCount(4);
  for (let i = 0; i < n; i++) {
    const title = (await rows.nth(i).locator('b').innerText()).trim();
    const sub = (await rows.nth(i).locator('small').innerText()).trim();
    await expect(items.nth(i).locator('dt')).toContainText(title);
    await expect(items.nth(i).locator('dd')).toHaveText(sub);
  }
  const was = await rows.first().getAttribute('aria-checked');
  await rows.first().click();
  await expect(items.first().locator('.now')).toHaveText(was === 'true' ? 'Off' : 'On');

  // the full notice: hidden until asked, then the A2 notice word for word
  const more = box.locator('[data-action="consentNotice"]');
  await expect(more).toHaveText('Read the full notice');
  await expect(box.locator('#a2b-notice')).toBeHidden();
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(more).toHaveText('Hide the full notice');
  const paras = box.locator('#a2b-notice p, #a2b-notice h3');
  const k = await paras.count();
  expect(k).toBeGreaterThan(4);
  for (let i = 0; i < k; i++) expect(a2Text).toContain((await paras.nth(i).innerText()).replace(/\s+/g, ' ').trim());

  // the help pathway line is still there, word for word
  await expect(a2b).toContainText('Turning everything off never closes the help pathway.');
});

test('A2b: axe passes and nothing overflows at 320 px with the explainer and the full notice open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?screen=consent');
  const a2b = page.locator('[data-screen-label="A2b Your data, your call"]');
  await a2b.locator('[data-action="consentExplain"]').click();
  await a2b.locator('[data-action="consentNotice"]').click();
  await expect(a2b.locator('#a2b-notice')).toBeVisible();
  const axe = await new AxeBuilder({ page }).include('[data-screen-label="A2b Your data, your call"]').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 320)).toBe(true);
});
