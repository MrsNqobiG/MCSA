import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';
import { NUMBERS } from './lines';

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
  await page.locator('[data-action="crisisNotSafe"]').first().click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  const yes = page.getByRole('button', { name: /^Yes/ }); if (await yes.isVisible()) await yes.click();
  await page.waitForTimeout(1500);
}

for (const [where, heard] of [['help', true], ['home', false]] as const)
test(`he logs out while another tab, at ${where}, is slow to open the queue${heard ? '' : ' and does not hear it'}: the next person's "I'm not safe" is never his`, async ({ page, context, browserName }) => {
  const him = await join(page), other = await context.newPage(); await other.route('**' + TICKETS, (r) => r.abort());
  if (!heard) await other.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
  await other.addInitScript(() => {
    const g = globalThis as unknown as Held, wait = new Promise<void>((ok) => { g.go = ok; }), real = indexedDB.open.bind(indexedDB), set = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!.set!;
    IDBFactory.prototype.open = (n: string, v?: number) => { const r = v ? real(n, v) : real(n); if (n === 'mcsa-queue') { g.at = true; Object.defineProperty(r, 'onsuccess', { set(f: (e: Event) => void) { set.call(r, (e: Event) => { void wait.then(() => f.call(r, e)); }); } }); } return r; };
  });
  await Promise.all([other.waitForResponse((r) => r.url().endsWith('/api/me')), other.goto('/?screen=' + where)]);
  await other.waitForFunction(() => (globalThis as unknown as Held).at); await other.waitForTimeout(500); // it has heard who he is, and asks for the queue
  if (browserName === 'firefox') { await page.goto('/works-offline.html'); await page.evaluate(() => sessionStorage.setItem('mcsa.leftopen.v1', JSON.stringify(['mcsa-queue']))); } // an earlier page of this tab left it open: it is emptied, not deleted
  await logOut(page); await page.waitForTimeout(1500); // the first page has asked who is here: nobody
  await other.evaluate(() => { (globalThis as unknown as Held).go!(); }).catch((e: Error) => { if (!/context was destroyed/i.test(e.message)) throw e; });
  await other.waitForTimeout(1500);
  const left = await inQueue(page, 'hint'); await other.close(); await page.close();

  const next = await context.newPage(); await pressOffline(next);
  expect.soft(left, 'no note that somebody was signed in').toBe(0);
  expect.soft((await next.locator('body').innerText()).replace(/\s+/g, ' '), 'he is not told that it is saved').not.toContain('Saved on this phone');
  expect.soft(await inQueue(next, 'items'), 'nothing is kept').toBe(0);
  await next.close();
  const back = await context.newPage(); await signIn(back, him); await back.waitForTimeout(2500);
  expect(await underHisName(him), 'no request goes under the first man\'s name').toBe(0);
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
