import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G108: My crew, Your first crew, Open crews and the charter, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const crew = (n: number, name: string, more = {}) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, name, theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: null, ...more });
const A = crew(1, 'Synthetic Early Risers', { extraLine: 'We start on time.' }), B = crew(2, 'Synthetic Sunday Cooks With A Rather Long Name', { theme: 'Grief', sensitive: true, province: null });
const mine = { ok: true, crews: [A], waiting: { theme: 'Work', language: 'isiZulu', time: 'Weekends' }, requests: [{ name: 'Synthetic Runners', status: 'declined', reason: 'There is already a crew like this.' }] };
const PAGES = ['/crews', '/crews/first', '/crews/browse', `/crews/charter?crew=${A.id}`];
async function open(page: Page, path: string, own: unknown = mine) {
  await page.route(/\/api\/crews$/, (r) => r.fulfill({ json: own }));
  await page.route(/\/api\/crews\/open/, (r) => r.fulfill({ json: { ok: true, crews: [A, B] } }));
  await page.route(/\/api\/crews\/[^/]+\/charter/, (r) => r.fulfill({ json: { ok: true, crew: A } }));
  await page.goto(path); await expect(page.locator('main:is([data-state="ok"], [data-screen-code="ON-15"])')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const path of PAGES) {
      await open(page, path);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, dt, dd, input')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, form, p')) if ((getComputedStyle(e).boxShadow !== 'none') !== e.matches('.crew-card')) out.push('a box, or a crew without its card: ' + e.className); // operator, 26 Dec: a crew keeps its card
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the crew’s own name is the strong thing, and nothing says how many men are in it', async ({ page }) => {
  for (const path of [PAGES[0], PAGES[2], PAGES[3]]) {
    await open(page, path);
    const card = page.locator('[data-crew]').first();
    expect(await card.locator('h2').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), path).toBeGreaterThanOrEqual(28);
    if (path !== PAGES[2]) expect(await page.locator('[data-crew] + .panel').first().evaluate((e) => getComputedStyle(e).borderTopWidth), 'no line under a card').toBe('0px');
    await expect(card).not.toContainText(/\d+ (men|members|brothers)/i);
  }
});

test('in no crew yet: he is told what a crew is, and the three ways in are there in the same order', async ({ page }) => {
  await open(page, '/crews', { ok: true, crews: [], waiting: null, requests: [] });
  await expect(page.getByRole('status')).toContainText('You are not in a crew yet.');
  await expect(page.getByRole('navigation', { name: 'Crew actions' }).getByRole('link')).toHaveText(['Join a crew', 'See open crews or use a code', 'Start a crew']);
});
