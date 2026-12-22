import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';
import AxeBuilder from '@axe-core/playwright';

/**
 * L600 (W1, A16 Search): the box filters on the phone. Signed in, a real post another man wrote is found by a word in
 * it; the room list narrows as he types; nothing found says so; no request leaves the phone while he types.
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser, prefix: string) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = prefix + '_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return { ctx, page, handle };
}

const results = (page: Page) => page.locator('[data-screen-label="A16 Search"] [data-action="r.open"]');
const box = (page: Page) => page.locator('[data-screen-label="A16 Search"] input');

test('signed in: typing filters rooms and finds another man\'s real post by a word in it; nothing leaves the phone', async ({ browser }) => {
  const a = await newMan(browser, 'sa');
  const b = await newMan(browser, 'sb');
  const word = 'kwaito' + Math.random().toString(36).slice(2, 7);
  expect((await call(a.page, '/api/posts', { roomId: 'father', body: `Played ${word} with my boy tonight` })).status).toBe(200);

  await Promise.all([b.page.waitForResponse((r) => r.url().endsWith('/api/feed')), b.page.goto('/?screen=home')]);
  await b.page.locator('[data-action="goSearch"]').click();
  await expect(box(b.page)).toBeVisible();
  await expect(box(b.page)).toHaveAccessibleName(/search/i);

  const sent: string[] = [];
  b.page.on('request', (r) => { if (r.url().includes('/api/')) sent.push(r.url()); });
  await box(b.page).fill('fath');
  await expect(results(b.page).first()).toContainText('Fatherhood');
  for (const t of await results(b.page).allTextContents()) expect(t.toLowerCase()).toContain('fath');

  await box(b.page).fill(word);
  await expect(results(b.page)).toHaveCount(1);
  await expect(results(b.page).first()).toContainText(word);
  await expect(results(b.page).first()).toContainText(a.handle);

  await box(b.page).fill('zzqx-nothing');
  await expect(results(b.page)).toHaveCount(1);
  await expect(results(b.page).first()).toContainText('Nothing matches');
  expect(sent).toEqual([]); // typing asked the server for nothing

  // the Majita tab lists the man who wrote it, from what the phone already holds
  await box(b.page).fill(a.handle);
  await b.page.locator('[data-action="st.pick"]', { hasText: 'Majita' }).click();
  await expect(results(b.page).first()).toContainText(a.handle);
  await a.ctx.close(); await b.ctx.close();
});

test('a post in the Better Man Journey room is never found by search, even by a man in that room', async ({ browser }) => {
  const m = await newMan(browser, 'sg');
  const word = 'quietword' + Math.random().toString(36).slice(2, 7);
  expect((await call(m.page, '/api/rooms/join', { roomId: 'bmj' })).status).toBe(200);
  expect((await call(m.page, '/api/posts', { roomId: 'bmj', body: `Something hard ${word}` })).status).toBe(200);
  await Promise.all([m.page.waitForResponse((r) => r.url().endsWith('/api/feed')), m.page.goto('/?screen=search')]);
  await box(m.page).fill(word);
  await expect(results(m.page)).toHaveCount(1);
  await expect(results(m.page).first()).toContainText('Nothing matches');
  await m.ctx.close();
});

test('signed out: the design\'s demo rows filter the same way', async ({ page }) => {
  await page.goto('/?screen=home');
  await page.locator('[data-action="goSearch"]').click();
  await box(page).fill('sleep');
  await expect(results(page).first()).toBeVisible();
  for (const t of await results(page).allTextContents()) expect(t.toLowerCase()).toContain('sleep');
  await page.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="goSearch"]').click();
  await expect(box(page)).toHaveValue(''); // a fresh search starts empty
});

test('F33: a post this phone has not got is found by the button, and opens; the words go only when he presses it, and never in an address', async ({ browser }) => {
  const a = await newMan(browser, 'sf'), b = await newMan(browser, 'sh');
  const word = 'oldword' + Math.random().toString(36).slice(2, 7);
  const id = (await call(a.page, '/api/posts', { roomId: 'father', body: `Said long ago ${word} ` + 'x'.repeat(120) })).json.postId;
  await b.page.setViewportSize({ width: 320, height: 640 });
  await b.page.route('**/api/feed', (r) => r.fulfill({ json: { ok: true, posts: [] } }));
  await b.page.goto('/?screen=search');
  const sent: { url: string; body: string | null }[] = [];
  b.page.on('request', (r) => { if (r.url().includes('/api/search') || r.url().includes(word)) sent.push({ url: new URL(r.url()).pathname, body: r.postData() }); });
  await box(b.page).fill(word);
  const all = b.page.getByRole('region', { name: 'All posts' });
  await expect(all).toContainText('Only this button sends your words to MCSA.');
  expect(sent).toEqual([]);
  // no answer: it says so, and he can press again
  await b.page.route('**/api/search', (r) => r.abort());
  await all.getByRole('button', { name: 'Look through all posts' }).click();
  await expect(all.getByRole('status')).toContainText('We could not look through all posts.');
  await b.page.unroute('**/api/search'); sent.length = 0;
  await all.getByRole('button', { name: 'Look through all posts' }).click();
  await expect(all.getByRole('status')).toHaveText('1 post has these words.');
  expect(sent).toEqual([{ url: '/api/search', body: JSON.stringify({ words: word }) }]);
  expect(await b.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page: b.page }).include('[data-screen-label="A16 Search"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  // other words in the box: the old answer is not shown under them
  await box(b.page).fill(word + 'z');
  await expect(all.locator('[data-action="foundPost"]')).toHaveCount(0);
  await all.getByRole('button', { name: 'Look through all posts' }).click();
  await expect(all.getByRole('status')).toHaveText('No post you can see has these words.');
  await box(b.page).fill(word);
  await all.getByRole('button', { name: 'Look through all posts' }).click();
  await all.locator('[data-action="foundPost"]').click();
  await expect(b.page).toHaveURL(new RegExp('/posts/' + id));
  await expect(b.page.locator('main')).toContainText(word);
  expect((await call(b.page, '/api/search', { words: 'x' })).status).toBe(400);
  await a.ctx.close(); await b.ctx.close();
});

test('F33: signed out, the search over all posts is refused by the server and not offered', async ({ page }) => {
  await page.goto('/?screen=search');
  await box(page).fill('sleep');
  await expect(page.locator('[data-action="searchAll"]')).toHaveCount(0);
  expect((await call(page, '/api/search', { words: 'sleep' })).status).toBe(401);
});
