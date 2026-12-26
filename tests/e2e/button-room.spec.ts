import { test, expect } from '@playwright/test';
import { settled } from './targets';

/** G118: a button whose words need two lines keeps clear space above and below them; a one-line button is as high as it was. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
/** each .lk-btn: its height, its lines of words, and the smallest gap from the words to its top or bottom edge */
const measure = () => [...document.querySelectorAll<HTMLElement>('.lk-btn')].flatMap((b) => {
  const box = b.getBoundingClientRect(); if (!box.width) return [];
  const r = document.createRange(); r.selectNodeContents(b); const lines = [...r.getClientRects()].filter((x) => x.width > 1);
  if (!lines.length) return []; const top = Math.min(...lines.map((l) => l.top)), bottom = Math.max(...lines.map((l) => l.bottom));
  return [{ words: b.textContent!.trim(), sm: b.matches('.sm'), h: Math.round(box.height), two: bottom - top > 1.6 * parseFloat(getComputedStyle(b).fontSize), gap: Math.min(top - box.top, box.bottom - bottom) }];
});
const PAGES = ['/pass-it-down', '/wins/new', '/profile/avatar', '/events', '/better-man'];
test('at 200% text on a small phone, two lines of words never touch the edge', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
  const two = [];
  for (const url of PAGES) { await page.goto(url); await page.waitForLoadState('networkidle'); await settled(page); two.push(...(await page.evaluate(measure)).filter((b) => b.two)); }
  expect(two.length).toBeGreaterThan(1); expect(two.filter((b) => b.gap < 6)).toEqual([]);
});
// heights measured on main before the change: 48 small, 52, and 54 for a quiet link with a border
test('at 100% a one-line button is as high as it was, on the triage screen too', async ({ page }) => {
  for (const url of [...PAGES, '/?screen=escalation']) { await page.goto(url); await page.waitForLoadState('networkidle'); await settled(page);
    expect((await page.evaluate(measure)).filter((b) => !b.two && ![48, 52, 54].includes(b.h)), url).toEqual([]); }
});
