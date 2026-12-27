import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** L1500 (MJ-06 Timeout notice) and L1501 (A6 Sticker picker): the open look. Only the look changed; the words, the order and what a press does did not. */
test.use({ serviceWorkers: 'block' });
const NOTICE = { id: 'n1', kind: 'timeout', state: 'active', what: 'post', room: 'Fatherhood', roomId: 'father', words: 'Synthetic words he wrote.', reason: 'A synthetic reason.', note: null, until: '2030-01-02T10:00:00.000Z', at: '2030-01-01T10:00:00.000Z', secondLook: null };
const CATEGORIES = ['I hear you', 'I’m with you', 'Respect', 'Stay standing', 'Celebrate', 'Light', 'Thinking of you'];

/** what is wrong inside `root`: wider than the phone, cut at a side, or too small to press */
const faults = (page: Page, root: string) => page.locator(root).evaluate((el) => {
  const w = document.documentElement.clientWidth, out: string[] = [];
  if (el.scrollWidth > el.clientWidth + 1) out.push('wider than its box');
  for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, dt, dd, span, [role="heading"]')) {
    const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
    if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
    if (e.scrollWidth > e.clientWidth + 1 && e.matches('button, a')) out.push('words spill: ' + e.textContent?.trim());
    if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  return out;
});
async function start(page: Page, theme: string, mode: string, text: number, width: number, height = 700) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
  await page.route('**/api/notices', (r) => r.fulfill({ json: { ok: true, notices: [NOTICE] } }));
  await page.route('**/api/notices/n1', (r) => r.fulfill({ json: { ok: true, notice: NOTICE } }));
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const) {
  test(`timeout notice, ${theme}, ${width}px, text at ${text * 100}%: open rows, nothing cut, axe finds nothing`, async ({ page }) => {
    await start(page, theme, mode, text, width);
    await page.goto('/firesides/timeout?room=father'); await expect(page.locator('main dl')).toBeVisible(); await settled(page);
    await expect(page.locator('main dt')).toHaveText(['What was decided', 'What you wrote', 'Why', 'Until', 'When']);
    expect(await faults(page, 'main')).toEqual([]);
    expect(await page.locator('main .panel').evaluate((e) => getComputedStyle(e).boxShadow)).toBe('none');
    // the decision is the large thing; the facts under it are ordinary text
    const size = (n: number) => page.locator('main dd').nth(n).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(await size(0)).toBeGreaterThan(1.8 * (await size(2)));
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test(`sticker picker, ${theme}, ${width}px, text at ${text * 100}%: every category whole, every sticker in reach, axe finds nothing`, async ({ page }) => {
    await start(page, theme, mode, text, width);
    await page.goto('/?screen=room&overlay=sticker');
    const sheet = page.getByRole('dialog', { name: 'Answer without words' }), stickers = sheet.locator('[data-action="s.send"]');
    await expect(stickers).toHaveCount(8); await settled(page);
    await expect(sheet.getByRole('group', { name: 'Sticker category' }).getByRole('button')).toHaveText(CATEGORIES);
    expect(await faults(page, '[role="dialog"]')).toEqual([]);
    for (const b of [stickers.last(), sheet.getByRole('button', { name: 'Close' })]) { await b.scrollIntoViewIfNeeded(); await expect(b).toBeInViewport({ ratio: 0.99 }); }
    expect((await new AxeBuilder({ page }).include('[role="dialog"]').analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test('the same notice under Messages keeps its own look', async ({ page }) => {
  await start(page, 'light', 'best', 1, 390);
  await page.goto('/messages/notices/decision?id=n1'); await expect(page.locator('main dl')).toBeVisible();
  expect(await page.locator('main .panel').evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
});

test('on a usual phone all eight stickers show at once; the keyboard picks a category; what he used before is not a button', async ({ page }) => {
  await start(page, 'light', 'best', 1, 390, 780);
  await page.goto('/?screen=room&overlay=sticker');
  const sheet = page.getByRole('dialog', { name: 'Answer without words' }), stickers = sheet.locator('[data-action="s.send"]');
  await expect(stickers).toHaveCount(8); await settled(page);
  for (const b of await stickers.all()) await expect(b).toBeInViewport({ ratio: 1 });
  const respect = sheet.getByRole('button', { name: 'Respect', exact: true });
  await respect.focus(); await page.keyboard.press('Enter');
  await expect(respect).toHaveAttribute('aria-pressed', 'true');
  await expect(respect).toHaveCSS('text-decoration-line', 'underline');
  await expect(stickers.first()).toHaveText('Respect · 1');
  await expect(sheet.locator('.recent button')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Close' }).click(); await expect(sheet).toHaveCount(0);
});

test("largest text on a small phone: the first sticker is within one screen, and the keyboard reaches all eight and Close", async ({ page }) => {
  await start(page, "light", "saver", 2, 320);
  await page.goto("/?screen=room&overlay=sticker");
  const sheet = page.getByRole("dialog", { name: "Answer without words" }), stickers = sheet.locator('[data-action="s.send"]');
  await expect(stickers).toHaveCount(8); await settled(page);
  const down = await sheet.evaluate((e) => e.querySelector('[data-action="s.send"]')!.getBoundingClientRect().top - e.getBoundingClientRect().top + e.scrollTop);
  expect(down, "how far down the sheet the first sticker starts").toBeLessThan(700);
  await sheet.getByRole("button", { name: "Close" }).focus();
  const reached: string[] = [];
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    const at = page.locator(":focus"); await expect(at).toBeInViewport({ ratio: 0.99 });
    reached.push((await at.textContent())!.trim());
  }
  expect(reached).toEqual([...CATEGORIES, ...Array.from({ length: 8 }, (_, i) => "I hear you · " + (i + 1))]);
  for (let i = 0; i < 15; i++) await page.keyboard.press("Shift+Tab");
  const close = sheet.getByRole("button", { name: "Close" }); await expect(close).toBeFocused(); await expect(close).toBeInViewport({ ratio: 0.99 });
  await sheet.hover(); await page.mouse.wheel(0, 3000); await expect(stickers.last()).toBeInViewport({ ratio: 0.99 });
  await page.mouse.wheel(0, -3000); await expect(close).toBeInViewport({ ratio: 0.99 });
  await close.press("Enter"); await expect(sheet).toHaveCount(0);
});
