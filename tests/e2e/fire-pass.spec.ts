import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G106: Pass it down in open rows (docs/design/fire-2026-12-25): the newest question large, answers under it. Only the look changed. */
test.use({ serviceWorkers: 'block' });
const at = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();
const answer = (n: number, body: string, more = {}) => ({ id: `00000000-0000-4000-9000-00000000000${n}`, handle: 'synthetic_' + n, mine: false, grootman: false, body, at: at(n), edited: false, helpful: false, ...more });
const ask = (n: number, body: string, more = {}) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, handle: 'synthetic_' + n, mine: false, body, at: at(n), edited: false, open: true, moreAnswers: false, answers: [] as unknown[], ...more });
const LONG = 'How did you tell your father that you were not going to take over the shop, ' + 'when he had been counting on it for years, '.repeat(3) + 'and stay friends?';
const down = (first = 'How did you stop checking your phone at supper?') => ({ ok: true, more: null, items: [
  ask(1, first, { mine: true, answers: [answer(1, 'It stays in the car until the plates are washed.', { grootman: true, helpful: true }), answer(2, 'We all put them in one bowl.')] }),
  ask(2, LONG), ask(3, 'How did you learn to cook?', { answers: [answer(3, 'My gogo, on Sundays.', { mine: true, helpful: true })] })] });
async function open(page: Page, body: unknown) {
  await page.route('**/api/pass-it-down*', (r) => r.fulfill({ json: body }));
  await page.goto('/pass-it-down'); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: rows without boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await open(page, down());
    expect(await page.locator('main.pid').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
      if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
      for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, textarea')) { const b = e.getBoundingClientRect(); if (!b.width) continue;
        if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
        if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${b.width}x${b.height}`); }
      for (const e of el.querySelectorAll('[data-question], [data-answer], form')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box round a row');
      const left = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left; };
      for (const q of el.querySelectorAll('[data-question]')) { const h = left(q.querySelector('h2')!), open = left(q.querySelector('.row a')!), ans = q.querySelector('[data-answer] .body');
        if (Math.abs(open - h) > 2) out.push('the link under a question does not line up with it'); if (ans && left(ans) < h + 12) out.push('an answer starts where a question does'); }
      return out; })).toEqual([]);
    expect((await new AxeBuilder({ page }).include('main.pid').analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target)).toEqual([]);
  });

test('the newest question is the large one; a long one is not blown up; the order is the server’s', async ({ page }) => {
  const size = (n: number) => page.locator('[data-question] h2').nth(n).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await open(page, down());
  await expect(page.locator('[data-question] h2')).toHaveText(['How did you stop checking your phone at supper?', LONG, 'How did you learn to cook?']);
  expect(await size(0)).toBeGreaterThan(1.4 * await size(2));
  await open(page, down(LONG));
  expect(await size(0)).toBe(await size(2));
});

test('"This helped" says so without colour, and only the man who asked can press it', async ({ page }) => {
  await open(page, down());
  const marks = page.locator('[data-action="n97.helpful"]');
  await expect(marks).toHaveCount(2); // his own question's two answers, and nobody else's
  await expect(marks.first()).toHaveAttribute('aria-pressed', 'true'); await expect(marks.first()).toHaveCSS('text-decoration-line', 'underline');
  await expect(marks.nth(1)).toHaveCSS('text-decoration-line', 'none');
});
