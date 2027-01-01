import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';

/**
 * F335: MCSA says no to a request for a person. He used to be told nothing. The operator (OPERATOR_ANSWERS_2026-11-08.md): a plain line under the numbers and he can ask
 * again, and "Take him to help" for a kept one that is refused because his Crisis features is off.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'om_' + Math.random().toString(36).slice(2, 10);
const TICKETS = '**/api/crisis/tickets';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b })).status, [path, JSON.stringify(body)]);
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
async function tickets(handle: string) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query(`SELECT count(*)::int n FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1`, [handle])).rows[0].n as number; } finally { await db.end(); }
}
async function open(page: Page, screen: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await page.waitForLoadState('networkidle');
}
const line = (page: Page) => page.locator('[data-host="ticket-status"]');
const REFUSED = 'Your request did not reach the on-call team. Please call a number above now, or try again.';
const button = (page: Page) => page.getByRole('button', { name: /not safe/i }).first();
const help = async (page: Page) => { await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click(); };
async function join(page: Page) {
  const handle = name(); await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  return handle;
}
const no = (page: Page) => page.route(TICKETS, (r) => r.fulfill({ status: 400, json: { ok: false, helpUrl: '/help' } }));

test('refused: he is told under the numbers, and pressing it again sends it', async ({ page }) => {
  const handle = await join(page); await open(page, 'profile'); await no(page);
  await help(page); await button(page).click();
  await expect(line(page)).toHaveText(REFUSED); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.unroute(TICKETS); await button(page).click();
  await expect(line(page)).toContainText('Sent to the on-call team'); expect(await tickets(handle)).toBe(1);
});

for (const off of [true, false]) test('kept, and refused at a later open: he is taken to the numbers and told' + (off ? '; Crisis features is off, so he is asked, and Yes sends it' : ''), async ({ page }) => {
  const handle = await join(page); await open(page, 'profile');
  await page.route(TICKETS, (r) => r.abort()); await help(page); await button(page).click(); await expect.poll(() => waiting(page)).toBe(1);
  if (off) expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: false })).toBe(200);
  await page.goto('about:blank'); await page.unroute(TICKETS); if (!off) await no(page); // he leaves while there is no signal: a page still open tries again by itself, and hears the answer there
  await open(page, 'home');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator(off ? '[data-host="ask-now"]' : '.phone')).toContainText(off ? 'Your saved request for help was not sent: Crisis features is switched off. The numbers above work now.' : 'Your saved request for help was not sent. The numbers above work now.');
  await expect.poll(() => waiting(page), 'L946: refused for his switch only, it stays until he has answered').toBe(off ? 1 : 0); expect(await tickets(handle)).toBe(0);
  if (!off) return;
  await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => tickets(handle), { timeout: 15_000 }).toBe(1); await expect.poll(() => waiting(page)).toBe(0);
});

test('a kept one that belongs to another man is refused: the man who is here is not taken anywhere and reads nothing of it', async ({ page }) => {
  await join(page); await open(page, 'profile');
  await page.route(TICKETS, (r) => r.abort()); await help(page); await button(page).click(); await expect.poll(() => waiting(page)).toBe(1);
  await page.goto('about:blank'); await page.unroute(TICKETS); await page.route(TICKETS, (r) => r.fulfill({ status: 409, json: { ok: false, reason: 'queued_by_someone_else', helpUrl: '/help' } }));
  await open(page, 'home'); await expect.poll(() => waiting(page)).toBe(0); await page.waitForTimeout(500);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home'); await expect(line(page)).toHaveCount(0);
});
