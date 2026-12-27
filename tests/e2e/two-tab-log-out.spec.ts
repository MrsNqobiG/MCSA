import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { submitForm } from './targets';
import { leftOf } from './left';

/**
 * L1092: in Firefox a store that was still being opened when its page went away stays open to that dead page, and a delete waits for it (L795).
 * The page wrote that down for its own tab only, so a log-out in ANOTHER tab waited, 5 to over 80 seconds. Here the app itself leaves a page
 * early in one tab (the phone never answers that page's open), another tab stands for the dead page (it holds the store and hears nothing), and
 * he logs out in a third. The other browsers let go of a store as its page goes, so there nothing is written down and nobody holds it.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 10_000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'tt_' + Math.random().toString(36).slice(2, 10);
const HALF = 'mcsa.half.';
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
const half = (page: Page) => page.evaluate((p) => Object.entries(localStorage).filter(([k]) => k.startsWith(p)).map(([k, v]) => `${k.slice(p.length)}=${v}`).sort(), HALF);
const join = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [handle, PASS])).toBe(200); };
const signIn = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); await page.waitForLoadState('networkidle'); };
const keep = async (page: Page, words: string) => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.'); };
const keepGoal = async (page: Page) => { await page.goto('/goals'); await page.getByRole('button', { name: 'Set a goal' }).click(); await page.getByLabel('Body & fitness').check(); await page.getByLabel('Your goal, in your own words').fill('Walk with my son'); await page.getByLabel('When (a time or a place)').fill('after supper'); await page.getByLabel('I will (one tiny step)').fill('put on my shoes'); await page.getByRole('button', { name: 'Save my goal' }).click(); await expect(page.locator('main')).toContainText('Walk with my son'); };
const logOut = async (page: Page) => { await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); };
/** a tab that opens this page and goes on before the phone has answered. Gives back every store it was still waiting for: Home opens more than one */
async function leaveEarly(context: BrowserContext, at: string, store: string, before?: (tab: Page) => Promise<unknown>) {
  const tab = await context.newPage();
  await tab.addInitScript(([path, n]) => { const real = IDBFactory.prototype.open, open: string[] = []; IDBFactory.prototype.open = function (...a: Parameters<typeof real>) { if (location.pathname !== path || a[0] !== n) { const r = real.apply(this, a), over = () => { const i = open.indexOf(a[0]); if (i > -1) open.splice(i, 1); }; open.push(a[0]); r.addEventListener('success', over); r.addEventListener('error', over); return r; } (globalThis as { asked?: boolean }).asked = true; open.push(n); return new EventTarget() as IDBOpenDBRequest; }; addEventListener('pagehide', () => { if (location.pathname === path) sessionStorage.setItem('test.unanswered', JSON.stringify(open)); }); }, [new URL(at, 'https://x').pathname, store]);
  await tab.goto(at); await tab.waitForFunction(() => (globalThis as { asked?: boolean }).asked); await before?.(tab); await tab.goto('/works-offline.html');
  return tab.evaluate(() => [...new Set<string>(JSON.parse(sessionStorage.getItem('test.unanswered') ?? '[]'))].sort());
}
/** what Firefox does for that dead page: the store stays open and nobody there hears that it must go */
async function dead(context: BrowserContext, store: string) {
  const tab = await context.newPage(); await tab.goto('/works-offline.html');
  await tab.evaluate((n) => new Promise<void>((ok, no) => { const r = indexedDB.open(n); r.onsuccess = () => { (globalThis as { held?: IDBDatabase }).held = r.result; ok(); }; r.onerror = () => no(r.error); }), store);
  return tab;
}

for (const [store, at] of [['mcsa-queue', '/?screen=home'], ['mcsa-journal', '/journal'], ['mcsa-goals', '/goals']]) test(`he left a page early in one tab and logs out in another: ${store} is cleared at once`, async ({ page, context, browserName }) => {
  const firefox = browserName === 'firefox', a = name(); await join(page, a); await signIn(page, a); await keep(page, 'Words of the first man'); await keepGoal(page);
  const waiting = await leaveEarly(context, at, store); expect(waiting).toContain(store);
  expect.soft(await half(page), 'the names of the stores it was still waiting for, and nothing else').toEqual(firefox ? waiting.map((n) => `${n}=1`) : []);
  if (firefox) await dead(context, store);
  await logOut(page); await expect.poll(() => owed(page), { timeout: 5000 }).toBeNull();
  expect(await leftOf(page)).toEqual([]); expect(await half(page), 'gone with the clearing').toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mcsa.left.')))).toEqual([]);
});

test('two tabs are left early at the same moment: neither store\'s name is lost, and both are cleared at once', async ({ page, context, browserName }) => {
  const firefox = browserName === 'firefox', a = name(); await join(page, a); await signIn(page, a); await keep(page, 'Words of the first man'); await keepGoal(page);
  let go = () => {}, there = 0; const both = new Promise<void>((ok) => { go = ok; }), wait = () => { if (++there === 2) go(); return both; };
  await Promise.all([leaveEarly(context, '/journal', 'mcsa-journal', wait), leaveEarly(context, '/goals', 'mcsa-goals', wait)]);
  expect.soft(await half(page)).toEqual(firefox ? ['mcsa-goals=1', 'mcsa-journal=1'] : []);
  if (firefox) { await dead(context, 'mcsa-journal'); await dead(context, 'mcsa-goals'); }
  await logOut(page); await expect.poll(() => owed(page), { timeout: 5000 }).toBeNull(); expect(await leftOf(page)).toEqual([]);
});

test('another man keeps things on this phone: his stay, and only the leaving man\'s store is emptied', async ({ page, context, browserName }) => {
  const a = name(), b = name(); await join(page, b); await signIn(page, b); await keep(page, 'Words of the other man'); await context.clearCookies();
  await join(page, a); await signIn(page, a); await keep(page, 'Words of the man who leaves');
  await leaveEarly(context, '/journal', 'mcsa-journal~1'); if (browserName === 'firefox') { expect.soft(await half(page)).toEqual(['mcsa-journal~1=1']); await dead(context, 'mcsa-journal~1'); }
  await logOut(page); await expect.poll(() => owed(page), { timeout: 5000 }).toBeNull(); expect(await leftOf(page)).not.toContain('mcsa-journal~1');
  await signIn(page, b); await page.goto('/journal'); await expect(page.locator('main')).toContainText('Words of the other man'); await expect(page.locator('main')).not.toContainText('Words of the man who leaves');
});

test('the phone is too full to write the name down for the other tabs: as before, the clearing waits and stays owed, and ends when that page is gone', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'firefox', 'nothing is written down in this browser');
  const a = name(); await join(page, a); await signIn(page, a); await keep(page, 'Words of the first man');
  await leaveEarly(context, '/journal', 'mcsa-journal', (tab) => tab.evaluate(() => { for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(`fill.${n}.${i}`, 'x'.repeat(n)); } catch { break; } }));
  expect(await half(page)).toEqual([]); const tab = await dead(context, 'mcsa-journal'); await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('fill.')) localStorage.removeItem(k); });
  await logOut(page); await page.waitForTimeout(3000); expect(await owed(page), 'still written down').toBe('w');
  await tab.close(); await expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull(); expect(await leftOf(page)).toEqual([]);
});
