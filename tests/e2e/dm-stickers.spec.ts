import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** A6 in a conversation (L1133): one tap sends the words, on the real server. Synthetic accounts only. */
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const call = (p: Page, url: string, data: unknown) => p.request.post(url, { data, headers: { origin: new URL(p.url()).origin } }).then((r) => r.json());
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}
async function talking(a: Page, b: Page) {
  const me = name('sa_'), bro = name('sb_');
  await signup(a, me); await signup(b, bro);
  await call(a, '/api/posts', { roomId: 'father', body: 'me one' });
  const top = await call(a, '/api/posts', { roomId: 'father', body: 'me two' });
  await call(b, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.postId });
  const asked = await call(a, '/api/dm/requests', { handle: bro, note: 'first line' });
  const { threadId } = await call(b, '/api/dm/requests/' + asked.requestId, { say: 'yes' });
  return { me, bro, url: '/messages/' + threadId };
}
const open = async (page: Page) => { await page.getByRole('button', { name: 'Use a sticker' }).click(); await expect(page.getByRole('dialog', { name: 'Answer without words' })).toBeVisible(); await settled(page); };

test('one tap sends a sticker; what he was writing stays; the other man gets the same words', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'needs the database'); test.slow();
  await page.setViewportSize({ width: 320, height: 640 });
  const ctx = await browser.newContext(), b = await ctx.newPage(), { bro, url } = await talking(page, b);
  await page.goto(url);
  const box = page.getByLabel(`Message ${bro}`);
  await expect(async () => { await box.fill('half a thought'); await expect(page.locator('main button', { hasText: /^Send$/ })).toBeEnabled({ timeout: 1000 }); }).toPass();
  await open(page);
  const sheet = page.getByRole('dialog');
  await expect(sheet.locator('[data-screen-code="A6"] button')).toHaveCount(7);
  expect((await new AxeBuilder({ page }).include('[role=dialog]').analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await sheet.getByRole('button', { name: 'Stay standing' }).click();
  await expect(page.getByRole('status')).toHaveText('Sticker sent.');
  await expect(page.locator('li.mine .sticker')).toHaveText(['Stay standing']);
  await expect(box).toHaveValue('half a thought');
  await b.goto(url);
  await expect(b.locator('li:not(.mine) .sticker')).toHaveText(['Stay standing']);
  await ctx.close();
});

test('a phone that keeps nothing, and the answer got lost: tapped again, the sticker lands once', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'needs the database'); test.slow();
  const ctx = await browser.newContext(), { url } = await talking(page, await ctx.newPage()), refs: string[] = [];
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }));
  let lose = true;
  await page.context().route(/\/api\/dm\/[0-9a-f-]+$/, async (r) => {
    if (r.request().method() !== 'POST') return r.fallback();
    refs.push(r.request().postDataJSON().clientRef);
    if (!lose) return r.fallback();
    lose = false; await r.fetch(); await r.abort();
  });
  await page.goto(url); await expect(page.getByRole('button', { name: 'Use a sticker' })).toBeVisible();
  for (const said of [/Sending the same sticker again is safe/, /Sticker sent/]) { await open(page); await page.getByRole('dialog').getByRole('button', { name: 'Respect' }).click(); await expect(page.getByRole('status')).toContainText(said); }
  expect(new Set(refs).size, 'the same one-time reference').toBe(1); expect(refs).toHaveLength(2);
  await expect(page.locator('li.mine .sticker')).toHaveText(['Respect']);
  await ctx.close();
});

test('with a pro there are no stickers, and the same words stay plain words', async ({ page }) => {
  const id = '00000000-0000-4000-8000-000000000001', m = { id, mine: false, body: 'Respect', createdAt: new Date().toISOString(), edited: false, deleted: false, mark: null, editFor: 0 };
  let met = 'expert';
  await page.context().route(/\/api\/dm\/[0-9a-f-]+/, (r) => r.fulfill({ json: { ok: true, me: '00000000-0000-4000-8000-000000000009', threadId: id, handle: 'synthetic_other', met, blocked: false, readOnly: false, earlier: false, messages: [m] } }));
  for (const [as, n] of [['expert', 0], ['reached_out', 0], ['crew', 1]] as const) {
    met = as; await page.goto('/messages/' + id);
    await expect(page.getByLabel('Message synthetic_other')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use a sticker' }), as).toHaveCount(n);
    await expect(page.locator('.sticker'), as).toHaveCount(n);
  }
});
