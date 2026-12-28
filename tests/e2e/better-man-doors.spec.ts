import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import tools from '../../config/better-man-tools.v0.json' with { type: 'json' };
import { settled, turn } from './targets';

/** F418: every door on Pros opens its page (BM-40), what the journal page tells him (BM-13), where a tool's evidence comes from (BM-37), "Is this normal?" (BM-39). */
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'fits').toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

test('BM-40: from the tools to Pros, and each of the four doors opens', async ({ page }) => {
  await page.goto('/better-man/tools'); await page.getByRole('link', { name: 'Talk it through with a pro' }).click(); await page.waitForURL('**/better-man/pros'); await clean(page);
  for (const [name, to, code] of [['Find a pro', '/?screen=experts', ''], ['Ask a professional a question', '/ask-expert', ''], ['Book a session', '/?screen=book', ''], ['My bookings', '/bookings', '']] as const) {
    await page.goto('/better-man/pros'); await page.getByRole('link', { name, exact: true }).click();
    await expect(page, name).toHaveURL((u) => u.pathname + u.search === to); await expect(page.getByRole('heading').first(), name + code).toBeVisible(); await expect(page.locator('[data-screen-code="X-15"]')).toHaveCount(0);
  }
});

test('BM-13: he is told who can read his journal, that a professional may need to act, and that it has no PIN', async ({ page }) => {
  await page.goto('/journal'); await page.getByRole('link', { name: 'Who can see my journal?' }).click(); await page.waitForURL('**/better-man/journal/privacy');
  const main = page.getByRole('main');
  for (const words of ['You pick what to send, or say no', 'in serious danger, they may need to act', 'It has no PIN of its own', 'There is no voice typing here', 'Backup: off']) await expect(main).toContainText(words);
  await clean(page); await main.getByRole('link', { name: 'Got it: open my journal' }).click(); await page.waitForURL('**/journal'); await expect(page.getByRole('textbox').first()).toBeVisible();
});

test('BM-37: every tool shows how to do it, how strong its evidence is and its source, and says nobody signed it yet', async ({ page }) => {
  for (const t of tools.tools) {
    await page.goto(`/better-man/tools/${t.id}/evidence`); const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(t.name); for (const words of [t.how, t.evidenceLevel, t.evidenceText, tools.notHelpLine, 'No clinician has signed off']) await expect(main, t.id).toContainText(words);
    for (const s of t.sources) { const a = main.getByRole('link', { name: s.label, exact: true }).first(); await expect(a).toHaveAttribute('href', s.url); await expect(a).toHaveAttribute('rel', 'noopener noreferrer'); }
    if (!t.sources.length) expect(t.evidenceText, `${t.id}: no source, so it says why`).toMatch(/no trial|not checked|common practice|no source/i);
  }
  await clean(page);
});

test('BM-39: each card ends with a professional and a brother, both open, and there is no score', async ({ page }) => {
  await page.goto('/better-man/tools'); await page.getByRole('link', { name: '"Is this normal?"' }).click(); await page.waitForURL('**/is-this-normal');
  const cards = page.locator('main li.panel'); await expect(cards).toHaveCount(tools.isThisNormalCards.length); await expect(page.getByRole('main')).toContainText('No clinician has signed off these cards yet.'); await clean(page);
  for (const c of await cards.all()) { await expect(c.getByRole('link')).toHaveCount(2); expect(await c.innerText()).not.toMatch(/\bscore\b|\/10|out of/i); }
  await cards.first().getByRole('link', { name: 'Talk to a brother' }).click(); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'rooms');
  await page.goto('/better-man/tools/is-this-normal'); await cards.first().getByRole('link', { name: 'Talk it through with a pro' }).click(); await page.waitForURL('**/better-man/pros');
});
