import AxeBuilder from './axe';
import { test, expect, type Page } from '@playwright/test';
import { openGate } from './gate';
import { leftOf } from './left';

/** F46 (MJ-24): his own taps, only if he turned it on, on this phone only. */
test.use({ viewport: { width: 320, height: 700 }, timezoneId: 'Africa/Johannesburg' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const URL_ = '/majita/week/check-ins';
const PASS = 'correct horse battery', handle = () => 'wk_' + Math.random().toString(36).slice(2, 10);
async function join(page: Page, feelings = true, h = handle()) {
  await page.goto('/help');
  expect(await page.evaluate(async ([x, passphrase, f]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase, role: 'member', acks: [true, true, f], consents: [true, false, false, false] }) })).status, [h, PASS, feelings] as const)).toBe(200);
  return h;
}
async function signIn(page: Page, h: string) {
  await page.goto('/signin'); await page.locator('input[name="handle"]').fill(h); await page.locator('input[name="passphrase"]').fill(PASS);
  await page.locator('main button[type="submit"], form button').first().click(); await expect.poll(async () => (await (await page.request.get('/api/me')).json()).signedIn).toBe(true);
}
const main = (page: Page) => page.locator('main[data-screen-code="MJ-24"]');
const row = (page: Page, day: string) => main(page).locator('ol li', { hasText: day });
async function on(page: Page) { await page.goto(URL_); await page.locator('[data-action="mj24.on"]').click(); await expect(main(page)).toHaveAttribute('data-state', 'on'); }
/** what the phone's week stores hold (one per man), still sealed; '' when there is none */
const sealed = (page: Page) => page.evaluate(async () => (await Promise.all((await indexedDB.databases()).map((d) => d.name ?? '').filter((n) => n.startsWith('mcsa-week')).sort().map((name) => new Promise<string>((ok) => {
  const r = indexedDB.open(name);
  r.onsuccess = () => { const g = r.result.transaction('entries').objectStore('entries').getAll(); g.onsuccess = () => { r.result.close(); ok(JSON.stringify(g.result.map((x: { iv: Uint8Array }) => [...x.iv]))); }; };
})))).join('|'));
/** the real sheet on Majita; the face by its word */
async function tap(page: Page, word: string) {
  const was = await sealed(page);
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/checkin'));
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="openCheckin"]').first().click(); await page.locator('[data-action="m.pickAndClose"]', { hasText: word }).click(); if (word !== 'Heavy') await page.locator('[data-action="checkIn"]').click(); // Heavy goes straight to the numbers
  const status = (await sent).status();
  if (was) await expect.poll(() => sealed(page)).not.toBe(was); // it is kept a moment after the tap
  return status;
}
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
/** put a tap of an earlier day in, as the app would have then */
const earlier = (page: Page, days: number, face: string) => page.clock.setFixedTime(Date.now() - days * 86_400_000).then(async () => { await tap(page, face); await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain(face); });

test('off until he turns it on: a tap before that is not kept, one after it is, the last of the day counts; turning it off clears it', async ({ page }) => {
  await join(page);
  expect(await tap(page, 'Okay')).toBe(200);
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).not.toContain('mcsa-week');
  await page.goto('/majita/week'); await page.getByRole('link', { name: 'Your week in check-ins' }).click();
  await expect(main(page)).toHaveAttribute('data-state', 'off'); await expect(main(page)).toContainText('It is off until you turn it on.'); await clean(page);
  await page.locator('[data-action="mj24.on"]').click();
  await expect(main(page).locator('h1')).toBeFocused(); await expect(row(page, 'Today')).toContainText('Nothing here');
  await tap(page, 'Low'); await tap(page, 'Sharp');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Sharp');
  await expect(main(page).locator('ol li')).toHaveCount(7); await expect(main(page).locator('ol li.none')).toHaveCount(6);
  await expect(main(page)).toContainText('One day you stopped'); await clean(page);
  await expect(main(page).getByRole('link', { name: 'Talk to a real person' })).toHaveAttribute('href', '/help');
  // unreadable to somebody looking at the browser's storage
  expect(await page.evaluate(() => new Promise<string>((ok, no) => { const r = indexedDB.open('mcsa-week'); r.onupgradeneeded = () => r.transaction?.abort(); /* never make an empty store ourselves (F81) */ r.onerror = () => no(new Error('the app has not made this store')); r.onsuccess = () => { const g = r.result.transaction('entries').objectStore('entries').getAll(); g.onsuccess = () => { r.result.close(); ok(new TextDecoder().decode(new Uint8Array(g.result.flatMap((e: { ct: Uint8Array }) => [...e.ct])))); }; }; }))).not.toMatch(/good|mood/);
  await page.locator('[data-action="mj24.off"]').click();
  await expect(main(page)).toHaveAttribute('data-state', 'off'); await expect(main(page).getByRole('status')).toContainText('the picture is cleared');
  await page.locator('[data-action="mj24.on"]').click(); await expect(main(page).locator('ol li.none')).toHaveCount(7);
});

test('a week: earlier days keep their place, a day older than seven goes, and the words never depend on which face', async ({ page }) => {
  await join(page); await page.clock.install(); await on(page);
  await earlier(page, 7, 'Strong'); await earlier(page, 1, 'Low');
  await page.clock.setFixedTime(Date.now()); await tap(page, 'Low');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Low');
  await expect(row(page, 'Yesterday')).toContainText('Low'); await expect(main(page)).not.toContainText('Strong');
  await expect(main(page)).toContainText('2 days you stopped and asked yourself how you are.');
  expect((await main(page).innerText()).toLowerCase()).not.toMatch(/miss|down|worse|better than|streak/);
});

test('the heaviest face still goes straight to the numbers, and it is in his picture', async ({ page }) => {
  await join(page); await on(page); await tap(page, 'Heavy');
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Heavy');
});

test('no health consent: it stays off and says why; taking the consent back, here or on another phone, clears the picture', async ({ page, browser, baseURL }) => {
  const h = await join(page); await on(page); await tap(page, 'Okay');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Okay');
  const other = await (await browser.newContext({ baseURL })).newPage(); await signIn(other, h);
  expect(await other.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'special_info_feelings', granted: false }) })).status)).toBe(200);
  await page.goto(URL_);
  await expect(main(page)).toHaveAttribute('data-state', 'off'); await expect(main(page)).toContainText('it needs your yes'); await clean(page);
  await expect(page.locator('[data-action="mj24.on"]')).toHaveCount(0);
  expect(await leftOf(page, /^mcsa-week/)).toEqual([]);
  await other.context().close();
});

test('taking the consent back in the privacy centre clears the picture straight away', async ({ page }) => {
  await join(page); await on(page); await tap(page, 'Okay');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Okay');
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="feelings.withdraw"]').click(); await page.locator('[data-action="confirmWithdrawFeelings"]').click();
  await expect.poll(() => leftOf(page, /^mcsa-week/)).toEqual([]);
});

test('another man on the same phone sees none of it, and the first finds his again; logging out clears it', async ({ page }) => {
  const h = await join(page); await on(page); await tap(page, 'Okay');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Okay');
  await page.context().clearCookies(); // his session has ended: whoever holds the phone sees no faces, and nothing is lost
  await page.goto(URL_); await expect(main(page)).toHaveAttribute('data-state', 'away'); await expect(main(page)).not.toContainText('Okay'); await expect(main(page).getByRole('link', { name: 'Sign in' })).toBeVisible(); await clean(page);
  await join(page);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.goto(URL_);
  await expect(main(page)).toHaveAttribute('data-state', 'off');
  await page.context().clearCookies(); await signIn(page, h);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.goto(URL_); await expect(row(page, 'Today')).toContainText('Okay');
  await page.goto('/?screen=settings'); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search); // the page leaves only once the deletes are asked for
  expect(await leftOf(page, /^mcsa-week/)).toEqual([]); // both men's (F37: the second man on a phone has the "~1" one); L792: asked of the store, not of the browser's list
  await page.goto('/?screen=home'); // and the next open owes nothing more
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
});

test('two men each keep a week on one phone: a log-out clears only the leaving man\'s (L792)', async ({ page }) => {
  test.setTimeout(90_000);
  const a = await join(page); await on(page); await tap(page, 'Okay');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Okay');
  await page.context().clearCookies();
  const b = await join(page); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  await on(page); await tap(page, 'Sharp');
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Sharp');
  expect(await leftOf(page, /^mcsa-week/)).toHaveLength(2);
  await page.context().clearCookies(); await signIn(page, a);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.goto(URL_); await expect(row(page, 'Today')).toContainText('Okay');
  await page.goto('/?screen=settings'); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await leftOf(page, /^mcsa-week/)).toEqual([expect.stringMatching(/^mcsa-week~1: entries [1-9]/)]);
  await signIn(page, b);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.goto(URL_);
  await expect(row(page, 'Today')).toContainText('Sharp'); await expect(main(page)).not.toContainText('Okay');
});

test('no signal: the tap goes into the picture, and the page opens', async ({ browser, browserName }) => {
  test.setTimeout(120_000);
  const gate = await openGate(), ctx = await browser.newContext({ baseURL: gate.url, viewport: { width: 320, height: 700 }, timezoneId: 'Africa/Johannesburg', serviceWorkers: 'allow' }), page = await ctx.newPage();
  await join(page); await on(page); await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async (u) => !!(await caches.match(u)), URL_), { timeout: 30_000 }).toBe(true); // G63: saved after the help card
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  gate.cut(); if (browserName === 'chromium') await ctx.setOffline(true);
  const was = await sealed(page);
  await page.locator('[data-action="openCheckin"]').first().click(); await page.locator('[data-action="m.pickAndClose"]', { hasText: 'Sharp' }).click(); await page.locator('[data-action="checkIn"]').click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  await expect.poll(() => sealed(page)).not.toBe(was);
  await expect.poll(async () => { await page.goto(URL_); return row(page, 'Today').innerText(); }).toContain('Sharp');
  await ctx.close(); await gate.close();
});
