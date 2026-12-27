import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1515 to L1520: the Fireside challenge screens. Sizes, contrast and targets are in fire-challenges; what a press does is in challenges. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', in3 = new Date(Date.now() + 3 * 864e5).toISOString(), record = { wins: 2, draws: 1, losses: 0, streak: 2 };
const fs = (id: string, name: string, mine: boolean) => ({ id, name, mine, busy: false, waiting: false, record });
const home = { season: 'October to December 2026', firesides: [fs('father', 'Fatherhood', true), fs('money', 'Money & hustle', false)], on: [{ id: ID, from: 'Fatherhood', to: 'Money & hustle', mine: true, phase: 'on', theme: 'Soccer match', endsAt: in3 }] };
const board = { season: home.season, rows: [{ place: 1, id: 'father', name: 'Fatherhood', ...record }, { place: 2, id: 'money', name: 'Money & hustle', wins: 0, draws: 1, losses: 2, streak: 0 }] };
const side = (id: string, name: string, mine: boolean) => ({ id, name, mine, playing: ['synthetic_sipho'], cheering: [], more: false });
const challenge = { id: ID, phase: 'on', theme: 'Soccer match', blurb: 'Seven days on the pitch.', sides: { from: side('father', 'Fatherhood', true), to: side('money', 'Money & hustle', false) }, answerBy: in3, endsAt: in3, me: { play: 'from', cheer: null, mayAccept: false, manPowerOn: true }, won: null };
async function open(page: Page, path: string) {
  await page.route(/\/api\/challenges/, (r) => { const u = r.request().url(); return r.fulfill({ json: { ok: true, ...(u.includes(ID) ? { challenge } : u.includes('board') ? { board } : { home }) } }); });
  await page.goto('/challenges' + path); await expect(page.locator('main h1')).toBeVisible(); await expect(page.locator('main:not([data-state="loading"])')).toBeVisible(); await settled(page);
}
const filled = (page: Page) => page.locator('main .lk-btn').allTextContents().then((all) => all.map((x) => x.trim()));

test('each screen has one filled button; the rest are links he can still press', async ({ page }) => {
  for (const [path, bar] of [['', 'Pick a rival'], ['/new', 'Send the challenge'], ['/leaderboard', 'Pick a rival'], ['/scoring', 'Walk me through it'], ['/walkthrough', 'Next']] as const) { await open(page, path); expect(await filled(page), path).toEqual([bar]); }
  await page.getByRole('button', { name: 'Next' }).click(); await page.getByRole('button', { name: 'Back' }).click(); await expect(page.locator('main')).toHaveAttribute('data-stop', '1');
  await open(page, '/' + ID); await page.getByRole('button', { name: 'How scoring works' }).click(); await expect(page.getByRole('dialog', { name: 'How scoring works' })).toBeVisible();
  await page.locator('dialog, [role="dialog"]').getByText('Close', { exact: true }).last().click(); await page.getByRole('button', { name: 'Change it' }).click(); await expect(page.getByRole('heading', { name: 'Play or cheer' })).toBeVisible();
});

test('largest text on a small phone: no word is broken inside itself, and the board still reads as a table', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', '{"textScale":2}'));
  const broken: string[] = [];
  for (const path of ['', '/new', '/leaderboard', '/scoring', '/walkthrough', '/' + ID]) { await open(page, path);
    broken.push(...(await page.locator('main').evaluate((main) => { const out: string[] = [], walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) { if (n.parentElement!.closest('thead') && n.parentElement!.closest('thead')!.getBoundingClientRect().width <= 1) continue;
        for (const w of n.textContent!.matchAll(/[\p{L}]+/gu)) { const r = document.createRange(); r.setStart(n, w.index); r.setEnd(n, w.index + w[0].length); if (new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size > 1) out.push(w[0]); } }
      return out; })).map((w) => `${path}: ${w}`)); }
  expect(broken).toEqual([]);
  await open(page, '/leaderboard');
  await expect(page.getByRole('row')).toHaveCount(3); await expect(page.getByRole('rowheader', { name: 'Fatherhood' })).toBeVisible(); await expect(page.getByRole('columnheader', { name: 'Won' })).toHaveCount(1);
});
