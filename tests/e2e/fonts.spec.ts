import { test, expect, type Page } from '@playwright/test';

/**
 * L182 — the website's typefaces render on themed screens, and never on help, crisis or the heavy-day card
 * (CLAUDE.md §2; operator 6 Nov and 9 Nov). Read from the browser's computed style, after the fonts have loaded.
 */
const family = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).fontFamily.replace(/"/g, '')); // Firefox and WebKit print the names without quotes
const SYSTEM = /^system-ui/;

test('Home: DM Sans body, Cormorant Garamond title, and the font files really load from the app', async ({ page }) => {
  const fonts: string[] = [];
  page.on('response', (r) => { if (r.request().resourceType() === 'font' || r.url().includes('/fonts/')) fonts.push(`${r.status()} ${r.url()}`); });
  await page.goto('/?screen=home');
  await page.evaluate(() => document.fonts.ready);
  expect(await family(page, '.phone')).toMatch(/^DM Sans,/);
  expect(await page.evaluate(() => document.fonts.check('16px "DM Sans"'))).toBe(true);
  await page.goto('/?screen=role');
  await page.evaluate(() => document.fonts.ready);
  expect(await family(page, '[data-screen-label="A1 Role fork"] [role="heading"][aria-level="1"]')).toMatch(/^Cormorant Garamond,/);
  expect(await page.evaluate(() => document.fonts.check('28px "Cormorant Garamond"'))).toBe(true);
  // 304 = the browser asked whether the font it holds has changed, and it has not: the built server answers so, vite preview does not. That is fine
  // only beside the whole file, so each typeface must have come whole (200) at least once. The full address counts: a font from another host is not ours.
  const own = new URL(page.url()).origin + '/fonts/';
  for (const face of ['dm-sans', 'cormorant-garamond']) expect(fonts.some((f) => f.startsWith(`200 ${own}${face}`)), `${face} came whole from the app: ${fonts.join(', ') || 'no font was asked for'}`).toBe(true);
  for (const f of fonts) expect(f.startsWith(`200 ${own}`) || f.startsWith(`304 ${own}`), `served by the app: ${f}`).toBe(true);
});

test('help (A8) and crisis (A7) keep the phone\'s own fonts, headings included', async ({ page }) => {
  for (const screen of ['help', 'crisis']) {
    await page.goto(`/?screen=${screen}`);
    expect(await family(page, '.phone'), screen).toMatch(SYSTEM);
    const heads = page.locator('.phone [role="heading"]');
    for (let i = 0; i < (await heads.count()); i++) expect(await heads.nth(i).evaluate((el) => getComputedStyle(el).fontFamily), screen).toMatch(SYSTEM);
  }
});

test('the heavy-day card in the composer keeps the phone\'s own fonts while the composer is themed', async ({ page }) => {
  await page.goto('/?screen=composer');
  await page.locator('textarea').first().fill("I'm tired of everything");
  const card = page.locator('[data-screen-label="A5 Composer + routing"] [data-plain]');
  await expect(card).toContainText('Heavy day?');
  expect(await card.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(SYSTEM);
  expect(await card.locator('button').first().evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(SYSTEM);
  expect(await family(page, '.phone')).toMatch(/^DM Sans,/);
});
