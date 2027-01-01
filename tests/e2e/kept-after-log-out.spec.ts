import { test, expect, type Page } from '@playwright/test';
import { submitForm } from './targets';
import { saysNoSignal } from './offline';

/**
 * What a page still open under his name keeps, and says, after he has logged out in another tab. "Saved on this phone" is said only when
 * it is there, and nothing of his is kept on a phone he was told is cleared. His live request for a person is never delayed or refused.
 * The slow phone is made on purpose (`go` lets the queue open), so nothing depends on timing.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const PASS = 'correct horse battery', NOT_KEPT = 'Not sent — no connection, and this phone would not let us save it. Try again when you have signal.', NOBODY = 'Not sent: no connection, and it is not kept on this phone. Please use a number above now.';
type Held = { at?: boolean; go?: () => void };
const ACTS = {
  help: { screen: 'crisis', path: '/api/crisis/tickets', press: (p: Page) => p.locator('[data-action="crisisNotSafe"]').click(), none: NOBODY },
  checkin: { screen: 'home&overlay=checkin', path: '/api/checkin', press: (p: Page) => p.locator('[data-action="m.pickAndClose"]').nth(2).click(), none: NOT_KEPT },
  consent: { screen: 'privacy', path: '/api/consent', press: (p: Page) => p.locator('[data-action="c.toggle"]').nth(2).click(), none: NOT_KEPT }
} as const;
type Kind = keyof typeof ACTS;

async function join(page: Page) {
  const handle = 'ka_' + Math.random().toString(36).slice(2, 10); await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); await expect.poll(() => marker(page), { timeout: 20_000 }).toBeTruthy();
  return handle;
}
const marker = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.journal.mark.v1'));
const at = (page: Page, screen: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
async function logOut(page: Page, browserName: string) {
  // an earlier page of this tab left the queue open: Firefox then empties it and does not delete it
  if (browserName === 'firefox') { await page.goto('/works-offline.html'); await page.evaluate(() => sessionStorage.setItem('mcsa.leftopen.v1', JSON.stringify(['mcsa-queue']))); }
  await at(page, 'settings'); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
}
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const words = async (page: Page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
/** from now on this page's queue opens only at `go`, every time it asks: a consent switch looks in it for up to a second before it sends, and keeps the change with a second opening */
const slowNow = (page: Page) => page.evaluate(() => {
  const g = globalThis as unknown as Held, wait = new Promise<void>((ok) => { g.go = ok; }), real = indexedDB.open.bind(indexedDB), set = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!.set!;
  IDBFactory.prototype.open = (n: string, v?: number) => { const r = v ? real(n, v) : real(n); if (n === 'mcsa-queue') { g.at = true; Object.defineProperty(r, 'onsuccess', { set(f: (e: Event) => void) { set.call(r, (e: Event) => { void wait.then(() => f.call(r, e)); }); } }); } return r; };
});
/** his page, open in a second tab, `heard`: it hears what another tab does to the phone */
async function hisPage(page: Page, kind: Kind, heard: boolean, signal: boolean) {
  const other = await page.context().newPage();
  if (!heard) await other.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = globalThis.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
  if (!signal) await other.route('**' + ACTS[kind].path, (r) => r.abort());
  await at(other, ACTS[kind].screen); await other.waitForTimeout(800); if (!signal) await saysNoSignal(other); return other;
}

for (const kind of Object.keys(ACTS) as Kind[]) for (const heard of [true, false])
test(`${kind}: pressed with no signal, and he logs out in another tab ${heard ? '' : 'unheard '}before the phone has kept it`, async ({ page, browserName }) => {
  await join(page); const other = await hisPage(page, kind, heard, false);
  await slowNow(other); await ACTS[kind].press(other); await other.waitForFunction(() => (globalThis as unknown as Held).at);
  await logOut(page, browserName); await page.waitForTimeout(800);
  await other.evaluate(() => { (globalThis as unknown as Held).go?.(); }).catch((e: Error) => { if (!/context was destroyed/i.test(e.message)) throw e; }); await other.waitForTimeout(2000);
  expect.soft(await waiting(page), 'nothing is kept after the log-out').toBe(0);
  const text = await words(other); expect.soft(text, 'never "saved"').not.toContain('Saved on this phone');
  if (kind === 'help' || !heard) expect(text).toContain(ACTS[kind].none); // a page that heard it has left for the first page
});

for (const kind of Object.keys(ACTS) as Kind[]) for (const signal of [false, true])
test(`${kind}: pressed after a log-out this page did not hear, with ${signal ? 'signal' : 'no signal'}`, async ({ page, browserName }) => {
  await join(page); const other = await hisPage(page, kind, false, signal);
  await logOut(page, browserName); await page.waitForTimeout(800); await ACTS[kind].press(other); await other.waitForTimeout(2000);
  expect.soft(await waiting(page), 'nothing is kept on the cleared phone').toBe(0);
  const text = await words(other); expect.soft(text, 'never "saved"').not.toContain('Saved on this phone');
  if (!signal) expect(text).toContain(ACTS[kind].none); else expect(text).toContain(kind === 'help' ? 'Sent to the on-call team, without your name.' : 'Not sent');
});

test('nobody is known on this phone, and there is no signal: "I\'m not safe" shows the numbers and says that nothing was sent', async ({ page }) => {
  await page.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=crisis'); await page.waitForTimeout(2000); await saysNoSignal(page); await ACTS.help.press(page);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator('body')).toContainText("Not sent: we can't check who is signed in on this phone. Please use a number above now."); expect(await waiting(page)).toBe(0);
});

for (const kind of Object.keys(ACTS) as Kind[])
test(`the check: ${kind}, signed in, no signal: it is kept, and he is told so`, async ({ page }) => {
  await join(page); const his = await hisPage(page, kind, true, false); await ACTS[kind].press(his);
  await expect(his.locator('body')).toContainText('Saved on this phone'); expect(await waiting(page)).toBe(1);
});

test('the check: he logs out and signs in again himself in another tab: what the first page keeps is still his', async ({ page, browserName }) => {
  const him = await join(page), other = await hisPage(page, 'checkin', false, false), was = await marker(page);
  await logOut(page, browserName); await page.goto('/signin'); await page.fill('input[name="handle"]', him); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); await expect.poll(() => marker(page), { timeout: 20_000 }).toBeTruthy(); expect(await marker(page)).not.toBe(was); await page.waitForTimeout(800);
  await page.goto('/works-offline.html'); await ACTS.checkin.press(other);
  await expect(other.locator('body')).toContainText('Saved on this phone'); expect(await waiting(page)).toBe(1);
});

/** Refusing his copy by mistake is the worse fault: with no log-out, a slow phone still keeps it, and it still goes. */
const MARK = 'mcsa.journal.mark.v1';
for (const [how, none, meanwhile] of [['with a marker', false, false], ['with none, and none can be made', true, false], ['while another tab makes the first marker', true, true], ['while another tab\'s first marker takes the place of this one\'s', false, true]] as const)
test(`the check: a slow phone and no log-out, ${how}: his "I'm not safe" is kept, and goes when there is signal`, async ({ page }) => {
  await join(page); const his = await page.context().newPage(), sent: string[] = []; let signal = false;
  await his.route('**' + ACTS.help.path, async (r) => { if (!signal) return r.abort(); sent.push(r.request().postData()!); return r.fallback(); });
  if (none) { await page.goto('/works-offline.html'); await page.evaluate((k) => localStorage.removeItem(k), MARK); await his.addInitScript((k) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (n, v) { if (n === k) throw new Error('full'); real.call(this, n, v); }; }, MARK); }
  await at(his, 'crisis'); await his.waitForTimeout(800); if (none) expect(await marker(his)).toBeNull();
  await saysNoSignal(his); await slowNow(his); await ACTS.help.press(his); await his.waitForFunction(() => (globalThis as unknown as Held).at);
  if (meanwhile) await page.evaluate((k) => localStorage.setItem(k, crypto.randomUUID()), MARK);
  await his.waitForTimeout(300); await his.evaluate(() => { (globalThis as unknown as Held).go!(); });
  await expect(his.locator('body')).toContainText('Saved on this phone, not sent yet.'); expect(await waiting(his)).toBe(1);
  signal = true; await his.evaluate(() => dispatchEvent(new Event('online')));
  await expect.poll(() => sent.length).toBeGreaterThan(0); await expect(his.locator('body')).toContainText('Sent to the on-call team'); await expect(his.locator('body')).not.toContainText('without your name'); await expect.poll(() => waiting(his)).toBe(0);
});

// two tabs that make the phone's first marker within some 30 ms each see none, and the last one stands: it can take the place of his after his copy is written
for (const then of ['signal is back', 'the page is opened again with signal'] as const)
test(`the check: another tab's first marker replaces his after his copy is written, and ${then}: his "I'm not safe" is still there, and goes`, async ({ page }) => {
  await join(page); const his = await page.context().newPage(), sent: string[] = []; let signal = false;
  await page.context().route('**' + ACTS.help.path, async (r) => { if (!signal) return r.abort(); sent.push(r.request().postData()!); return r.fallback(); });
  await at(his, 'crisis'); await his.waitForTimeout(800); await saysNoSignal(his); await ACTS.help.press(his); await expect(his.locator('body')).toContainText('Saved on this phone, not sent yet.');
  await page.evaluate((k) => localStorage.setItem(k, crypto.randomUUID()), MARK); await his.waitForTimeout(1000);
  await expect(his.locator('body')).toContainText('Saved on this phone, not sent yet.'); expect(await waiting(page), 'his copy is not taken for an old one').toBe(1);
  signal = true;
  if (then === 'signal is back') await his.evaluate(() => dispatchEvent(new Event('online'))); else { await his.close(); await page.goto('/?screen=home'); }
  await expect.poll(() => sent.length).toBeGreaterThan(0); expect(JSON.parse(sent[0]).notHim, 'under his name').toBeUndefined(); await expect.poll(() => waiting(page)).toBe(0);
});
