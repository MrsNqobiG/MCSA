import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';

/**
 * F271, the page's half of "do both" (operator, 30 Nov): the server could not tell who he is, so his request went without his name. The page says
 * so, goes on, and puts his name to the same request. The server's half is in tests/tier1/signed-out-help.test.ts; here its answer is played.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'om_' + Math.random().toString(36).slice(2, 10);
const TICKETS = '**/api/crisis/tickets', panel = (page: Page) => page.locator('[data-host-screen="delete-logout"]');
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b })).status, [path, JSON.stringify(body)]);
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const signedIn = (page: Page) => page.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn);
async function tickets(handle: string) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query(`SELECT count(*)::int n FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1`, [handle])).rows[0].n as number; } finally { await db.end(); }
}
async function open(page: Page, screen: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await page.waitForLoadState('networkidle');
}
/** he asks for a person while the server cannot tell who he is */
async function asked(page: Page) {
  const refs: string[] = [];
  const handle = name();
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: true })).toBe(200);
  await open(page, 'profile');
  await page.route(TICKETS, (r) => { refs.push(r.request().postDataJSON().clientRef); return r.fulfill({ json: { ok: true, tier: 1, named: false, line: 'sentNoReply', again: true, helpUrl: '/help' } }); });
  await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click();
  await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect.poll(() => waiting(page)).toBe(1);
  await expect(page.locator('.phone')).toContainText('Sent to the on-call team, without your name.');
  return { handle, refs };
}

test('he reads that it went without his name; then it is his, the same request, and nothing is left to send', async ({ page }) => {
  const { handle, refs } = await asked(page);
  await page.unroute(TICKETS); await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1);
  await expect(page.locator('.phone')).not.toContainText('without your name'); await expect(page.locator('.phone')).toContainText('Sent to the on-call team.');
  await expect.poll(() => waiting(page)).toBe(0); expect(new Set(refs).size).toBe(1);
});

test('signal goes after that: the line never turns into "not sent"', async ({ page }) => {
  await asked(page);
  await page.unroute(TICKETS); await page.route(TICKETS, (r) => r.abort());
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(6000);
  await expect(page.locator('.phone')).toContainText('Sent to the on-call team, without your name.');
  await expect(page.locator('.phone a[href^="tel:"]').first()).toBeVisible();
});

test('he closes the app: at the next open the kept one goes as his', async ({ page, context }) => {
  const { handle } = await asked(page); await page.waitForTimeout(500);
  const next = await context.newPage(); await page.close();
  await open(next, 'home'); await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1); expect(await waiting(next)).toBe(0);
});

test('he logs out while only his name is still to come: no question, one press', async ({ page }) => {
  await asked(page); await page.waitForTimeout(500);
  await open(page, 'settings'); await page.locator('[data-action="logOut"]').click();
  await expect(page.locator('[data-action="logOutNow"]')).toBeVisible(); await expect(page.locator('[data-host-screen="delete-logout"]')).not.toContainText('has not gone');
  await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 });
});
