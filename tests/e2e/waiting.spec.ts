import AxeBuilder from './axe';
import { test, expect, type Page } from '@playwright/test';
import { openGate } from './gate';

/** F43 (N79): one page names everything this phone still has to send; nothing on it may read as sent, or be missing. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (page: Page, h: string) => page.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);

test('no signal: a note, a block and a consent change are listed with when; with signal Send now sends them and says so', async ({ page: probe, browser, browserName }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(120_000);
  const gate = await openGate(), chromium = browserName === 'chromium', other = name('wo_');
  const ctx = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 700 } }), page = await ctx.newPage();
  await page.goto('/help');
  expect(await join(page, other)).toBe(200);
  await ctx.clearCookies();
  expect(await join(page, name('wm_'))).toBe(200);
  await page.goto('/settings/waiting');
  await expect(page.locator('main')).toContainText('Nothing is waiting on this phone.');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => !!(await caches.match('/settings/waiting')) && !!(await caches.match('/settings/contact')) && !!(await caches.match('/safety/block'))), { timeout: 30_000 }).toBe(true); // G63: saved after the help card
  await page.goto('/?screen=privacy'); await expect(page.locator('[data-action="c.toggle"]').nth(2)).toBeVisible();
  await page.waitForLoadState('networkidle');
  gate.cut(); if (chromium) await ctx.setOffline(true);
  await page.locator('[data-action="c.toggle"]').nth(2).click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  await page.goto('/settings/contact');
  await page.getByRole('radio', { name: 'An idea' }).check();
  await page.getByRole('textbox', { name: 'Tell us what happened' }).fill('A synthetic secret idea');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main li')).toContainText('Not sent yet');
  await page.goto('/safety/block?handle=' + other);
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toContainText('kept on this phone');
  await page.goto('/settings/waiting');
  const rows = page.locator('main li');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('A change to what you agreed to');
  await expect(rows.nth(1)).toContainText('Block ' + other); await expect(rows.nth(1)).toContainText(/Not sent yet · saved \d/);
  await expect(rows.nth(2)).toContainText('Your note to the team');
  await expect(page.locator('main')).not.toContainText('secret idea');
  await clean(page);
  await page.getByRole('button', { name: 'Send now' }).click();
  await expect(page.locator('.said')).toHaveText('Nothing went yet. It is all still on this phone.'); await expect(page.locator('.said')).toBeFocused();
  await expect(rows).toHaveCount(3);
  gate.restore(); if (chromium) await ctx.setOffline(false);
  await expect(async () => { const b = page.getByRole('button', { name: 'Send now' }); if (await b.count()) await b.click(); await expect(rows).toHaveCount(1, { timeout: 2000 }); }).toPass();
  await expect(page.locator('.said')).toHaveText('Some went. The rest is still here.');
  expect(await page.evaluate(async () => (await (await fetch('/api/contact')).json()).notes?.map((n: { words: string }) => n.words))).toEqual(['A synthetic secret idea']);
  // Home sends the consent change itself. The test waits for that to land: /api/me alone answers before it has (mobile Safari in CI).
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/consent' && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
  await rows.first().getByRole('link').click();
  await landed;
  await expect.poll(async () => { await page.waitForTimeout(500); return page.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn); }).toBe(true);
  await page.goto('/settings/waiting');
  await expect(page.locator('main')).toContainText('Nothing is waiting on this phone.');
  await clean(page);
  await ctx.close(); await gate.close(); void probe;
});

test('a storage that does not answer is never called "nothing waiting"', async ({ page }) => {
  // F120: since F116 a look does not open a store the browser says is not there (then nothing can be waiting in it, and "nothing
  // waiting" is true). The case this test is about is a store that IS there and will not open, so one is put there first.
  await page.goto('/help');
  await page.evaluate(() => new Promise<void>((done, fail) => { const r = indexedDB.open('mcsa-messages', 1); r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => { r.result.close(); done(); }; r.onerror = () => fail(r.error); }));
  await page.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n: string, v?: number) { if (n === 'mcsa-messages') throw new Error('blocked'); return real.call(this, n, v); }; });
  await page.route('**/api/dm/receipts', (r) => r.abort()); // no answer about who he is either; with one, a man who is signed out is asked to sign in instead
  await page.goto('/settings/waiting');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('main')).not.toContainText('Nothing is waiting');
  await clean(page);
});

test('signed out, his waiting things are not shown to whoever holds the phone', async ({ page, context }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help'); expect(await join(page, name('ws_'))).toBe(200);
  await page.goto('/settings/contact');
  await page.route('**/api/contact', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByRole('radio', { name: 'An idea' }).check();
  await page.getByRole('textbox', { name: 'Tell us what happened' }).fill('Synthetic');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main li')).toContainText('Not sent yet');
  await page.goto('/settings/waiting'); await expect(page.locator('main li')).toHaveCount(1);
  await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
  await page.goto('/?screen=privacy'); await page.locator('[data-action="c.toggle"]').nth(2).click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  await page.goto('/settings/waiting'); await expect(page.locator('main li')).toHaveCount(2);
  await context.clearCookies({ name: 'mcsa_session' });
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('main')).not.toContainText(/Your note|agreed/);
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  // F63 (CI, mobile Chrome): the page looks at the phone again whenever it is shown. A look that started before the answer
  // "nobody is signed in" and ended after it put the list back. Here the answer is held while the page keeps being shown.
  await page.addInitScript(() => { setInterval(() => dispatchEvent(new Event('pageshow')), 5); });
  await page.route('**/api/dm/receipts', async (r) => { await new Promise((f) => setTimeout(f, 400)); await r.continue(); });
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
    await page.waitForTimeout(400); // a look still in flight has ended by now
    await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
    await expect(page.locator('main li')).toHaveCount(0);
  }
});

test('taken away by a log-out in another tab is never called sent; what went by itself leaves the list', async ({ page, context }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help'); expect(await join(page, name('wt_'))).toBe(200);
  const cut = (on: boolean) => (on ? context.route('**/api/contact', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())) : context.unroute('**/api/contact'));
  const note = async () => {
    await page.goto('/settings/contact'); await page.getByRole('radio', { name: 'An idea' }).check();
    await page.getByRole('textbox', { name: 'Tell us what happened' }).fill('Synthetic'); await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.locator('main li').filter({ hasText: 'Not sent yet' })).toHaveCount(1);
    await page.goto('/settings/waiting'); await expect(page.locator('main li')).toHaveCount(1); await page.waitForLoadState('networkidle');
  };
  await cut(true); await note(); await cut(false);
  const other = await context.newPage(); await other.goto('/settings/contact'); // this tab sends it
  await expect.poll(() => other.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull(); await other.close();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('main')).toContainText('Nothing is waiting on this phone.');
  await cut(true); await note();
  const tab = await context.newPage(); await tab.goto('/?screen=settings'); await tab.waitForLoadState('networkidle');
  await tab.locator('[data-action="logOut"]').click(); await tab.locator('[data-action="logOutNow"]').click(); await tab.waitForURL((u) => u.pathname === '/' && !u.search); await tab.close();
  await page.bringToFront();
  const b = page.getByRole('button', { name: 'Send now' }); if (await b.count()) await b.click();
  await expect(page.locator('main')).not.toContainText('Everything went.');
});
