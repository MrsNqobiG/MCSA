import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F337 (operator, 1 Dec: "No, deletion waits"; "Ask him"; "Yes, deletion keeps it"). A request for a person that has not gone is never deleted
 * with his account: the deletion waits until it was sent or refused, with no "delete anyway". And the help card stays on the phone after it.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'om_' + Math.random().toString(36).slice(2, 10);
const TICKETS = '**/api/crisis/tickets';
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
const button = (page: Page) => page.getByRole('button', { name: /not safe/i }).first();
const help = async (page: Page) => { await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click(); };
async function join(page: Page) {
  const handle = name(); await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  return handle;
}
const box = (page: Page) => page.locator('[data-host-screen="delete-confirm"]');
async function planned(handle: string) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query('SELECT deletion_requested_at FROM operational.accounts WHERE handle = $1', [handle])).rows[0].deletion_requested_at !== null; } finally { await db.end(); }
}
async function press(page: Page) {
  await page.locator('[data-action="deleteData"]').click();
  await box(page).locator('input[name="passphrase"]').fill('correct horse battery'); await box(page).locator('button.primary').click();
}
/** he asks for a person, it does not go, and he opens Privacy */
async function asked(page: Page) {
  const handle = await join(page); await open(page, 'profile'); await page.route(TICKETS, (r) => r.abort());
  await help(page); await button(page).click(); await expect.poll(() => waiting(page)).toBe(1);
  await open(page, 'privacy'); return handle;
}

test('it has not gone: nothing is deleted, the numbers are there, and there is no way to delete all the same; once it went he can go on', async ({ page }) => {
  const handle = await asked(page); await press(page);
  await expect(box(page)).toContainText('Your request has not gone', { timeout: 20_000 });
  await expect(box(page).locator('a[href^="tel:"]')).toHaveCount(3); await expect(box(page).getByRole('button', { name: /delet/i })).toHaveCount(0);
  expect([await planned(handle), await waiting(page), await signedIn(page)]).toEqual([false, 1, true]);
  await page.unroute(TICKETS); await box(page).getByRole('button', { name: 'Try again' }).click();
  await expect(box(page)).toContainText('Your request reached the on-call team', { timeout: 20_000 });
  expect([await tickets(handle), await planned(handle)]).toEqual([1, false]);
  await box(page).getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible({ timeout: 15_000 });
  expect([await planned(handle), await tickets(handle)]).toEqual([true, 1]);
});

test('MCSA refused it: he is told, and the deletion no longer waits', async ({ page }) => {
  const handle = await asked(page); await page.unroute(TICKETS); await page.route(TICKETS, (r) => r.fulfill({ status: 400, json: { ok: false, helpUrl: '/help' } }));
  await press(page); await expect(box(page)).toContainText('did not reach the on-call team', { timeout: 20_000 });
  await box(page).getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible({ timeout: 15_000 }); expect(await planned(handle)).toBe(true);
});

test('he keeps his account instead: the request still goes when there is signal', async ({ page }) => {
  const handle = await asked(page); await press(page);
  await box(page).getByRole('button', { name: 'Keep my account' }).click({ timeout: 20_000 }); await expect(box(page)).toHaveCount(0);
  await page.unroute(TICKETS); await open(page, 'home'); await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1); expect(await planned(handle)).toBe(false);
});

test('the phone cannot read what it kept: he is asked; Yes waits, No goes on', async ({ page }) => {
  const handle = await join(page); await open(page, 'privacy');
  await page.evaluate(() => { const real = indexedDB.open.bind(indexedDB); (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = ((n: string, v?: number) => { if (n === 'mcsa-queue') throw new Error('synthetic: cannot be read'); return v ? real(n, v) : real(n); }) as never; indexedDB.databases = async () => [{ name: 'mcsa-queue', version: 1 }]; });
  await press(page);
  await expect(box(page)).toContainText('Did you ask for help in the last few minutes?', { timeout: 20_000 }); expect(await planned(handle)).toBe(false);
  await box(page).getByRole('button', { name: 'Yes, I asked' }).click();
  await expect(box(page)).toContainText('Your request has not gone'); await expect(box(page).getByRole('button', { name: /delet/i })).toHaveCount(0);
  await box(page).getByRole('button', { name: 'Try again' }).click();
  await box(page).getByRole('button', { name: 'No, delete my account' }).click({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible({ timeout: 15_000 }); expect(await planned(handle)).toBe(true);
});

test('the check: nothing waits, so one press deletes, as before', async ({ page }) => {
  const handle = await join(page); await open(page, 'privacy'); await press(page);
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeVisible({ timeout: 15_000 }); expect(await planned(handle)).toBe(true);
});
