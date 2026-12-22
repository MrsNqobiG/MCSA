import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/** L608 (W7, A6): a sticker sent on a real post is saved; it shows in "Recently used"; an expert is refused by the server. */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser, role: 'member' | 'expert' = 'member') {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'sk_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: role === 'member' ? [true, true, false, false] : [false, false, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}

test('a member sends a sticker on a real post: saved, and listed under "Recently used"', async ({ browser }) => {
  const a = await newMan(browser), b = await newMan(browser);
  const body = 'Sticker me ' + Math.random().toString(36).slice(2, 8);
  const postId = (await call(a.page, '/api/posts', { roomId: 'father', body })).json.postId as string;
  await Promise.all([b.page.waitForResponse((r) => r.url().endsWith('/api/feed')), b.page.goto('/?screen=home')]);
  await b.page.locator('[data-action="p.open"]', { hasText: body }).locator('xpath=..').locator('[data-action="p.sticker"]').click();
  await b.page.locator('[data-action="s.pick"]', { hasText: 'Respect' }).click();
  const sent = b.page.waitForResponse((r) => r.url().endsWith(`/api/posts/${postId}/sticker`));
  await b.page.locator('[data-action="s.send"]').nth(3).click();
  expect((await sent).status()).toBe(200);
  // L623 (Feaster audit point 4, operator 7 Nov: every action gets an honest success state): he is told it was sent
  await expect(b.page.locator('[data-host-screen="info"]')).toContainText('Sticker sent');
  expect((await call(b.page, '/api/stickers')).json.recent).toEqual(['Respect · 4']);
  // L625: the feed carries the count per category (never who sent it)
  const fp = ((await call(a.page, '/api/feed')).json.posts as { id: string; stickers: { label: string; n: number }[] }[]).find((x) => x.id === postId)!;
  expect(fp.stickers).toEqual([{ label: 'Respect', n: 1 }]);
  await a.ctx.close(); await b.ctx.close();
});

test('the server refuses an expert\'s sticker', async ({ browser }) => {
  const a = await newMan(browser), ex = await newMan(browser, 'expert');
  const postId = (await call(a.page, '/api/posts', { roomId: 'father', body: 'a post ' + Math.random() })).json.postId as string;
  expect((await call(ex.page, `/api/posts/${postId}/sticker`, { category: 'Respect', number: 1 })).status).toBe(403);
  await a.ctx.close(); await ex.ctx.close();
});
