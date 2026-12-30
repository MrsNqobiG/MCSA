import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import pg from 'pg';
import { settled } from './targets';

/** F36 (ST-23): he presses Delete and the reply is lost. The app finds out what really happened; it never guesses. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
let sql: pg.Client;
test.beforeAll(async () => { if (process.env.PG_URL_OWNER) { sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect(); } });
test.afterAll(async () => { await sql?.end(); });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const FLAG = 'mcsa.leaving.v1';
const flag = (page: Page) => page.evaluate((k) => localStorage.getItem(k), FLAG);
const planned = async (h: string) => (await sql.query('SELECT deletion_requested_at FROM operational.accounts WHERE handle = $1', [h])).rows[0].deletion_requested_at !== null;
const join = async (page: Page) => {
  const h = 'dl_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h)).toBe(200);
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  await page.evaluate(() => localStorage.setItem('mcsa.probe', 'his'));
  return h;
};
const press = async (page: Page) => { await page.locator('[data-action="deleteData"]').click(); await again(page); };
const again = async (page: Page) => { await page.locator('[data-host-screen="delete-confirm"] input[name="passphrase"]').fill('correct horse battery'); await page.locator('[data-host-screen="delete-confirm"] button.primary').click(); };
// F81, L767: the panel shows while the app is still looking. The signal is given back only once that look has ended (the button offers
// "Check again"); given back sooner, the look itself gets the answer and the app moves on without us (Firefox on CI).
const signalBack = async (page: Page) => { await expect(page.getByRole('button', { name: 'Check again' })).toBeVisible(); await page.unroute('**/api/me'); };
const panel = (page: Page, s: string) => page.locator(`[data-host-screen="delete-${s}"]`);

test('it went through but the reply was lost, with no signal after: it says it is checking, and clears the phone once it knows', async ({ page }) => {
  const h = await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  await page.route('**/api/me', (r) => r.abort());
  await press(page);
  await expect(panel(page, 'checking')).toContainText('We have no clear answer yet.');
  await expect(page.locator('.help-badge')).toBeVisible();
  await settled(page); // F79: the panel as it stands, not half-way through its ease-in (Safari on CI read it mid-fade, three times)
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBe('his'); // nothing cleared on a guess
  await expect(page.getByRole('heading', { name: 'Checking if your delete went through' })).toBeFocused();
  // he closes it and presses Delete again: the first press is what counted, and the phone still knows it
  await page.getByRole('button', { name: 'Close' }).click();
  await press(page);
  await expect(panel(page, 'checking')).toBeVisible();
  await signalBack(page);
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeFocused();
  await expect(panel(page, 'done')).toContainText("You're signed out and your data is set to be removed.");
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBeNull();
  expect(await planned(h)).toBe(true);
});

// G100: the first look is still going when he closes the panel; it must not put "checking" back over what he does next.
for (const then of ['types his passphrase again', 'goes on without it']) test(`he closes it while it is still looking and ${then}: the late "no clear answer" leaves his page alone`, async ({ page }) => {
  await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  let fail = () => {}; const held = new Promise<void>((ok) => { fail = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.abort(); });
  await press(page);
  await expect(panel(page, 'checking').getByRole('button', { name: 'One moment…' })).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  const box = panel(page, 'confirm').locator('input[name="passphrase"]'), again = then.startsWith('types');
  if (again) { await page.locator('[data-action="deleteData"]').click(); await box.fill('correct horse'); }
  const over = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/me'));
  fail(); await over;
  if (again) {
    await expect(panel(page, 'confirm').getByRole('button', { name: 'Delete everything' })).toBeVisible(); // the look is over
    await expect(box).toHaveValue('correct horse');
  } else await page.waitForTimeout(500); // nothing is to come: give it time to come
  await expect(panel(page, 'checking')).toHaveCount(0);
  expect(await flag(page)).not.toBeNull(); // his first press still counts: the next opening finds out
});

test('the app was closed before he knew: the next time he opens it, it finds out and tells him', async ({ page }) => {
  await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  await page.route('**/api/me', (r) => r.abort());
  await press(page);
  await expect(panel(page, 'checking')).toBeVisible();
  await signalBack(page);
  await page.goto('/?screen=home');
  await expect(panel(page, 'done')).toBeVisible();
  expect(await flag(page)).toBeNull();
});

test('it never reached us: nothing is deleted, nothing is cleared, and he is told so', async ({ page }) => {
  const h = await join(page);
  await page.route('**/api/me/delete', (r) => r.abort());
  await press(page);
  await expect(panel(page, 'confirm').getByRole('alert')).toHaveText('We have no request from you, so nothing is deleted yet. Try again.');
  expect([await planned(h), await page.evaluate(() => localStorage.getItem('mcsa.probe'))]).toEqual([false, 'his']);
  await page.unroute('**/api/me/delete');
  await again(page);
  await expect(panel(page, 'done')).toBeVisible();
  expect(await planned(h)).toBe(true);
});

test('a session that ended by itself is not taken for a deletion: he is asked to sign in and keeps his phone as it is', async ({ page }) => {
  const h = await join(page);
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [FLAG, `${'x'.repeat(32)} ${h}`]);
  await page.context().clearCookies();
  await page.goto('/?screen=home');
  await expect(panel(page, 'signin')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBe('his');
  expect(await planned(h)).toBe(false);
});

test('another man signs in before it is known: his own things stay when nothing was deleted', async ({ page }) => {
  await join(page);
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [FLAG, `${'y'.repeat(32)} someone_else`]);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  await expect.poll(() => flag(page)).toBeNull();
  await expect(page.locator('[data-host-screen^="delete-"]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBe('his');
});

test('he kept his account from another phone meanwhile: this phone is not cleared', async ({ page }) => {
  const h = await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  await page.route('**/api/me', (r) => r.abort());
  await press(page);
  await expect(panel(page, 'checking')).toBeVisible();
  await sql.query('UPDATE operational.accounts SET deletion_requested_at = NULL, deletion_ref_hash = NULL WHERE handle = $1', [h]); // what cancelDeletion does (tier 1)
  await signalBack(page);
  await page.goto('/?screen=home');
  await expect(panel(page, 'signin')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBe('his');
});

test('he opens Help while it is checking: the answer never covers the numbers', async ({ page }) => {
  await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.continue(); });
  await press(page);
  await expect(panel(page, 'checking')).toBeVisible();
  await page.locator('.help-badge').click();
  const seen = page.waitForResponse((r) => r.url().endsWith('/api/goodbye'));
  go(); await seen;
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBeNull();
  await expect(page.locator('[data-host-screen^="delete-"]')).toHaveCount(0);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('the signal comes back while it is still looking: it finds out by itself and clears the phone, with nothing to press', async ({ page }) => {
  const h = await join(page);
  await page.route('**/api/me/delete', async (r) => { await r.fetch(); await r.abort(); });
  let back = () => {}; const signal = new Promise<void>((ok) => { back = ok; });
  await page.route('**/api/me', async (r) => { await signal; await r.continue(); });
  await press(page);
  await expect(panel(page, 'checking')).toBeVisible();
  await expect(page.getByRole('button', { name: 'One moment…' })).toBeVisible(); // still looking: "Check again" is not offered yet
  expect(await page.evaluate(() => localStorage.getItem('mcsa.probe'))).toBe('his');
  back();
  await expect(page.getByRole('heading', { name: 'Done.' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Check again' })).toHaveCount(0);
  expect([await page.evaluate(() => localStorage.getItem('mcsa.probe')), await planned(h)]).toEqual([null, true]);
});
