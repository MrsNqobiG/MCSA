import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1508 and L1509: My crew and Your week in the open look. Size, contrast and target checks are in fire-crews.spec.ts and fire-days.spec.ts; Your week in check-ins is in week-checkins.spec.ts. */
test.use({ serviceWorkers: 'block' });
const crew = { id: '00000000-0000-4000-8000-000000000001', name: 'Synthetic Early Risers', theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: null };
async function crews(page: Page, mine: object[]) {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.route(/\/api\/crews$/, (r) => r.fulfill({ json: { ok: true, crews: mine, waiting: null, requests: [] } }));
  await page.goto('/crews'); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
}
const bars = (page: Page) => page.locator('main :is(a, button)').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().width > 280 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.textContent!.trim()));

test('My crew: one fire and one bar, the next thing for him to do', async ({ page }) => {
  await crews(page, [crew]);
  await expect(page.locator('main [data-fire]')).toHaveCount(1);
  expect(await bars(page)).toEqual(['Open crew']);
  await crews(page, []);
  expect(await bars(page)).toEqual(['Join a crew']);
});

test('My crew: each circle’s drawing marks one ring, further in each time, and is hidden from screen readers', async ({ page }) => {
  await crews(page, []);
  await expect(page.locator('dl svg:not([aria-hidden="true"])')).toHaveCount(0);
  const marked = await page.locator('dl svg').evaluateAll((all) => all.map((s) => [...s.querySelectorAll('.on')].map((c) => Number(c.getAttribute('r')))));
  expect(marked).toEqual([[22], [16], [10], [4]]);
});

test('Your week: only days he came are large, never a zero, and nothing is cut at the largest text', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [days, big] of [[['2026-12-21', '2026-12-22', '2026-12-23'], true], [[], false]] as const) {
    await page.unrouteAll();
    await page.route('**/api/me/progress', (r) => r.fulfill({ json: { ok: true, progress: { days, weekStart: '2026-12-21', backedThisWeek: 0, milestones: [] } } }));
    await page.goto('/majita/week'); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
    const size = (k: string) => page.locator(`[data-week="${k}"]`).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect((await size('days')) > (await size('backed'))).toBe(big);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});
