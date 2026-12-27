import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** L1500 (MJ-06 Timeout notice): the open look. Only the look changed; the words, the order and what a press does did not. */
test.use({ serviceWorkers: 'block' });
const NOTICE = { id: 'n1', kind: 'timeout', state: 'active', what: 'post', room: 'Fatherhood', roomId: 'father', words: 'Synthetic words he wrote.', reason: 'A synthetic reason.', note: null, until: '2030-01-02T10:00:00.000Z', at: '2030-01-01T10:00:00.000Z', secondLook: null };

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
}

test('the same notice under Messages keeps its own look', async ({ page }) => {
  await start(page, 'light', 'best', 1, 390);
  await page.goto('/messages/notices/decision?id=n1'); await expect(page.locator('main dl')).toBeVisible();
  expect(await page.locator('main .panel').evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
});
