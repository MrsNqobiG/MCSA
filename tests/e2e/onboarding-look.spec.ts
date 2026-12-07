import { test, expect } from '@playwright/test';

/**
 * U5 (UI audit 6 Dec, gap 6): A1 Role fork puts the greeting and both choices where a thumb reaches, not in the top half
 * with the bottom half empty; each choice says it is a button (a chevron). A3 Describe your avatar is in the website
 * look, and its demo line is information (an info mark, no dashed warning box), its words unchanged.
 */
test('A1: both choices sit in the lower part of a tall phone, each a 48px+ button with a chevron', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/?screen=role');
  const screen = page.locator('[data-screen-label="A1 Role fork"]');
  const member = screen.locator('[data-action="goPopiaMember"]');
  const pro = screen.locator('[data-action="goPopiaPro"]');
  const m = (await member.boundingBox())!, p = (await pro.boundingBox())!;
  expect(m.y).toBeGreaterThan(760 * 0.4); // not crowded into the top
  expect(p.y + p.height).toBeLessThanOrEqual(760); // and not pushed off the bottom
  for (const b of [m, p]) expect(b.height).toBeGreaterThanOrEqual(48);
  await expect(member.locator('.chev svg')).toHaveCount(1);
  await expect(pro.locator('.chev svg')).toHaveCount(1);
});

test('A1 on a short phone: the space collapses and both choices are reachable without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?screen=role');
  const screen = page.locator('[data-screen-label="A1 Role fork"]');
  await screen.locator('[data-action="goPopiaPro"]').scrollIntoViewIfNeeded();
  await expect(screen.locator('[data-action="goPopiaPro"]')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('A3: the panel is in the website look and its demo line reads as information, words unchanged', async ({ page }) => {
  await page.goto('/?screen=avatar');
  const panel = page.locator('[data-host-screen="describe"]');
  await expect(panel.locator('h1')).toHaveCSS('font-family', /Cormorant/);
  const note = panel.locator('.note');
  await expect(note).toHaveText('Demo: these are pre-made pictures, not made for you yet. What you type stays on this phone.');
  await expect(note).toHaveCSS('border-top-style', 'none');
  await expect(note.locator('svg')).toHaveCount(1);
  await expect(panel.locator('button.primary')).toHaveCSS('min-height', '54px');
});

for (const screen of ['role', 'avatar']) {
  test(`${screen}: HELP is on top and one tap takes him to the help screen`, async ({ page }) => {
    await page.goto(`/?screen=${screen}`);
    const help = page.locator('button.help-badge[data-action="goHelp"]');
    await help.click({ trial: true }); // fails if anything covers it
    await help.click();
    await expect(page.locator('[data-screen-label="A8 Help"]')).toBeVisible();
  });
}

test('A3 with nothing matched: the line under the choices is a readable sentence, not an all-caps label', async ({ page }) => {
  await page.goto('/?screen=avatar');
  await page.fill('#describe-text', 'zzqx');
  await page.locator('[data-host-screen="describe"] button[type=submit]').click();
  const legend = page.locator('[data-host-screen="describe"] legend');
  await expect(legend).toHaveText(/^Nothing matched those words\./);
  await expect(legend).toHaveCSS('text-transform', 'none');
});
