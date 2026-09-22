import { test, expect, type Page } from '@playwright/test';
import { TARGETS } from './targets';

/**
 * E1 (accessibility addendum v3.4): the help route is the first focusable element on every
 * screen, invisible until focused, and the visible HELP badge — now first in the DOM on its
 * seven screens — is still painted on top of everything and overlaps no other control. This is
 * the geometric collision check L13 described but never had as a test.
 */
const BADGE_SCREENS = ['role', 'consent', 'avatar', 'pro3', 'expert', 'health', 'mod'];
const NUMBERS = 'a[href="tel:0800567567"]';
type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

async function badgeCollisions(page: Page) {
  return page.evaluate(() => {
    const badge = document.querySelector('.help-badge') as HTMLElement | null;
    if (!badge) return { missing: true, topmost: false, hits: [] as string[] };
    const b = badge.getBoundingClientRect();
    const box = { x: b.x, y: b.y, w: b.width, h: b.height };
    const centre = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const hits: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('main.phone button, main.phone a, main.phone input, main.phone select, main.phone textarea')) {
      if (el === badge || badge.contains(el) || el.classList.contains('help-first')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const o = { x: r.x, y: r.y, w: r.width, h: r.height };
      if (box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h) hits.push(`${el.tagName.toLowerCase()}${el.dataset.action ? `[data-action=${el.dataset.action}]` : ''} "${(el.textContent ?? '').trim().slice(0, 30)}"`);
    }
    return { missing: false, topmost: !!centre && (centre === badge || badge.contains(centre)), hits };
  });
}

for (const width of [320, 402]) {
  test(`HELP badge on its seven screens at ${width} px: topmost, overlapping no other control`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    const problems: string[] = [];
    for (const s of BADGE_SCREENS) {
      await page.goto(`/?screen=${s}`);
      await page.waitForTimeout(150);
      const r = await badgeCollisions(page);
      if (r.missing) problems.push(`${s}: no badge`);
      if (!r.topmost) problems.push(`${s}: badge is not the topmost element at its centre`);
      for (const h of r.hits) problems.push(`${s}: badge overlaps ${h}`);
    }
    // the badge also shows over the host's delete panel (privacy → Delete your data)
    await page.goto('/?screen=privacy');
    await page.locator('[data-action="deleteData"]').first().click().catch(() => {});
    await page.waitForTimeout(150);
    if ((await page.locator('.help-badge').count()) > 0) { const r = await badgeCollisions(page); if (!r.topmost) problems.push('privacy + delete panel: badge not topmost'); }
    expect(problems).toEqual([]);
  });
}

test('the first Tab on every screen and page lands on the help link; it is hidden until then; Enter shows the numbers', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const problems: string[] = [];
  for (const t of TARGETS.filter((t) => t.group === 'mock-up')) {
    await page.goto(t.url);
    await page.waitForTimeout(150);
    const before = await page.locator('.help-first').boundingBox();
    if (!before || (before.width > 1 && before.height > 1)) problems.push(`${t.name}: help link visible before focus`);
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => (document.activeElement?.classList.contains('help-first') ? 'help-first' : document.activeElement?.className ?? ''));
    if (focused !== 'help-first') { problems.push(`${t.name}: first Tab landed on "${focused || 'nothing'}"`); continue; }
    const after = await page.locator('.help-first').boundingBox();
    if (!after || after.height < 44) problems.push(`${t.name}: help link not shown on focus`);
    await page.keyboard.press('Enter');
    if (!(await page.locator(NUMBERS).first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false))) problems.push(`${t.name}: Enter did not reach the numbers`);
    await page.waitForLoadState('load').catch(() => {});
  }
  expect(problems).toEqual([]);
});
