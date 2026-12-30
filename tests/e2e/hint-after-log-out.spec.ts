import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';
import { NUMBERS } from './lines';
import { saysNoSignal } from './offline';

/**
 * F287: the phone remembers "someone was signed in here", so that his "I'm not safe" can be kept with no signal (L309). A second tab whose
 * queue was slow to open wrote that down after he had logged out. The next person to press with no signal was then told "Saved on this
 * phone", and it went to the on-call team as the first man's. Firefox empties the queue where another browser deletes it, so it happened there.
 * The slow open is made on purpose (`go` lets it through), so nothing depends on timing.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_CLINICAL || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', TICKETS = '/api/crisis/tickets';
type Held = { at?: boolean; go?: () => void };

async function join(page: Page): Promise<string> {
  const handle = 'ha_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await signIn(page, handle);
  return handle;
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/);
}
async function logOut(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
}
/** is this in the queue: his hint, or a thing that waits */
const inQueue = (page: Page, what: 'hint' | 'items') => page.evaluate(async (what) => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result, table = what === 'hint' ? 'keys' : 'items'; if (!db.objectStoreNames.contains(table)) { db.close(); ok(0); return; }
    const s = db.transaction(table).objectStore(table), c = what === 'hint' ? s.count('hint') : s.count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}), what);
/** how many requests for a person the server has under this man's name */
async function underHisName(handle: string) {
  const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }), cl = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await op.connect(); await cl.connect();
  try { const id = (await op.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id; return (await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [id])).rowCount; } finally { await op.end(); await cl.end(); }
}
/** no signal: he opens the app and presses "I'm not safe", and says yes if he is asked */
async function pressOffline(page: Page) {
  await page.route('**/api/**', (r) => r.abort());
  await page.goto('/?screen=crisis'); await page.waitForTimeout(2000); // longer than the app waits for the phone's own note (1.5 s)
  await saysNoSignal(page); await page.locator('[data-action="crisisNotSafe"]').first().click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  const yes = page.locator('[data-action="askNowYes"]'); if (await yes.isVisible()) await yes.click();
  await page.waitForTimeout(1500);
}

/** this tab does not hear what another one does to the phone */
const deaf = (other: Page) => other.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
/** this tab asks for the queue and is not given it until `letGo` */
async function slowQueue(other: Page) {
  await other.addInitScript(() => {
    const g = globalThis as unknown as Held, wait = new Promise<void>((ok) => { g.go = ok; }), real = indexedDB.open.bind(indexedDB), set = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!.set!;
    IDBFactory.prototype.open = (n: string, v?: number) => { const r = v ? real(n, v) : real(n); if (n === 'mcsa-queue') { g.at = true; Object.defineProperty(r, 'onsuccess', { set(f: (e: Event) => void) { set.call(r, (e: Event) => { void wait.then(() => f.call(r, e)); }); } }); } return r; };
  });
}
async function letGo(other: Page) {
  await other.evaluate(() => { (globalThis as unknown as Held).go!(); }).catch((e: Error) => { if (!/context was destroyed/i.test(e.message)) throw e; });
  await other.waitForTimeout(1500);
}
/** an earlier page of this tab left the queue open: Firefox then empties it at the log-out and does not delete it */
async function leftOpen(page: Page, browserName: string) {
  if (browserName !== 'firefox') return;
  await page.goto('/works-offline.html'); await page.evaluate(() => sessionStorage.setItem('mcsa.leftopen.v1', JSON.stringify(['mcsa-queue'])));
}
const marker = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.journal.mark.v1'));
/** he has logged out: the next person presses with no signal, and none of it is the first man's */
async function nextIsNotHim(page: Page, other: Page, him: string) {
  const context = page.context(), left = await inQueue(page, 'hint'); await other.close(); await page.close();

  const next = await context.newPage(); await pressOffline(next);
  expect.soft(left, 'no note that somebody was signed in').toBe(0);
  expect.soft((await next.locator('body').innerText()).replace(/\s+/g, ' '), 'he is not told that it is saved').not.toContain('Saved on this phone');
  expect.soft(await inQueue(next, 'items'), 'nothing is kept').toBe(0);
  await next.close();
  const back = await context.newPage(); await signIn(back, him); await back.waitForTimeout(2500);
  expect(await underHisName(him), 'no request goes under the first man\'s name').toBe(0);
}

for (const [where, heard] of [['help', true], ['home', false]] as const)
test(`he logs out while another tab, at ${where}, is slow to open the queue${heard ? '' : ' and does not hear it'}: the next person's "I'm not safe" is never his`, async ({ page, context, browserName }) => {
  const him = await join(page), other = await context.newPage(); await other.route('**' + TICKETS, (r) => r.abort());
  if (!heard) await deaf(other);
  await slowQueue(other);
  await Promise.all([other.waitForResponse((r) => r.url().endsWith('/api/me')), other.goto('/?screen=' + where)]);
  await other.waitForFunction(() => (globalThis as unknown as Held).at); await other.waitForTimeout(500); // it has heard who he is, and asks for the queue
  await leftOpen(page, browserName);
  await logOut(page); await page.waitForTimeout(1500); // the first page has asked who is here: nobody
  await letGo(other);
  await nextIsNotHim(page, other, him);
});

/** a man with an account and no sign-in here, on a phone with no marker */
async function account(page: Page) {
  const handle = 'ha_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => {
    const go = async (u: string, b: object) => (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status;
    const s = await go('/api/auth/signup', { handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); await go('/api/auth/signout', {}); return s;
  }, [handle, PASS])).toBe(200);
  expect(await marker(page), 'no marker yet').toBeNull();
  return handle;
}
/** the first answer to "who is here?" is MCSA's own, and reaches this tab only at `go` */
async function lateAnswer(page: Page) {
  let go = () => {}, got = () => {}, first = true;
  const wait = new Promise<void>((ok) => { go = ok; }), at = new Promise<void>((ok) => { got = ok; });
  await page.route('**/api/me', async (r) => {
    if (!first) return r.fallback();
    first = false; const answer = await r.fetch(); expect((await answer.json()).signedIn).toBe(true);
    got(); await wait; await r.fulfill({ response: answer });
  });
  return { at, go };
}

for (const heard of [true, false])
test(`F287: the first Home after a sign-in, on a phone with no marker, is slow to open the queue and he logs out in another tab${heard ? '' : ', which it does not hear'}: the next person's "I'm not safe" is never his`, async ({ page, context, browserName }) => {
  const him = await account(page), other = await context.newPage(); await other.route('**' + TICKETS, (r) => r.abort());
  if (!heard) await deaf(other);
  await slowQueue(other); await signIn(other, him);
  await other.waitForFunction(() => (globalThis as unknown as Held).at); await other.waitForTimeout(500);
  await leftOpen(page, browserName); await logOut(page); await page.waitForTimeout(1500);
  await letGo(other); await nextIsNotHim(page, other, him);
});

for (const had of [true, false])
test(`F287: "he is signed in" reaches a tab only after he has logged out in another, on a phone ${had ? 'with a marker' : 'with none'}: the next person's "I'm not safe" is never his`, async ({ page, context }) => {
  const him = had ? await join(page) : await account(page), other = await context.newPage(); await other.route('**' + TICKETS, (r) => r.abort());
  if (had) await expect.poll(() => marker(page)).toBeTruthy();
  const late = await lateAnswer(other);
  if (had) await other.goto('/?screen=home'); else await signIn(other, him);
  await late.at; await logOut(page); await page.waitForTimeout(1500);
  late.go(); await other.waitForTimeout(2500);
  await nextIsNotHim(page, other, him);
});

test('F287: the phone is cleared again while MCSA is asked the second time: that counts as no answer, never as signed in', async ({ page }) => {
  await join(page); await expect.poll(() => inQueue(page, 'hint')).toBe(1);
  // as a log-out leaves it: no note
  await page.goto('/works-offline.html'); await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result, tx = db.transaction('keys', 'readwrite'); tx.objectStore('keys').delete('hint'); tx.oncomplete = () => { db.close(); ok(); }; }; }));
  expect(await inQueue(page, 'hint')).toBe(0);
  let asked = 0;
  await page.route('**/api/me', async (r) => { asked++; const answer = await r.fetch(); await page.evaluate(() => localStorage.setItem('mcsa.journal.mark.v1', crypto.randomUUID())); await r.fulfill({ response: answer }); });
  await page.goto('/?screen=settings'); await page.waitForTimeout(2500);
  expect(asked, 'asked again once, and no more').toBe(2);
  expect(await inQueue(page, 'hint'), 'no note that somebody is signed in').toBe(0);
  await page.goto('/?screen=crisis'); await page.locator('[data-action="crisisNotSafe"]').first().click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // a question may still be on its way as the page closes
});

test('F287, the check: his first sign-in on a phone, in two tabs at once: his note is written, and both know him', async ({ page, context }) => {
  const him = await account(page); await signIn(page, him); const two = await context.newPage();
  await Promise.all([page.goto('/?screen=home'), two.goto('/?screen=home')]);
  await expect.poll(() => inQueue(page, 'hint')).toBe(1);
  for (const p of [page, two]) { await p.goto('/?screen=settings'); await expect(p.locator('[data-action="logOut"]')).toBeVisible(); }
  expect(await inQueue(two, 'hint')).toBe(1);
});

test('F287, the check: a visitor\'s phone gets no marker', async ({ page }) => {
  for (const at of ['/', '/?screen=home', '/?screen=crisis']) {
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(at)]);
    await page.waitForTimeout(1500); expect(await marker(page), at).toBeNull();
  }
});

test('the check: he is signed in, there is no signal, and he presses it himself: it is kept, and goes as his', async ({ page, context }) => {
  const him = await join(page); await expect.poll(() => inQueue(page, 'hint')).toBe(1); await page.close();
  const his = await context.newPage(); await pressOffline(his);
  await expect(his.locator('body')).toContainText('Saved on this phone, not sent yet.'); expect(await inQueue(his, 'items')).toBe(1); await his.close();
  const back = await context.newPage(); await back.goto('/?screen=home');
  await expect.poll(() => underHisName(him), { timeout: 15_000 }).toBe(1); await expect.poll(() => inQueue(back, 'items')).toBe(0);
});

test('the check: after a log-out the next man signs in, and his note is written', async ({ page }) => {
  await join(page); await expect.poll(() => inQueue(page, 'hint')).toBe(1);
  await logOut(page); await expect.poll(() => inQueue(page, 'hint')).toBe(0);
  await join(page); await expect.poll(() => inQueue(page, 'hint')).toBe(1);
});
