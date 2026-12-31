import { expect, type Browser, type Page } from '@playwright/test';
import { BASE } from './base';
import { test } from './signal';
import { homeThatKnowsHim } from './phone-has';
import { waitsHere } from './jobs-kept';

/** F514 (X-04): a Respect or Solidarity with no signal looked saved on the wall and was lost without a word. Now it is kept, he is told, and it goes once. Needs the database. */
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
const saved = async (page: Page, id: string) => (await call(page, '/api/feed')).posts.find((p: { id: string }) => p.id === id);

test('on the wall: kept on his phone, he is told, it goes once when there is an answer, and a newer press takes its place', async ({ page, browser }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'rg'); await homeThatKnowsHim(page); await page.waitForLoadState('networkidle');
  let sent: string[] = [], dead = true;
  await page.route('**/api/posts/*/react', (r) => { sent.push(r.request().postData() ?? ''); return dead ? r.abort() : r.continue(); });
  await button(page, p.body).click();
  await expect(page.locator('[data-notice="react"]')).toContainText('is kept on this phone and goes once');
  await expect(button(page, p.body)).toHaveAttribute('aria-pressed', 'true');
  expect(await waitsHere(page)).toEqual([{ job: `react:${p.id}:respect`, no: undefined }]); expect((await saved(page, p.id)).myRespect).toBe(false);
  // he changes his mind, still with no answer: one thing waits, the newer one; and again
  await button(page, p.body).click(); await expect(button(page, p.body)).toHaveAttribute('aria-pressed', 'false'); await expect.poll(async () => sent.length).toBe(2); await expect.poll(async () => (await waitsHere(page)).length).toBe(1);
  await button(page, p.body).click(); await expect.poll(async () => sent.length).toBe(3); await expect.poll(async () => (await waitsHere(page)).length).toBe(1);
  // opened again with an answer: it goes by itself, once, and his button is on
  dead = false; sent = []; await page.goto('/?screen=home');
  await expect.poll(async () => (await saved(page, p.id)).myRespect, { timeout: 15_000 }).toBe(true);
  await expect(button(page, p.body)).toHaveAttribute('aria-pressed', 'true'); await expect.poll(() => waitsHere(page)).toEqual([]);
  expect(sent).toEqual([JSON.stringify({ kind: 'respect', on: true })]);
});

test('MCSA says no: the button goes back, he is told, and nothing waits', async ({ page, browser }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'rh'); await homeThatKnowsHim(page); await page.waitForLoadState('networkidle');
  await page.route('**/api/posts/*/react', (r) => r.fulfill({ status: 404, json: { ok: false, reason: 'not_found' } }));
  await button(page, p.body, 'solidarity').click();
  await expect(page.locator('[data-notice="reactLost"]')).toContainText('the button is back as it was');
  await expect(button(page, p.body, 'solidarity')).toHaveAttribute('aria-pressed', 'false'); expect(await waitsHere(page)).toEqual([]);
});

test('on the post itself: kept, told, listed under "Not sent yet", and he can take it back there', async ({ page, browser }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const p = await postBy(browser); await man(page, 'ri'); await homeThatKnowsHim(page); await page.goto('/posts/' + p.id);
  await page.route('**/api/posts/*/react', (r) => r.abort());
  const respect = page.locator('[data-action="n8.respect"]'); await respect.click();
  await expect(page.getByText('It goes once, by itself, when you have signal.')).toBeVisible(); await expect(respect).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/settings/waiting'); const link = page.getByRole('link', { name: /Respect for a post/ }); await expect(link).toBeVisible();
  await link.click(); await page.waitForURL('**/posts/' + p.id);
  await page.getByRole('button', { name: /^Take it back/ }).click(); await expect.poll(() => waitsHere(page)).toEqual([]);
  await expect(respect).toHaveAttribute('aria-pressed', 'false');
  // pressed again with no answer; then MCSA answers: it goes from here, and the button is on
  await respect.click(); await expect.poll(async () => (await waitsHere(page)).length).toBe(1); await page.unroute('**/api/posts/*/react');
  await page.getByRole('button', { name: 'Send what waits' }).click(); await expect.poll(async () => (await saved(page, p.id)).myRespect).toBe(true);
  await expect(respect).toHaveAttribute('aria-pressed', 'true'); expect(await waitsHere(page)).toEqual([]);
});
