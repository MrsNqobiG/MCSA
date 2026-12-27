import { test, expect, type Page, type Browser } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/** L977: a post the review queue has is covered from a report: the other man can't open it, its author still can, with the numbers beside it. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const page = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage(), handle = 'cv_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, true, false] })).status).toBe(200);
  return { page, handle };
}
const clean = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

test('a moderator covers it; only its author sees it, with the numbers; then it is uncovered', async ({ browser, baseURL, request }) => {
  const health = await (await request.get('/api/health')).json(); test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const him = await man(browser, baseURL!), mate = await man(browser, baseURL!);
  const body = 'synthetic: I give up, there is no point ' + him.handle, made = await send(him.page, 'POST', '/api/posts', { roomId: 'father', body }); expect(made.status).toBe(200); // the review queue has it: /moderate says so below
  const id = made.body.postId as string;
  await mate.page.goto('/posts/' + id); await expect(mate.page.locator('main[data-screen-code="N8"] .body')).toHaveText(body);
  expect((await send(mate.page, 'POST', '/api/reports', { kind: 'post', ref: id, roomId: 'father', reason: 'synthetic ' + him.handle })).status).toBe(200);

  const mod = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 720 } })).newPage(); expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=synthetic'); const card = mod.locator('article.item', { hasText: 'synthetic ' + him.handle }); await expect(card).toContainText('with the review queue');
  await expect(card.getByRole('button', { name: /^Remove/ })).toHaveCount(0); await expect(card.locator('select')).toHaveCount(0); await clean(mod); await fits(mod);
  await card.getByRole('button', { name: /^Cover it for now/ }).click(); await expect(mod.getByRole('status').filter({ hasText: 'Recorded: covered.' })).toBeVisible();

  await mate.page.reload(); await expect(mate.page.locator('main[data-screen-code="N8"]')).not.toHaveAttribute('data-state', 'loading'); await expect(mate.page.locator('main')).not.toContainText(him.handle);
  await him.page.setViewportSize({ width: 320, height: 720 }); await him.page.goto('/posts/' + id); const note = him.page.locator('[data-covered="true"]');
  await expect(note).toContainText('Only you can see this post for now'); await expect(note.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(him.page.locator('main')).not.toContainText(/distress|flag|review queue|report/i); await clean(him.page); await fits(him.page);
  await him.page.goto('/?screen=home'); const own = him.page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: him.handle }); await expect(own.locator('[data-covered]')).toContainText('Only you can see this for now.');
  await own.getByRole('button', { name: 'Read why, with numbers to call' }).click(); await expect(him.page).toHaveURL(new RegExp('/posts/' + id));

  await mod.goto('/review?why=synthetic'); await expect(mod.locator('article.item', { hasText: him.handle }).filter({ hasText: 'He still needs a person.' })).toBeVisible();
  const there = mod.locator('article.item', { hasText: him.handle }).filter({ has: mod.getByRole('button', { name: /^Uncover it/ }) }); await clean(mod); await fits(mod);
  await there.getByRole('button', { name: /^Uncover it/ }).click(); await expect(mod.getByRole('status').filter({ hasText: 'Uncovered.' })).toBeVisible();
  await mate.page.reload(); await expect(mate.page.locator('main[data-screen-code="N8"] .body')).toHaveText(body);
});
