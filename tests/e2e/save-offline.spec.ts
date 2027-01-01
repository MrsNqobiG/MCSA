import { expect, type Browser, type Page } from '@playwright/test';
import { BASE } from './base';
import { test } from './signal';
import { homeThatKnowsHim } from './phone-has';
import { waitsHere } from './jobs-kept';

/** F516 (X-04, A17): saving a post with no signal was refused, and a kept Respect showed as off on Wins. Now both wait on his phone and show as he left them. Needs the database. */
const call = (page: Page, path: string, body?: unknown) => page.evaluate(async ([p, b]) => {
  const r = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return (await r.json().catch(() => null));
}, [path, body] as const);
async function man(page: Page, prefix: string) {
  await page.goto('/help');
  expect(await call(page, '/api/auth/signup', { handle: prefix + '_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toMatchObject({ ok: true });
}
async function postBy(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE }), page = await ctx.newPage(); await man(page, 'rf');
  const body = 'a synthetic day ' + Math.random().toString(36).slice(2, 10), id = (await call(page, '/api/posts', { roomId: 'father', body })).postId as string;
  await ctx.close(); return { body, id };
}
const button = (page: Page, body: string, what = 'respect') => page.locator('[data-action="p.open"]', { hasText: body }).locator('xpath=..').locator(`[data-action="p.${what}"]`);
const saved = async (page: Page, id: string) => (await call(page, '/api/saved')).posts.some((p: { id: string }) => p.id === id) as boolean;


const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;

test('on the wall: a post he saves is kept on his phone, he is told, and it is in Saved once there is an answer', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'sg'); await homeThatKnowsHim(page); await page.waitForLoadState('networkidle');
  let dead = true, sent: string[] = [];
  await page.route('**/api/saved', (r) => { if (r.request().method() !== 'POST') return r.continue(); sent.push(r.request().postData() ?? ''); return dead ? r.abort() : r.continue(); });
  await button(page, p.body, 'save').click();
  await expect(page.locator('[data-notice="react"]')).toContainText('is kept on this phone and goes once');
  await expect(button(page, p.body, 'save')).toHaveAttribute('aria-pressed', 'true');
  expect(await waitsHere(page)).toEqual([{ job: `save:${p.id}`, no: undefined }]); expect(await saved(page, p.id)).toBe(false);
  // taken out again, and in again, still with no answer: one thing waits, the newest
  await button(page, p.body, 'save').click(); await expect(button(page, p.body, 'save')).toHaveAttribute('aria-pressed', 'false');
  await button(page, p.body, 'save').click(); await expect(button(page, p.body, 'save')).toHaveAttribute('aria-pressed', 'true'); await expect.poll(async () => (await waitsHere(page)).length).toBe(1);
  dead = false; sent = []; await page.goto('/?screen=home');
  await expect.poll(() => saved(page, p.id), { timeout: 15_000 }).toBe(true);
  await expect(button(page, p.body, 'save')).toHaveAttribute('aria-pressed', 'true'); await expect.poll(() => waitsHere(page)).toEqual([]);
  expect(sent).toEqual([JSON.stringify({ postId: p.id, on: true })]);
});

test('on the post itself: kept and said so, never "Saved." before it is, and he can take it back', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'sh'); await homeThatKnowsHim(page); await page.goto('/posts/' + p.id);
  await page.route('**/api/saved', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  const keep = page.locator('[data-action="n8.save"]'); await keep.click();
  await expect(page.getByText('It goes once, by itself, when you have signal.')).toBeVisible(); await expect(keep).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^Saved\. /)).toHaveCount(0);
  await page.getByRole('button', { name: /^Take it back/ }).click(); await expect.poll(() => waitsHere(page)).toEqual([]); await expect(keep).toHaveAttribute('aria-pressed', 'false');
  await keep.click(); await expect.poll(async () => (await waitsHere(page)).length).toBe(1); await page.unroute('**/api/saved');
  await page.getByRole('button', { name: 'Send what waits' }).click(); await expect.poll(() => saved(page, p.id)).toBe(true); await expect(keep).toHaveAttribute('aria-pressed', 'true');
});

test('MCSA says no: the button stays as it was, he is told, and nothing waits', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'sj'); await homeThatKnowsHim(page); await page.waitForLoadState('networkidle');
  await page.route('**/api/saved', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 404, json: { ok: false, reason: 'not_found' } }) : r.continue()));
  await button(page, p.body, 'save').click(); await expect(page.getByText("That didn't save.")).toBeVisible();
  expect(await waitsHere(page)).toEqual([]);
});

test('Wins: a Respect that waits is still on when the wall is opened again', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this test DID NOT RUN');
  const ctx = await browser.newContext({ baseURL: BASE }), his = await ctx.newPage(); await man(his, 'sk');
  const body = 'a synthetic win ' + Math.random().toString(36).slice(2, 10); expect(await call(his, '/api/wins', { body, theme: 'Fatherhood', othersCanTry: false })).toMatchObject({ ok: true }); await ctx.close();
  await man(page, 'sl'); await homeThatKnowsHim(page); await page.route('**/api/posts/*/react', (r) => r.abort());
  const respect = page.locator('li', { hasText: body }).getByRole('button', { name: /Respect/ });
  await page.goto('/wins'); await respect.click(); await expect(respect).toHaveAttribute('aria-pressed', 'true'); await expect.poll(async () => (await waitsHere(page)).length).toBe(1);
  await page.goto('/wins'); await expect(respect).toHaveAttribute('aria-pressed', 'true');
});
