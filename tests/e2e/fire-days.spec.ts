import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G107: Your week, Days you showed up and a milestone, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const progress = { days: ['2026-10-30', '2026-11-02', '2026-11-03', '2026-11-09', '2026-11-14', '2026-11-20', '2026-11-21', '2026-12-01', '2026-12-02', '2026-12-24'],
  weekStart: '2026-12-21', backedThisWeek: 2, milestones: [{ kind: 'ten-days', reachedOn: '2026-12-24' }] };
const PAGES = ['/majita/week', '/profile/days', '/milestones/ten-days'];
async function open(page: Page, path: string) {
  await page.route('**/api/me/progress', (r) => r.fulfill({ json: { ok: true, progress } }));
  await page.route('**/api/crews*', (r) => r.fulfill({ json: { ok: true, crews: [{ id: '00000000-0000-4000-8000-000000000001', name: 'Synthetic Early Risers' }], waiting: null, requests: [], membersOnly: false } }));
  await page.goto(path); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    for (const path of PAGES) {
      await open(page, path);
      expect(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, dt, dd')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${b.width}x${b.height}`); }
        for (const e of el.querySelectorAll('section, dl > div')) if ((getComputedStyle(e).boxShadow !== 'none') !== e.matches('.card')) out.push('a box, or the milestone without its card'); // operator, 26 Dec
        return out; }), path).toEqual([]);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target), path).toEqual([]);
    }
  });

const px = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
test('each page has its one strong thing: his days, his total, the name of what he reached', async ({ page }) => {
  await open(page, PAGES[0]);
  await expect(page.locator('[data-week]')).toHaveText(['1', '2', '0']); // same three, same order
  expect(await px(page, '[data-week="days"]')).toBeGreaterThan(1.4 * await px(page, '[data-week="backed"]'));
  await open(page, PAGES[1]);
  await expect(page.locator('[data-days-total]')).toHaveText('10');
  expect(await px(page, '[data-days-total]')).toBeGreaterThan(2 * await px(page, 'h1'));
  await open(page, PAGES[2]);
  expect(await px(page, 'h1')).toBeGreaterThanOrEqual(44);
});

test('the months show the days he was here and nothing about the others', async ({ page }) => {
  await open(page, PAGES[1]);
  await expect(page.locator('main h2')).toHaveText(['December 2026', 'November 2026', 'October 2026']);
  await expect(page.locator('main li')).toHaveCount(10); // a day he was not here has no mark, no gap and no word
  await expect(page.locator('main')).not.toContainText(/missed|streak|in a row/i);
});

test('in a quiet week the 0 is no larger than the other two numbers', async ({ page }) => {
  await page.route('**/api/me/progress', (r) => r.fulfill({ json: { ok: true, progress: { days: ['2026-12-01'], weekStart: '2026-12-21', backedThisWeek: 0, milestones: [] } } }));
  await page.goto(PAGES[0]); await expect(page.locator('[data-quiet-week]')).toBeVisible();
  await expect(page.locator('[data-week]')).toHaveText(['0', '0', '0']);
  expect(await page.locator('[data-week]').evaluateAll((all) => new Set(all.map((e) => getComputedStyle(e).fontSize)).size)).toBe(1);
});
