import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';

/**
 * Proof, failing on purpose (review of L795, 26 Dec 2026). He logs out, nothing answers, he presses HELP and "I'm not safe" there, and it
 * is kept on his phone. If he leaves HELP the log-out stops and it stays kept. If the app is closed on HELP instead, the next open
 * finishes the log-out and deletes it, and tells him nothing. On main (f873c290) and with the L795 fix (a1290934), Firefox and Chromium.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const PASS = 'correct horse battery', name = () => 'sl_' + Math.random().toString(36).slice(2, 10);
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
const tag = (handle: string) => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
/** opens the app, and waits until it has asked who is here and written down whose records these are */
async function open(page: Page, screen = 'home', handle = '') {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }), { timeout: 20_000 }).toMatch(handle ? tag(handle) : /./); // the man who has just come, not the one before him
}
async function join(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await open(page, 'home', handle);
}
/** how many things wait to be sent from this phone */
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const begin = async (page: Page) => { await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toHaveText('One moment…'); };
const reopen = async (page: Page, context: BrowserContext) => { const next = await context.newPage(); await page.close(); await next.goto('/?screen=home'); await next.waitForTimeout(2500); return next; };

test.use({ actionTimeout: 8000 });
/** HELP during a log-out nothing answers, "I'm not safe" pressed there and kept */
async function askedDuring(page: Page) {
  await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await open(page, 'settings'); await page.waitForLoadState('networkidle');
  await page.route('**/api/crisis/tickets', (r) => r.abort()); await page.route('**/api/auth/signout', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  await begin(page); await page.locator('.help-badge').click();
  await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect.poll(() => waiting(page)).toBe(1);
  go(); await page.waitForTimeout(800);
  expect(await owed(page)).toBe('ow');
}
for (const how of ['the app is closed on HELP', 'he leaves HELP (the check: this one is handled)']) test('"I\'m not safe" kept during a log-out: ' + how, async ({ page, context }) => {
  await askedDuring(page);
  if (how.startsWith('he')) { await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await expect(page.getByText('nothing was deleted')).toBeVisible(); }
  await context.route('**/api/**', (r) => r.abort()); // still no signal
  const next = await reopen(page, context);
  expect(await waiting(next), 'his request is still kept').toBe(1);
});
