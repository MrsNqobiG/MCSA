import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { BASE } from './base';

/**
 * Operator language addendum v1.3 — five languages, no silent fallback, no invented words.
 * Expectations are read from the generated language data, so the test follows whatever the
 * operator supplies instead of hard-coding which languages happen to be incomplete today.
 */
const data = JSON.parse(fs.readFileSync('src/lib/generated/i18n.data.json', 'utf8'));
const SUFFIX = ' · EN';

test('the switcher lists the five languages in the operator\'s order; incomplete ones say so in the pill', async ({ page }) => {
  await page.goto('/');
  const pills = page.locator('[data-action="l.pick"]');
  await expect(pills).toHaveCount(5);
  const labels = (await pills.allInnerTexts()).map((s) => s.trim());
  expect(labels.map((l) => l.replace(SUFFIX, ''))).toEqual(['EN', 'isiZulu', 'isiXhosa', 'Setswana', 'Afrikaans']);
  for (const { id } of data.locales) {
    const label = labels.find((l) => l.startsWith(id))!;
    expect(label.endsWith(SUFFIX), `${id}: pill must${data.incomplete.includes(id) ? '' : ' NOT'} be marked incomplete`).toBe(data.incomplete.includes(id));
  }
});

test('an incomplete language shows ENGLISH for what it lacks — and never invented words', async ({ page }) => {
  await page.goto('/');
  const landing = page.locator('[data-screen-label="A0 Landing"]');
  for (const id of data.incomplete as string[]) {
    await page.locator('[data-action="l.pick"]', { hasText: id }).click();
    // the landing shows four of the five switchable strings (`help` lives on the help screen)
    for (const k of ['headline', 'tag', 'enter', 'need']) {
      const s = data.strings[id]?.[k];
      await expect(landing).toContainText(s ? s.display : data.strings.EN[k].value);
    }
  }
});

test('unreviewed CRISIS words carry the marker in the app, and the card explains it', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-action="l.pick"]', { hasText: 'isiZulu' }).click();
  const zu = data.strings.isiZulu.need;
  await expect(page.locator('[data-action="goHelp"]').first()).toHaveText(zu.display);
  if (zu.review !== 'REVIEWED') expect(zu.display.endsWith(data.unreviewedMark)).toBe(true);

  await page.goto('/help');
  for (const { id } of data.locales) {
    const help = data.strings[id]?.help;
    if (id !== 'EN' && help) await expect(page.locator('p.alt')).toContainText(help.display);
  }
  await expect(page.locator('p.note')).toContainText(data.unreviewedFootnote);
  expect(await page.locator('script').count()).toBe(0); // still zero-JS
});

test('short phone (360×640): the landing scrolls, so the language pills are reachable', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, baseURL: BASE });
  const page = await ctx.newPage();
  await page.goto('/');
  const last = page.locator('[data-action="l.pick"]').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await last.click();
  await ctx.close();
});
