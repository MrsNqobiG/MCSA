import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';

/** F299: the last man's messages are still on this phone, his sign-in run out, and another man is signed in. With a slow line or none, nothing he does goes under the last man's name, and nothing of the last man's is shown to him. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'wh_' + Math.random().toString(36).slice(2, 10), main = (p: Page) => p.locator('main');
const LAST = 'The last line of the first man';
const db = async <T>(sql: string, v: unknown[]) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(sql, v)).rows as T[]; } finally { await c.end(); } };
const blocks = async (by: string, him: string) => (await db('SELECT 1 FROM operational.dm_blocks x JOIN operational.accounts a ON a.id = x.blocker_id JOIN operational.accounts b ON b.id = x.blocked_id WHERE a.handle = $1 AND b.handle = $2', [by, him])).length;
const join = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [handle, PASS])).toBe(200); };
const signedIn = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); };
/** A's inbox is kept here and his sign-in ran out; B has just signed in, and no page has asked about messages since */
async function newMan(page: Page, context: BrowserContext, first?: (bro: string) => Promise<void>) {
  const a = name(), b = name(), bro = name(); await join(page, bro); await context.clearCookies(); await join(page, b); await context.clearCookies(); await page.evaluate(() => localStorage.clear());
  await join(page, a); await signedIn(page, a); await page.waitForLoadState('networkidle');
  await context.route('**/api/dm', async (r) => { if (r.request().method() !== 'GET') return r.fallback(); const res = await r.fetch(), body = await res.json(); if (body.me) body.threads = [{ id: '11111111-1111-4111-8111-111111111111', handle: 'made_up_brother', state: 'open', last: LAST, lastAt: new Date().toISOString(), unread: 0, mine: false }]; await r.fulfill({ response: res, json: body }); });
  await page.goto('/messages'); await expect(main(page)).toContainText(LAST);
  await expect.poll(() => page.evaluate(async () => new Promise<number>((ok) => { const r = indexedDB.open('mcsa-messages'); r.onsuccess = () => { const c = r.result.transaction('entries').objectStore('entries').count(); c.onsuccess = () => { r.result.close(); ok(c.result); }; }; }))).toBeGreaterThan(0);
  if (first) { expect(await page.evaluate(async (h) => (await fetch('/api/dm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ block: h, on: true }) })).status, bro)).toBe(200); await first(bro); }
  await context.unroute('**/api/dm'); await page.goto('/works-offline.html'); await context.clearCookies();
  await page.evaluate(async ([handle, passphrase]) => { await fetch('/signin', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ handle, passphrase }) }); }, [b, PASS]); // the page it leads to never came
  return { a, b, bro };
}
const slowLine = (context: BrowserContext) => context.route((u) => u.pathname.startsWith('/api/dm'), async (r) => { await new Promise((ok) => setTimeout(ok, 3000)); await r.continue().catch(() => {}); });
const block = async (page: Page) => { await page.locator('[data-action="n10.block"]').click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Block', exact: true }).click(); };

test('a slow line: he blocks a man, and it is his own block, the first time he presses', async ({ page, context }) => {
  const { a, b, bro } = await newMan(page, context); await slowLine(context); await page.goto('/safety/block?handle=' + bro); await page.waitForTimeout(2000); const state = page.locator('[data-block-state]');
  await block(page); await expect(state.filter({ hasText: /./ }).and(page.locator(':not([data-block-state="ask"])'))).toBeVisible({ timeout: 25_000 }); expect.soft(await state.getAttribute('data-block-state'), 'the first press').toBe('blocked'); await expect.soft(page.locator('body')).not.toContainText('Someone else');
  if ((await state.getAttribute('data-block-state')) !== 'blocked') { await block(page); await page.waitForTimeout(8000); expect.soft(await state.getAttribute('data-block-state'), 'the second press').toBe('blocked'); }
  expect([await blocks(b, bro), await blocks(a, bro)]).toEqual([1, 0]);
});
test('no signal: he is not told that it waits, or that somebody else is signed in; with signal the same page blocks him', async ({ page, context }) => {
  const { a, b, bro } = await newMan(page, context); await page.goto('/safety/block?handle=' + bro, { waitUntil: 'commit' }); await expect(page.locator('[data-action="n10.block"]')).toBeEnabled(); await context.route('**/api/**', (r) => r.abort()); await page.reload(); await expect(page.locator('[data-action="n10.block"]')).toBeEnabled();
  await block(page); await expect(page.locator('[data-block-state]')).toHaveAttribute('data-block-state', 'failed'); await expect(page.locator('body')).not.toContainText('Someone else');
  await context.unroute('**/api/**'); await block(page); await expect(page.locator('[data-block-state]')).toHaveAttribute('data-block-state', 'blocked'); expect([await blocks(b, bro), await blocks(a, bro)]).toEqual([1, 0]);
});
test('a slow line: his report is his own', async ({ page, context }) => {
  const { b, bro } = await newMan(page, context); await slowLine(context);
  const [post] = await db<{ id: string }>(`INSERT INTO operational.posts (account_id, room_id, body) SELECT id, 'father', 'Made-up words to report' FROM operational.accounts WHERE handle = $1 RETURNING id`, [bro]);
  await page.goto('/posts/report?post=' + post.id); const sent = page.waitForResponse((r) => r.url().endsWith('/api/reports') && r.request().method() === 'POST', { timeout: 20_000 });
  await page.locator('button.cat').first().click(); await page.locator('form button[type="submit"]').click(); const r = await sent; expect(r.ok()).toBe(true); expect(JSON.parse(r.request().postData()!).as).toBe(b);
});
test('no signal: Messages does not show him the last man\'s inbox', async ({ page, context }) => {
  await newMan(page, context); await context.route('**/api/**', (r) => r.abort()); await page.goto('/messages'); await expect(main(page)).toContainText("Couldn't get your messages"); await expect(main(page)).not.toContainText(LAST);
});
test('he opened the page with signal and it went before he pressed: the block waits under his own name, and goes', async ({ page, context }) => {
  const { a, b, bro } = await newMan(page, context); const known = page.waitForResponse((r) => r.url().endsWith('/api/dm/receipts')); await page.goto('/safety/block?handle=' + bro); await known; await page.waitForTimeout(700);
  await context.route('**/api/**', (r) => r.abort()); await block(page); await expect(page.locator('[data-block-state]')).toHaveAttribute('data-block-state', 'waits');
  await context.unroute('**/api/**'); await page.evaluate(() => { dispatchEvent(new Event('online')); }); await expect.poll(() => blocks(b, bro), { timeout: 15_000 }).toBe(1); expect(await blocks(a, bro)).toBe(0);
});
test('a slow line: he takes away a mute, and it is his own that goes', async ({ page, context }) => {
  const { a, b, bro } = await newMan(page, context); const muted = async (by: string) => (await db('SELECT 1 FROM operational.mutes x JOIN operational.accounts a ON a.id = x.muter_id JOIN operational.accounts b ON b.id = x.muted_id WHERE a.handle = $1 AND b.handle = $2', [by, bro])).length;
  for (const by of [a, b]) await db('INSERT INTO operational.mutes (muter_id, muted_id) SELECT a.id, b.id FROM operational.accounts a, operational.accounts b WHERE a.handle = $1 AND b.handle = $2', [by, bro]);
  await slowLine(context); await page.goto('/settings/messages'); await page.getByRole('button', { name: 'Unmute ' + bro }).click(); await expect(page.getByRole('status').first()).toContainText(bro + ' is not muted any more', { timeout: 20_000 }); expect([await muted(b), await muted(a)]).toEqual([0, 1]);
});
test('no signal: the blocked list does not show him who the last man blocked', async ({ page, context }) => {
  const { a, b, bro } = await newMan(page, context, async (his) => { await page.goto('/settings/blocked'); await expect(main(page)).toContainText(his); });
  expect([await blocks(a, bro), await blocks(b, bro)]).toEqual([1, 0]); await context.route('**/api/**', (r) => r.abort()); await page.goto('/settings/blocked'); await expect(main(page).getByRole('button', { name: /try again/i })).toBeVisible({ timeout: 15_000 }); await expect(main(page)).not.toContainText(bro);
});
