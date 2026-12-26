import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G110: the inbox and the small pages round it, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`, at = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();
const row = (n: number, handle: string, more = {}) => ({ id: id(n), handle, expert: false, lastAt: at(n), last: 'See you Sunday then.', unread: false, ...more });
const inbox = { ok: true, me: id(9), unlocked: true, marks: [], canAsk: true, requests: [{ id: id(8), handle: 'synthetic_asker', mine: false, at: at(2) }],
  threads: [row(1, 'synthetic_thabo_with_a_long_handle', { unread: true, last: 'Did you speak to him? '.repeat(6) }), row(3, 'synthetic_sipho'), row(4, 'synthetic_pro', { expert: true })] };
const notice = (n: number, more = {}) => ({ id: id(n), kind: 'removal', at: at(n), unread: false, what: 'post', roomId: 'father', room: 'Fatherhood', words: 'synthetic words', reason: 'spam', note: null, until: null, state: 'active', secondLook: null, ...more });
const PAGES = ['/messages', '/messages/notices', '/messages/receipts', `/messages/why?n=${id(1)}`, `/messages/${id(1)}/info`];
async function open(page: Page, path: string, box: unknown = inbox) {
  await page.route(/\/api\/dm$/, (r) => r.fulfill({ json: box }));
  await page.route(/\/api\/dm\/receipts/, (r) => r.fulfill({ json: { ok: true, me: id(9), on: true } }));
  await page.route(/\/api\/dm\/[^/]+\/info/, (r) => r.fulfill({ json: { ok: true, handle: 'synthetic_thabo_with_a_long_handle', met: 'fireside', blockedByMe: false } }));
  await page.route(/\/api\/notices$/, (r) => r.fulfill({ json: { ok: true, notices: [notice(1, { unread: true }), notice(2)] } }));
  await page.route(/\/api\/notifications/, (r) => r.fulfill({ json: { ok: true, notifications: [{ id: id(1), text: 'synthetic_sipho answered you', why: null }] } }));
  await page.goto(path); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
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
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, b, .lk-switch')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not([role="switch"]), a, .lk-switch') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, nav, li, li > a, .panel')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box');
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the men’s names are the strong thing, in the same order, and what is new says so in a word', async ({ page }) => {
  await open(page, '/messages');
  const talks = page.getByRole('region', { name: 'Conversations' }).getByRole('link');
  await expect(talks.locator('b')).toHaveText(['synthetic_thabo_with_a_long_handle', 'synthetic_sipho', 'synthetic_pro']);
  expect(await talks.locator('b').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(24);
  await expect(talks.first()).toContainText('New'); await expect(talks.nth(1)).not.toContainText('New');
  await open(page, '/messages/notices');
  await expect(page.locator('[data-unread="true"]')).toHaveCount(1); await expect(page.locator('[data-unread="true"] h2')).toContainText('New');
});

test('an inbox that is still closed says what opens it', async ({ page }) => {
  await open(page, '/messages', { ...inbox, unlocked: false, threads: [], requests: [] });
  await expect(page.getByRole('heading', { name: "Inbox opens once you've been in the Firesides a bit." })).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Find a Fireside' })).toBeVisible();
});
