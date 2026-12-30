import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1524 to L1530: joining, starting, leaving and merging a crew, and posting a win. Sizes, contrast and targets are in fire-crews, fire-crew-pages and fire-together; what a press does is in crews, crew-huddles and walls. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001';
const card = { id: ID, name: 'Synthetic Early Risers', theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: 'We start on time.' };
async function open(page: Page, url: string) {
  await page.route(/\/api\/crews/, (r) => { const u = new URL(r.request().url()).pathname;
    return r.fulfill({ json: { ok: true, ...(u.endsWith('/merge') ? { offer: card } : u.endsWith('/charter') ? { crew: card } : { crews: [card], waiting: null, requests: [] }) } }); });
  await page.goto(url); await expect(page.locator('main h1')).toBeVisible(); await settled(page);
}
const RULES = ['/crews/first', `/crews/charter?crew=${ID}`, '/crews/start', `/crews/${ID}/merge`];

test('what a crew agrees to is set large, with a thin line between the rules', async ({ page }) => {
  for (const url of RULES) { await open(page, url);
    const li = page.locator('main ul > li'); await expect(li.nth(1), url).toBeVisible();
    const look = await li.nth(1).evaluate((e) => { const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), line: c.borderTopWidth, marker: getComputedStyle(e.parentElement!).listStyleType }; });
    expect(look, url).toEqual({ size: expect.any(Number), line: '1px', marker: 'none' }); expect(look.size, url).toBeGreaterThanOrEqual(22); }
});

test('at 200% on a small phone no rule or heading breaks a word or runs off the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
  for (const url of RULES) { await open(page, url); await expect(page.locator('main ul > li').first(), url).toBeVisible();
    const bad = await page.evaluate(() => { const out: string[] = []; if (document.documentElement.scrollWidth > innerWidth) out.push('page is too wide');
      for (const e of document.querySelectorAll('main h2, main ul > li')) { const t = e.firstChild; if (t?.nodeType !== 3) continue;
        for (const m of t.textContent!.matchAll(/[\p{L}\d']+/gu)) { const r = document.createRange(); r.setStart(t, m.index!); r.setEnd(t, m.index! + m[0].length); if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) out.push(m[0]); } }
      return out; });
    expect(bad, url).toEqual([]); }
});

test('the other ways to a crew are links, so one button leads', async ({ page }) => {
  for (const [url, names] of [['/crews/first', ['See open crews or use a code', 'Later']], ['/crews/browse', ['Start one', 'Match me instead']]] as const) { await open(page, url);
    for (const name of names) { const a = page.getByRole('link', { name, exact: true }); await expect(a).not.toHaveClass(/lk-btn/); const b = (await a.boundingBox())!; expect(Math.min(b.width, b.height), name).toBeGreaterThanOrEqual(48); } }
  await expect(page.getByRole('link', { name: 'Start one', exact: true })).toHaveAttribute('href', '/crews/start');
});

test('posting a win: the picked wall is underlined, and only that one', async ({ page }) => {
  await open(page, '/wins/new');
  const crew = page.getByRole('button', { name: card.name }), wall = page.getByRole('button', { name: 'Wins wall', exact: true });
  await wall.click(); await expect(wall).toHaveAttribute('aria-pressed', 'true'); await expect(wall).toHaveCSS('text-decoration-line', 'underline'); await expect(crew).toHaveCSS('text-decoration-line', 'none');
  await crew.click(); await expect(crew).toHaveCSS('text-decoration-line', 'underline'); await expect(wall).toHaveCSS('text-decoration-line', 'none');
});

test('L1540: the rule that says where help is stays in the plain font, at both text sizes', async ({ page }) => {
  for (const scale of [1, 2]) { await page.addInitScript((a) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: a })), scale);
    for (const url of RULES.slice(1)) { await open(page, url); const help = page.locator('main ul > li', { hasText: 'Help is always one tap away' }); await expect(help, url).toHaveCount(1);
      const got = await help.evaluate((e) => { const c = getComputedStyle(e); return { font: c.fontFamily, size: c.fontSize }; }); expect(got.font, url).toMatch(/^"?DM Sans/); expect(got.size, url).toBe(`${15 * scale}px`); } }
});
