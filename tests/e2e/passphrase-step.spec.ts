import { test, expect, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import pg from 'pg';

/** F45 (SG3, N35, N36): the server may ask for his passphrase before a download or a deletion. Its three refusals are played here in
 *  front of the real server, as gemini/crisis-reauth answers them; the last step always reaches the real one. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
let sql: pg.Client;
test.beforeAll(async () => { if (process.env.PG_URL_OWNER) { sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect(); } });
test.afterAll(async () => { await sql?.end(); });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const RIGHT = 'correct horse battery';
const planned = async (h: string) => (await sql.query('SELECT deletion_requested_at FROM operational.accounts WHERE handle = $1', [h])).rows[0].deletion_requested_at !== null;
const kept = (page: Page) => page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
async function join(page: Page) {
  const h = 'ps_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async ([handle, passphrase]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [h, RIGHT])).toBe(200);
  return h;
}
/** what the server says to this passphrase; null: let it through */
const refusal = (given: unknown, locked = false) => (!given ? [403, 'passphrase_needed'] : locked ? [429, 'rate_limited'] : given !== RIGHT ? [403, 'passphrase_wrong'] : null) as [number, string] | null;
const refuse = (r: Route, [status, reason]: [number, string]) => r.fulfill({ status, json: { ok: false, reason } });
async function clean(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}

test('delete: a wrong passphrase gives the real reason, he stays signed in, and nothing is planned or cleared; the right one deletes', async ({ page }) => {
  const h = await join(page);
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  await page.evaluate(() => localStorage.setItem('mcsa.probe', 'his'));
  let locked = false;
  await page.route('**/api/me/delete', (r) => { if (r.request().method() !== 'POST') return r.continue(); const no = refusal(r.request().postDataJSON().passphrase, locked); return no ? refuse(r, no) : r.continue(); });
  const open = async () => { await page.locator('[data-action="deleteData"]').click(); await page.locator('[data-host-screen="delete-confirm"] button.primary').click(); };
  const panel = page.locator('[data-host-screen="delete-passphrase"]'), field = page.getByLabel('Your passphrase'), go = panel.getByRole('button', { name: 'Delete everything' });
  await open();
  await expect(panel.getByRole('heading', { name: 'Is it you?' })).toBeFocused();
  await expect(panel.getByRole('alert')).toHaveText(''); // asking is not a fault of his
  await clean(page);
  await field.fill('not my words'); await go.click();
  await expect(panel.getByRole('alert')).toHaveText('That passphrase is not right. Nothing is deleted. Try again.');
  await expect(field).toBeFocused(); await expect(field).toHaveValue('');
  expect([await planned(h), (await (await page.request.get('/api/me')).json()).signedIn]).toEqual([false, true]);
  const phone = await kept(page); expect(phone).toContain('his'); expect(phone).not.toContain('not my words'); expect(phone).not.toContain('mcsa.leaving.v1');
  locked = true; await field.fill(RIGHT); await go.click();
  await expect(panel.getByRole('alert')).toContainText('Too many tries. Nothing is deleted.');
  // Help is one tap away, and what he had typed is gone when he comes back
  locked = false; await field.fill('half my wor');
  await page.locator('.help-badge').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.locator('.phone [data-action="back"]').first().click();
  await open(); await expect(field).toHaveValue(''); await expect(panel.getByRole('alert')).toHaveText('');
  await field.fill(RIGHT); await page.keyboard.press('Enter');
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible();
  expect(await planned(h)).toBe(true);
});

test('delete: "Keep my account" on the passphrase step changes nothing', async ({ page }) => {
  const h = await join(page);
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  await page.route('**/api/me/delete', (r) => refuse(r, [403, 'passphrase_needed']));
  await page.locator('[data-action="deleteData"]').click(); await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  await page.locator('[data-host-screen="delete-passphrase"]').getByRole('button', { name: 'Keep my account' }).click();
  await expect(page.locator('[data-host-screen^="delete-"]')).toHaveCount(0);
  expect(await planned(h)).toBe(false);
});

test('download: asked, refused, locked, then the file with his own data; the passphrase is never in an address or kept', async ({ page }) => {
  const h = await join(page);
  let locked = false; const addresses: string[] = []; page.on('request', (r) => addresses.push(r.url()));
  await page.route('**/api/me/export', (r) => { if (r.request().method() !== 'POST') return r.continue(); const no = refusal(r.request().postDataJSON().passphrase, locked); return no ? refuse(r, no) : r.fallback(); });
  await page.goto('/settings/download-data');
  const go = page.locator('[data-action="n35.download"]'), field = page.getByLabel(/Type your passphrase/);
  await go.click(); await expect(field).toBeFocused(); await expect(page.locator('main [role="alert"]')).toHaveCount(0);
  await clean(page);
  await field.fill('not my words'); await go.click();
  await expect(page.locator('main [role="alert"]')).toHaveText('That passphrase is not right. Nothing was downloaded. Try again.'); await expect(field).toHaveValue('');
  locked = true; await field.fill(RIGHT); await go.click(); await expect(page.locator('main [role="alert"]')).toContainText('Too many tries.');
  locked = false; await field.fill(RIGHT);
  const file = page.waitForEvent('download'); await go.click();
  expect(JSON.parse(fs.readFileSync((await (await file).path())!, 'utf8')).account.handle).toBe(h);
  await expect(field).toHaveCount(0);
  expect(addresses.filter((u) => /correct|horse|words/.test(u))).toEqual([]); expect(await kept(page)).not.toMatch(/horse|my words/);
});
