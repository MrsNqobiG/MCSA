import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1511 to L1514: the Wins wall, Pass it down, his shoutouts and the weekly Fireside. Sizes, contrast and targets are in fire-wins, fire-pass and fire-together. */
test.use({ serviceWorkers: 'block' });
const at = (h: number) => new Date(Date.now() - h * 3600e3).toISOString(), ID = '00000000-0000-4000-8000-000000000001';
const bars = (page: Page) => page.locator('main :is(a, button)').evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().width > 280 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.textContent!.trim()));
async function open(page: Page, url: string) { await page.goto(url); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page); }

test('Wins wall: the marked theme is underlined, not only coloured, and pressing another still asks for it', async ({ page }) => {
  const asked: string[] = [];
  await page.route('**/api/wins*', (r) => { asked.push(new URL(r.request().url()).searchParams.get('theme') ?? ''); return r.fulfill({ json: { ok: true, items: [], shoutouts: [], more: null } }); });
  await open(page, '/wins');
  const all = page.getByRole('button', { name: 'All', exact: true }), one = page.getByRole('button', { name: 'Fatherhood' });
  await expect(all).toHaveCSS('text-decoration-line', 'underline'); await expect(one).toHaveCSS('text-decoration-line', 'none');
  await one.click(); await expect(one).toHaveAttribute('aria-pressed', 'true'); await expect(one).toHaveCSS('text-decoration-line', 'underline');
  await expect.poll(() => asked.at(-1)).toBe('Fatherhood');
});

test('Pass it down: the one bar is his own question; answering is a link-sized button that opens the box', async ({ page }) => {
  await page.route('**/api/pass-it-down*', (r) => r.fulfill({ json: { ok: true, more: null, items: [{ id: ID, handle: 'synthetic_1', mine: false, body: 'How did you learn to cook?', at: at(1), edited: false, open: true, moreAnswers: false, answers: [] }] } }));
  await open(page, '/pass-it-down');
  expect(await bars(page)).toEqual(['Post question']);
  const go = page.getByRole('button', { name: 'Answer him' }); expect((await go.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await go.click(); await expect(page.getByLabel('Your answer')).toBeVisible();
});

test('his shoutouts: where one shows is three rows and one is marked by shape; pressing another still changes it', async ({ page }) => {
  let on = 'private'; const sent: unknown[] = [];
  await page.route('**/api/shoutouts**', (r) => { if (r.request().method() === 'PATCH') { sent.push(r.request().postDataJSON()); on = r.request().postDataJSON().shownOn; return r.fulfill({ json: { ok: true, shownOn: on } }); }
    return r.fulfill({ json: { ok: true, received: [{ id: 's1', from: 'synthetic_sipho', line: 'You showed up.', reason: null, shownOn: on, at: at(2) }], sent: [], people: [], anyone: false } }); });
  await open(page, '/shoutouts');
  const rings = () => page.locator('.got .chip').evaluateAll((all) => all.map((e) => getComputedStyle(e, '::before').boxShadow.includes(' 6px')));
  expect(await rings()).toEqual([true, false, false]);
  await page.getByRole('button', { name: 'Show on my profile' }).click();
  await expect.poll(() => sent).toEqual([{ shownOn: 'profile' }]); await expect.poll(rings).toEqual([false, true, false]);
});

test('weekly Fireside: one fire, higher while it is on, and the three questions are the large words', async ({ page }) => {
  for (const state of ['upcoming', 'live']) {
    await page.unrouteAll();
    await page.route('**/api/rooms/fs-a/weekly', (r) => r.fulfill({ json: { ok: true, room: { id: 'fs-a', name: 'Synthetic Fireside' }, words: [], weekly: { state, held: true, day: 'Friday', time: '19:00', questions: ['How was your week?', 'What helped?', 'What is next?'], startsAt: at(state === 'live' ? 0.5 : -48), openedAt: at(0.4), endsAt: at(-0.5) } } }));
    await open(page, '/firesides/ritual?room=fs-a');
    await expect(page.locator('main [data-fire]')).toHaveCount(1);
    await expect(page.locator('.asks li')).toHaveText(['How was your week?', 'What helped?', 'What is next?']);
    expect(await page.locator('.asks li').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(27);
    await expect(page.locator('main')).toContainText(state === 'live' ? 'It is on now' : 'The next one is on'); // said in words, not by the fire alone
  }
});
