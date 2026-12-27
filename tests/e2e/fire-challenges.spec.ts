import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G109: the Fireside challenge pages and My Man Power, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const record = { wins: 2, draws: 1, losses: 0, streak: 2 };
const fireside = (id: string, name: string, mine: boolean, more = {}) => ({ id, name, mine, busy: false, waiting: false, record, ...more });
const listed = (n: number, from: string, to: string, mine: boolean, phase: string) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, from, to, mine, phase, theme: 'The long road', endsAt: new Date(Date.now() + 3 * 864e5).toISOString() });
const home = { season: 'October to December 2026', firesides: [fireside('father', 'Fatherhood', true), fireside('money', 'Money & hustle', false), fireside('work', 'Work and purpose', false, { busy: true, record: null })],
  on: [listed(1, 'Fatherhood', 'Money & hustle', true, 'on'), listed(2, 'Work and purpose', 'Sport', false, 'invited')] };
const board = { season: home.season, rows: [{ place: 1, id: 'father', name: 'Fatherhood', ...record }, { place: 2, id: 'money', name: 'Money & hustle', wins: 0, draws: 1, losses: 2, streak: 0 }] };
const manPower = { on: true, paused: false, total: 40, todayFull: true, recent: [{ day: '2026-12-24', did: 'a check-in on a brother', points: 10 }] };
const PAGES = ['/challenges', '/challenges/new', '/challenges/leaderboard', '/challenges/scoring', '/challenges/walkthrough', '/profile/man-power'];
async function open(page: Page, path: string) {
  await page.route(/\/api\/challenges(\?|$)/, (r) => r.fulfill({ json: r.request().url().includes('board') ? { ok: true, board } : { ok: true, home } }));
  await page.route('**/api/man-power', (r) => r.fulfill({ json: { ok: true, manPower } }));
  await page.goto(path); await expect(page.locator('main:is([data-state="ok"], [data-screen-code="MJ-29"], [data-screen-code="MJ-32"])')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const path of PAGES) {
      await open(page, path);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, legend, label, td, th, .lk-switch')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not([role="switch"]), a, .pick, .lk-switch') && /* the whole row works the switch */ (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, fieldset, table, p')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box');
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('who is in the challenge is the strong thing; his Man Power is not blown up into a score', async ({ page }) => {
  const px = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await open(page, '/challenges');
  await expect(page.locator('main li a')).toHaveText(['Fatherhood and Money & hustle', 'Work and purpose and Sport']); // his own first, as before
  expect(await px('main li a')).toBeGreaterThanOrEqual(28);
  await expect(page.locator('main li a').first()).toHaveCSS('text-decoration-line', 'underline'); // without a card it must still look like something he can tap
  await open(page, '/profile/man-power');
  expect(await px('[data-total]')).toBeLessThanOrEqual(52);
});
