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

/** L1506 and L1507: the huddle, the goal and the awards. */
const later = new Date(Date.now() + 2 * 864e5).toISOString();
const huddle = { state: 'upcoming', startsAt: later, opener: { me: true, handle: 'synthetic_me' }, crew: { id: ID, name: crew.name }, messages: [], mayClose: false };
const awards = { state: 'on', on: true, next: later.slice(0, 10), given: [{ handle: 'synthetic_me', me: true, name: 'The Steady One' }, { handle: 'synthetic_thabo', me: false, name: 'First to Ask' }], suggest: { men: [{ handle: 'synthetic_thabo', pick: '' }], names: ['The Steady One', 'First to Ask'] } };
async function sub(page: Page, path: string, goal: typeof crew.goal | null = crew.goal, text = 1, width = 390) {
  await page.setViewportSize({ width, height: 780 });
  await page.addInitScript((a) => { localStorage.setItem('mcsa.mode.v1', 'offline'); localStorage.setItem('mcsa.access.v1', a); }, JSON.stringify({ textScale: text }));
  const sent: unknown[] = [];
  await page.route(/\/api\/crews/, (r) => { const u = new URL(r.request().url()).pathname; if (r.request().method() === 'POST') sent.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true, ...(u.endsWith('/huddle') ? { huddle } : u.endsWith('/awards') ? { awards } : { crew: { ...crew, goal } }) } }); });
  await page.goto(`/crews/${ID}${path}`); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page);
  return sent;
}
const size = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));

test('huddle: one fire, the three questions are the large words, and passing his turn is still a button', async ({ page }) => {
  await sub(page, '/huddle');
  await expect(page.locator('main [data-fire]')).toHaveCount(1);
  await expect(page.locator('.asks li')).toHaveCount(3);
  expect(await size(page, '.asks li')).toBeGreaterThanOrEqual(27);
  for (const name of ["I can't open this one", 'Add to my calendar']) expect((await page.getByRole('button', { name }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
});

test('goal: every goal to pick is a button in reach, and pressing one still sends it', async ({ page }) => {
  const sent = await sub(page, '/goal', null);
  const picks = page.locator('.pick'); expect(await picks.count()).toBeGreaterThan(2);
  for (const b of await picks.all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const words = (await picks.first().textContent())!.trim(); await picks.first().click();
  await expect.poll(() => JSON.stringify(sent)).toContain(words);
});

for (const path of ['', '/huddle', '/goal', '/awards', '/awards/suggest'])
  test(`${path || 'crew'}: at the largest text no section heading is bigger than the page title`, async ({ page }) => {
    await sub(page, path, crew.goal, 2, 320);
    const h1 = await size(page, 'main h1');
    expect(await page.locator('main h2, main legend').evaluateAll((all, max) => all.filter((e) => parseFloat(getComputedStyle(e).fontSize) > max).map((e) => e.textContent), h1)).toEqual([]);
  });
