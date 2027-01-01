import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F334: a browser may never answer when a page opens its storage (Safari has done this). "I'm not safe" waited for that, so it was never sent.
 * Here the page's own queue does not answer, or answers late; the server and its database are real.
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
const button = (page: Page) => page.getByRole('button', { name: /not safe/i }).first();
const help = async (page: Page) => { await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click(); };
async function join(page: Page) {
  const handle = name(); await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  return handle;
}
/** from now on the queue's open is held back; `answer()` lets it through */
const silent = (page: Page) => page.evaluate(() => {
  const real = indexedDB.open.bind(indexedDB), held: (() => void)[] = [];
  const w = window as unknown as { answer: () => void };
  let on = true;
  w.answer = () => { on = false; held.splice(0).forEach((f) => f()); };
  (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = ((name: string, v?: number) => {
    if (!on || name !== 'mcsa-queue') return v ? real(name, v) : real(name);
    const fake: any = { onsuccess: null, onerror: null, onupgradeneeded: null, result: null, addEventListener() {} };
    held.push(() => { const r = v ? real(name, v) : real(name); for (const k of ['onsuccess', 'onerror', 'onupgradeneeded'] as const) r[k] = (e: any) => { Object.defineProperty(fake, 'result', { get: () => r.result, configurable: true }); fake.error = r.error; fake.transaction = r.transaction; fake[k]?.(e); }; });
    return fake;
  }) as never;
});

test('it never answers: his request still reaches the team, once, and he reads that', async ({ page }) => {
  const handle = await join(page); await open(page, 'profile'); await help(page); await silent(page);
  await button(page).click();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(line(page)).toContainText('Sent to the on-call team', { timeout: 6000 }); expect(await tickets(handle)).toBe(1);
});

test('it answers late, after the request went: nothing is left on the phone, and there is one request', async ({ page }) => {
  const handle = await join(page); await open(page, 'profile'); await help(page); await silent(page);
  await button(page).click(); await expect(line(page)).toContainText('Sent to the on-call team', { timeout: 6000 });
  await page.evaluate(() => (window as unknown as { answer: () => void }).answer());
  await page.waitForTimeout(1000); await expect.poll(() => waiting(page)).toBe(0);
  await open(page, 'home'); await page.waitForTimeout(1000); expect(await tickets(handle)).toBe(1);
});

test('no signal, and it answers late: first not saved, then saved, and it goes when he is back', async ({ page }) => {
  const handle = await join(page); await open(page, 'profile'); await page.route(TICKETS, (r) => r.abort()); await help(page); await silent(page);
  const NOT_HERE = 'it is not kept on this phone. Please use a number'; await button(page).click(); await expect(line(page)).toContainText(NOT_HERE, { timeout: 6000 });
  await page.evaluate(() => (window as unknown as { answer: () => void }).answer());
  await expect(line(page)).not.toContainText(NOT_HERE); await expect.poll(() => waiting(page)).toBe(1);
  await page.unroute(TICKETS); await open(page, 'home'); await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1); await expect.poll(() => waiting(page)).toBe(0);
});

test('"I\'m not him" while the storage does not answer: the same request goes again without the name', async ({ page }) => {
  const handle = await join(page); await open(page, 'profile'); await help(page); await button(page).click(); await expect(line(page)).toContainText('Sent to the on-call team');
  await silent(page); const again = page.waitForRequest((r) => r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST', { timeout: 5000 }); await page.getByRole('button', { name: `I'm not ${handle}` }).click();
  expect((await again).postDataJSON()).toMatchObject({ notHim: true });
});
