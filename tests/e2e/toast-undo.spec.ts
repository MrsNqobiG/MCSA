import { test, expect, type Page, type Browser } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** X-21 (F217) — after a press that can be turned back, the line that says what happened carries "Undo". It really goes back, on the server; it waits for a finger or a key; and it never says done when it was not. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'wl_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle, ctx };
}
test.beforeEach(async ({ request }) => { test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN'); });

test('his post: saved, replies and counts each go back with Undo, read again from the server; 320 px, dark, by keyboard', async ({ browser, baseURL }) => {
  test.setTimeout(60_000); const a = await man(browser, baseURL!), page = a.page; await page.setViewportSize({ width: 320, height: 640 }); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  const made = await send(page, 'POST', '/api/posts', { roomId: 'money', body: 'Undo words of ' + a.handle }); expect(made.status).toBe(200);
  const id = made.body.postId as string; await page.goto('/posts/' + id, { waitUntil: 'networkidle' });
  const now = async () => { const p = (await send(page, 'GET', '/api/posts/' + id)).body.post; return [p.mySaved, p.replies, p.own.showCounts]; };
  const before = await now(), said = page.locator('[data-kit="toaster"]'), undo = said.getByRole('button', { name: 'Undo' });
  const save = page.locator('[data-action="n8.save"]');
  await save.focus(); await page.keyboard.press('Enter'); await expect(said).toContainText('Saved.'); expect((await now())[0]).toBe(true);
  expect(await undo.evaluate((b) => (b as HTMLElement).offsetHeight)).toBeGreaterThanOrEqual(48);
  await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await undo.focus(); await page.waitForTimeout(11_000); await expect(undo).toBeFocused(); // it does not leave while he is on it
  await page.keyboard.press('Enter'); await expect(said).toContainText('Undone.'); expect(await now()).toEqual(before); await expect(save).toBeFocused(); // and he is back where he was
  for (const name of ['mj11.toggleReplies', 'mj11.toggleCounts']) {
    await page.locator('[data-action="n8.more"]').click(); await page.locator(`[data-action="${name}"]`).click(); await expect(undo).toBeVisible(); expect(await now()).not.toEqual(before);
    await undo.click(); await expect(undo).toHaveCount(0); await expect.poll(now).toEqual(before);
  }
  // no signal at the moment he presses Undo: it says so, and what he sees is what the server holds
  await save.click(); await expect(undo).toBeVisible(); await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  // F516: a save waits on his phone, and is not called undone before MCSA has it; a switch that can't wait says that it did not go
  await undo.click(); await expect(page.locator('[data-waiting] [role="status"]')).toContainText('this is kept on your phone'); await expect(said).not.toContainText('Undone.'); await expect(save).toHaveAttribute('aria-pressed', 'false'); expect((await now())[0]).toBe(true);
  await page.locator('[data-action="n8.more"]').click(); await page.locator('[data-action="mj11.toggleReplies"]').click(); await expect(said).toContainText("MCSA didn't answer"); await page.unrouteAll();
  await a.ctx.close();
});

test('a shoutout shown on the wall by mistake goes back to where it was with one press', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); // a shoutout goes between a man and his grootman; the pairing is written here
  await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [a.handle, b.handle]); await db.end();
  expect((await send(b.page, 'POST', '/api/shoutouts', { to: a.handle, line: 'Good man' })).status).toBe(200);
  await a.page.goto('/shoutouts'); const card = a.page.locator('[data-shoutout]'), said = a.page.locator('[data-kit="toaster"]');
  await card.getByRole('button', { name: 'Show on the Wins wall' }).click(); await expect(card).toHaveAttribute('data-shown-on', 'wall');
  await said.getByRole('button', { name: 'Undo' }).click(); await expect(card).toHaveAttribute('data-shown-on', 'private');
  await a.page.reload(); await expect(card).toHaveAttribute('data-shown-on', 'private');
  await a.ctx.close(); await b.ctx.close();
});
