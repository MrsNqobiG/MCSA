import { test, expect, type Page } from '@playwright/test';
import theme from '../../docs/extracted/overrides/theme.website.json' with { type: 'json' };

/** G79 (operator, 25 Dec): the brighter dark mode is on the screens, and on no help surface. */
const W = theme.website as Record<string, { dark: string }>;
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const look = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return { ink: c.color, paper: c.backgroundColor, light: c.backgroundImage }; });
test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 320, height: 800 }); await page.addInitScript(() => localStorage.setItem('mcsa.theme.v1', 'dark')); });

test('app screens and standalone pages have the warm light; the check-in has its own night, without that light', async ({ page }) => {
  for (const [url, sel] of [['/?screen=rooms', '.lk:not(.lk-layer)'], ['/better-man', 'html']]) { // a standalone page: behind its help link too
    await page.goto(url);
    const s = await look(page, sel);
    expect(s.light, url).toContain('radial-gradient');
    expect(s.paper, url).toBe(rgb(W.ink.dark));
  }
  await page.goto('/?screen=home&overlay=checkin');
  const veil = await look(page, '.lk.veil');
  expect(veil.light).toBe('none');
  expect(veil.paper).toBe(rgb(W.ink.dark));
});

test('help and crisis screens are plain and light, as before', async ({ page }) => {
  for (const [url, sel] of [['/?screen=help', '.phone'], ['/?screen=crisis', '.phone'], ['/help/numbers', 'main[data-plain]'], ['/worried', 'main[data-plain]']] as const) {
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const at = await page.locator(sel).first().evaluate((e) => {
      const p = e.appendChild(document.createElement('i')); // the values as the browser paints them
      p.style.color = 'var(--t-text)'; p.style.backgroundColor = 'var(--t-surface)';
      const c = getComputedStyle(p), seen = { ink: c.color, surface: c.backgroundColor }; p.remove(); return seen;
    });
    expect(at, url).toEqual({ ink: rgb(theme.plain.text), surface: rgb(theme.plain.surface) });
  }
});

test('the heavy-day card in a dark screen looks as it did', async ({ page }) => {
  await page.goto('/?screen=composer');
  await expect(async () => {
    await page.locator('textarea').first().fill("I'm tired of everything");
    await expect(page.locator('.heavy[data-plain]')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  expect(await look(page, '.heavy[data-plain]')).toEqual({ ink: rgb(W.paper.dark), paper: rgb(W['ink-2'].dark), light: 'none' });
});

for (const theme of ['dark', 'light']) test(`a link inside a sentence is underlined (${theme})`, async ({ page }) => {
  await page.addInitScript((t) => localStorage.setItem('mcsa.theme.v1', t), theme);
  await page.goto('/better-man/brothers-fund');
  await expect(page.getByRole('main').getByRole('link', { name: 'Sign in' })).toHaveCSS('text-decoration-line', 'underline');
});
