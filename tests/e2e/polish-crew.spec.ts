import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1504 (N89 Crew page): the crew's fire heads its page and the week's goal is set large. Its size, contrast and target checks are in fire-crew-pages.spec.ts. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', now = new Date().toISOString();
const crew = { id: ID, name: 'Synthetic Early Risers', theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: null, code: 'SYNTH-42', smallCrew: false,
  huddle: { state: 'live', startsAt: now, opener: null }, goal: { text: 'Phone one brother this week', mine: false, done: [] }, messages: [], older: false, heavyRead: false,
  me: { suggest: false, hideRow: false, muteNudges: false, wantsMove: false }, members: [{ handle: 'synthetic_me', me: true }, { handle: 'synthetic_thabo', me: false }] };
async function open(page: Page, mode: string, text = 1, width = 390) {
  await page.setViewportSize({ width, height: 780 });
  await page.addInitScript(([m, a]) => { localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [mode, JSON.stringify({ textScale: text })] as const);
  await page.route(/\/api\/crews/, (r) => r.fulfill({ json: { ok: true, crew } }));
  await page.goto(`/crews/${ID}`); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
}

test('one fire, hidden from screen readers; the goal is the large line; only the next step is a bar', async ({ page }) => {
  await open(page, 'best');
  await expect(page.locator('main [data-fire]')).toHaveCount(1);
  await expect(page.locator('main [data-fire]')).toHaveAttribute('aria-hidden', 'true');
  expect(await page.locator('.goal').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(34);
  const wide = await page.locator('main :is(a, button)').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().width > 300 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.textContent!.trim()));
  expect(wide).toEqual(['Go in', 'Send to crew']);
  await expect(page.getByRole('link', { name: 'Monthly awards' })).toHaveAttribute('href', `/crews/${ID}/awards`);
  await expect(page.getByRole('link', { name: 'Open the goal' })).toHaveAttribute('href', `/crews/${ID}/goal`);
  await expect(page.getByRole('link', { name: 'Leave or move' })).toHaveAttribute('href', `/crews/${ID}/leave`);
});

test('in Battery saver nothing moves: the flame is a picture', async ({ page }) => {
  await open(page, 'saver');
  await page.waitForTimeout(900); // the live flame would start after 400 ms
  await expect(page.locator('main [data-fire="still"]')).toHaveCount(1);
});

for (const [width, text] of [[390, 1], [320, 1], [320, 2]] as const)
  test(`a brother's name stays on one line at ${width}px, ${text * 100}%`, async ({ page }) => {
    await open(page, 'offline', text, width);
    expect(await page.locator('.who').evaluateAll((all) => all.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size; }))).toEqual([1, 1]);
  });
