import { test, expect } from '@playwright/test';
import fs from 'node:fs';

/**
 * U1b (UI/UX audit 6 Dec; operator "expensive without being expensive"): the cheap craft layer in every mode. A screen
 * change eases in (short, transform + opacity only, nothing to download); NEVER in Battery saver, Calm screen or reduced
 * motion, and never on help or crisis (plain, LOCKED). Every tappable row and pick answers a press.
 */
const anim = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const el = document.querySelector<HTMLElement>('.phone .lk');
  return el ? (getComputedStyle(el).transitionProperty.includes('opacity') ? 'eases-in' : 'none') : 'no .lk';
});

/** L895: since L893 a screen moves only once the app's code runs, so before that "none" is true of every setting and proves nothing */
const running = (page: import('@playwright/test').Page) => expect(page.locator('html')).toHaveAttribute('data-ready', '');

test('a screen change eases in, in Best experience and Offline-ready', async ({ page }) => {
  await page.goto('/?screen=rooms'); await running(page);
  expect(await anim(page)).toBe('eases-in');
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'offline'));
  expect(await anim(page)).toBe('eases-in');
});

test('no screen motion in Battery saver, with Calm screen, or with reduced motion', async ({ page, browser }) => {
  // L742: his kept choice and a fresh open, not an attribute put on by hand: the app sets those attributes itself as it starts
  await page.goto('/?screen=rooms');
  await page.evaluate(() => localStorage.setItem('mcsa.mode.v1', 'saver'));
  await page.reload(); await running(page);
  expect(await anim(page)).toBe('none');
  await page.evaluate(() => { localStorage.removeItem('mcsa.mode.v1'); localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })); });
  await page.reload();
  await expect(page.locator('html[data-access-calm]:not([data-mode])')).toHaveCount(1); await running(page); // G30: his real saved setting
  expect(await anim(page)).toBe('none');
  const ctx = await browser.newContext({ reducedMotion: 'reduce', ignoreHTTPSErrors: true });
  const p2 = await ctx.newPage();
  await p2.goto('/?screen=rooms'); await running(p2);
  expect(await anim(p2)).toBe('none');
  await ctx.close();
});

test('L742: Calm screen holds from the first paint, before any of the app code has loaded', async ({ page }) => {
  await page.goto('/help');
  await page.evaluate(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })));
  await page.route('**/_app/**/*.js', (r) => r.abort()); // the app code never arrives: only the page and its early script
  await page.goto('/?screen=rooms');
  await expect(page.locator('html')).toHaveAttribute('data-access-calm', '');
  expect(await anim(page)).toBe('none');
  await page.evaluate(() => document.documentElement.setAttribute('data-ready', '')); // and it is Calm that stops it, not the missing code
  expect(await anim(page)).toBe('none');
});

test('help and crisis have no screen motion at all (plain, LOCKED)', async ({ page }) => {
  for (const s of ['help', 'crisis']) {
    await page.goto(`/?screen=${s}`);
    const names = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.phone > *, .phone .lk')].filter((e) => e.matches('.lk') || getComputedStyle(e).animationName !== 'none').map((e) => e.className));
    expect(names, s).toEqual([]);
  }
});

test('every tappable row and pick in the look has a press state', () => {
  const css = fs.readFileSync('src/lib/look/look.css', 'utf8');
  const press = css.match(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*?\n}\n/)?.[0] ?? '';
  expect(css).toMatch(/\.lk :is\([^)]*\.lk-row[^)]*\.pick[^)]*\):active/);
  expect(press, 'the screen ease-in only without reduced motion').toContain('@starting-style');
  expect(css, 'no keyframes: motion only as a transition on his action (the approved look)').not.toMatch(/@keyframes|animation:/);
  expect(css, 'a screen with a plain help or distress card never fades in').toMatch(/\.phone \.lk:not\(:has\(\[data-plain\]\)\)/);
  expect(css, 'a chosen pick keeps its contrast while pressed').toMatch(/\.pick:not\(\[aria-pressed="true"\]\):active/);
});
