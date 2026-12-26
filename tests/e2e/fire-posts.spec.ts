import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G111: edit, delete and held posts, Saved and Search, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001';
const post = { id: ID, parentId: null, roomId: 'father', roomName: 'Fatherhood', handle: 'synthetic_me', mine: true, body: 'Synthetic words about a long day. '.repeat(5).trim(), createdAt: new Date().toISOString(), edited: false,
  maxLength: 2000, rallyOpen: false, own: { canEdit: true, editUntil: new Date(Date.now() + 6e5).toISOString() }, items: [], more: null };
const PAGES: [string, string][] = [[`/posts/${ID}/edit`, 'main.edit-post form'], [`/posts/${ID}/delete`, 'main.del-post blockquote'], ['/posts/held', 'main.held'],
  ['/?screen=saved', '[data-screen-label="A17 Saved"] article'], ['/?screen=search', '[data-screen-label="A16 Search"] .results .lk-row']];
async function open(page: Page, path: string, ready: string) {
  await page.route(new RegExp(`/api/posts/${ID}`), (r) => r.fulfill({ json: { ok: true, post } }));
  await page.goto(path); await expect(page.locator(ready).first()).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const [path, ready] of PAGES) {
      await open(page, path, ready);
      const root = path.startsWith('/?') ? '[data-screen-label^="A1"]' : 'main';
      found.push(...(await page.locator(root).evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, b, small, blockquote, textarea')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, form, article, .results')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box');
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include(root).analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('his own words are the strong thing before he deletes them, and keeping them is still a button', async ({ page }) => {
  await open(page, ...PAGES[1]);
  await expect(page.locator('blockquote')).toHaveText(post.body);
  expect(await page.locator('blockquote').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(18);
  await expect(page.locator('main').getByRole('button', { name: 'Delete post' })).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Keep my post' })).toBeVisible();
});
