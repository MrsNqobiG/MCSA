import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G105: the Wins wall in open rows (docs/design/fire-2026-12-25): the newest win large, the rest in plain rows. Only the look changed. */
test.use({ serviceWorkers: 'block' });
const win = (n: number, body: string, more = {}) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, handle: 'synthetic_' + n, mine: false, theme: 'Steady habits', body, at: new Date(Date.now() - n * 3600e3).toISOString(), edited: false, myRespect: false, mySolidarity: false, othersCanTry: true, tried: false, counts: null, own: null, ...more });
const LONG = 'Three Sundays running I cooked for the children, and the last one they asked for it. ' + 'Slow, but it counts. '.repeat(9);
const wall = (first = 'Phone in another room by nine.') => ({
  ok: true, items: [win(1, first, { myRespect: true }), win(2, LONG), win(3, 'Paid the last of it.', { mine: true, handle: 'me', counts: { respectN: 4, solidarityN: 1 }, own: { showCounts: false, triedN: 2 } })],
  shoutouts: [{ id: '00000000-0000-4000-8000-000000000009', from: 'synthetic_8', to: 'synthetic_9', mine: false, reason: 'Showed up', line: 'You showed up.' }], more: null });
async function open(page: Page, body: unknown) {
  await page.route('**/api/wins*', (r) => r.fulfill({ json: body }));
  await page.goto('/wins'); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: rows without boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await open(page, wall());
    expect(await page.locator('main.wins').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
      if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
      for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li')) { const b = e.getBoundingClientRect(); if (!b.width) continue;
        if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
        if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${b.width}x${b.height}`); }
      for (const e of el.querySelectorAll('[data-win], [data-shoutout]')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box round a row');
      return out; })).toEqual([]);
    expect((await new AxeBuilder({ page }).include('main.wins').analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target)).toEqual([]);
  });

test('the newest win is the large one; a long one is not blown up; the order is the server’s', async ({ page }) => {
  const size = (n: number) => page.locator('[data-win] .body').nth(n).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await open(page, wall());
  await expect(page.locator('[data-win] .body')).toHaveText(['Phone in another room by nine.', LONG.trim(), 'Paid the last of it.']);
  expect(await size(0)).toBeGreaterThan(1.6 * await size(2));
  await open(page, wall(LONG));
  expect(await size(0)).toBe(await size(2));
});

test('a pressed Respect says so without colour, and what is only his is still only his', async ({ page }) => {
  await open(page, wall());
  const on = page.locator('[data-action="n96.respect"]').first();
  await expect(on).toHaveAttribute('aria-pressed', 'true'); await expect(on).toHaveCSS('text-decoration-line', 'underline');
  await expect(page.locator('[data-counts]')).toHaveCount(1); await expect(page.locator('[data-counts="own"]')).toContainText('Only you see this.');
});
