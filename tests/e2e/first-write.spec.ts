import { createHash } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { leftOf } from './left';
import { submitForm } from './targets';

/**
 * F280: a page whose FIRST word with this phone's private stores is a save. It must know whose page it is from the moment it opened: if he logs out
 * in another tab and then comes back to it, nothing is kept, and the next man reads nothing. The real pages; two accounts, made once for them all.
 */
test.use({ serviceWorkers: 'block' });
const PASS = 'correct horse battery', WORDS = 'Words of the first man', WHOSE = 'mcsa.whose.v1';
const tag = (h: string) => createHash('sha256').update('mcsa-whose|' + h.toLowerCase()).digest('hex').slice(0, 16);
const main = (p: Page) => p.locator('main');
let a = '', b = '';
test.beforeAll(async ({ browser }) => {
  if (!process.env.PG_URL_OWNER) return;
  const page = await (await browser.newContext()).newPage(); await page.goto('/help');
  [a, b] = await page.evaluate(async (p) => { const made: string[] = []; for (let i = 0; i < 2; i++) { const handle = 'fw_' + Math.random().toString(36).slice(2, 10); const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) }); if (r.status === 200) made.push(handle); } return made; }, PASS);
  expect(b).toBeTruthy(); await page.context().close();
});
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });

const now = (p: Page) => p.evaluate((k) => { const w = JSON.parse(localStorage.getItem(k) ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }, WHOSE);
/** through the real sign-in page; done when the phone has written down that it is his */
async function signIn(p: Page, h: string) {
  await p.goto('/signin'); await p.fill('input[name="handle"]', h); await p.fill('input[name="passphrase"]', PASS); await submitForm(p, p.locator('form button')); await p.waitForURL(/screen=home/);
  await expect.poll(() => now(p), { timeout: 20_000 }).toBe(tag(h));
}
async function logOut(p: Page) {
  await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=settings')]);
  await p.locator('[data-action="logOut"]').click(); await p.locator('[data-action="logOutNow"]').click(); await p.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => p.evaluate(() => localStorage.getItem('mcsa.out.v1')), { timeout: 15_000 }).toBeNull();
}
/** this page never hears that another tab changed the phone's lists, as one the phone had put to sleep */
const deaf = (p: Page) => p.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
const fillPlan = async (p: Page) => { await expect(p.getByRole('button', { name: 'Start', exact: true })).toBeEnabled(); await p.getByLabel('Body & fitness').check(); await p.locator('#pn-title').fill(WORDS); await p.locator('#pn-when').fill('after supper'); await p.locator('#pn-will').fill('walk for ten minutes'); };
const PAGES: { what: string; url: string; ready: (p: Page) => Promise<unknown>; save: (p: Page) => Promise<unknown> }[] = [
  { what: 'a new Plan', url: '/better-man/plans/new', ready: fillPlan, save: (p) => p.getByRole('button', { name: 'Start', exact: true }).click() },
  { what: 'a Plan from a lesson', url: '/better-man/plans/from-lesson?course=fatherhood-steady&lesson=l1', ready: async (p) => { await p.locator('.tpl').first().click(); await p.locator('#fl-title').fill(WORDS); }, save: (p) => p.locator('form button[type="submit"]').click() },
  { what: 'a task offered to him', url: '/better-man/tasks/offer', ready: (p) => expect(p.getByRole('button', { name: 'Accept' })).toBeEnabled(), save: (p) => p.getByRole('button', { name: 'Accept' }).click() },
  { what: 'whether a tool helped', url: '/better-man/tools/worry-time/after', ready: (p) => expect(p.getByRole('button', { name: 'Skip' })).toBeVisible(), save: (p) => p.locator('section .row button').first().click() },
  { what: 'a finished lesson', url: '/better-man/courses/fatherhood-steady/lesson/l1', ready: (p) => expect(p.getByRole('link', { name: 'Done with this lesson' })).toBeVisible(), save: (p) => p.getByRole('link', { name: 'Done with this lesson' }).click() },
  { what: 'his look-back', url: '/better-man/lookback', ready: async (p) => { await expect(main(p)).toHaveAttribute('data-state', 'ready'); await p.locator('#lb-did').fill(WORDS); }, save: (p) => p.getByRole('button', { name: 'Save on this phone' }).click() }
];
/** the made-up offer a demo build shows to a man who is signed out: its Accept writes on the phone alone. Whose page it is comes from his cookie, not from this */
const offer = (p: Page) => p.route('**/better-man/tasks/offer', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/signedIn:\s*(true|false)([^{}]*demo:\s*)false/, 'signedIn:false$2true') }); });
const running = (p: Page) => p.waitForFunction(() => (window as unknown as { mcsaAwake?: boolean }).mcsaAwake); // the app's code runs in this page
/** he comes back to that page and saves. It may have left for the first page by then, or leave as he presses: that is right */
async function comeBack(p: Page, url: string, save: (p: Page) => Promise<unknown>) {
  await p.waitForTimeout(500);
  if (new URL(p.url()).pathname === new URL(url, 'https://x').pathname) await save(p);
  await p.waitForTimeout(1500);
}
async function nothingForTheNext(page: Page, context: BrowserContext) {
  expect(await leftOf(page, /^mcsa-(journal|goals|courses|growth|week)/), 'nothing of his is kept').toEqual([]);
  await context.clearCookies(); await signIn(page, b);
  await page.goto('/goals'); await expect(main(page)).toBeVisible(); await page.waitForTimeout(500); await expect(page.locator('body')).not.toContainText(WORDS);
  await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet');
}

for (const { what, url, ready, save } of PAGES) for (const hears of what === 'a new Plan' ? [true, false] : [false]) test(`F280: ${what}: the page was opened as him, he logs out in another tab and then saves${hears ? ' (the page hears of the log-out)' : ''}: nothing is kept`, async ({ page, context }) => {
  await signIn(page, a); await page.goto('/works-offline.html');
  const other = await context.newPage(); if (!hears) await deaf(other); await offer(other); await other.goto(url); await running(other); await ready(other);
  await logOut(page); await comeBack(other, url, save); await nothingForTheNext(page, context);
});
for (const [early, left] of [[false, true], [true, true], [true, false]]) test(`F280: the same for a new Plan reached from Home without a reload${early ? ', before Home knew who was there' : ''}${left ? '' : '; he logs out before he leaves Home'}`, async ({ page, context }) => {
  await signIn(page, a); await page.goto('/works-offline.html');
  const other = await context.newPage(); await deaf(other);
  if (early) { await other.route('**/api/me', () => { /* no answer yet: Home has opened no store */ }); await other.goto('/?screen=home'); }
  else await Promise.all([other.waitForResponse((r) => r.url().endsWith('/api/me')), other.goto('/?screen=home')]);
  await running(other);
  await other.evaluate(() => { (window as unknown as { same: boolean }).same = true; const l = document.createElement('a'); l.href = '/better-man/plans/new'; l.id = 'go-there'; l.textContent = 'Go'; document.body.prepend(l); }); // the app's own router takes any link
  if (!left) await logOut(page);
  await other.locator('#go-there').click(); await other.waitForURL('**/better-man/plans/new'); await fillPlan(other); expect(await other.evaluate(() => (window as unknown as { same?: boolean }).same), 'no reload').toBe(true);
  if (left) await logOut(page);
  await comeBack(other, '/better-man/plans/new', PAGES[0].save); await nothingForTheNext(page, context);
});
/** Home counts the last man as there until the phone hears otherwise: a sign-up on it must not take that for a log-out of the new man */
for (const before of ['nobody', 'a man who kept nothing', 'a man who kept a Plan']) test(`F280: a man signs up on Home, on a phone where ${before === 'nobody' ? 'nobody was' : before + ' was last, his sign-in run out'}: his codes stay, and he goes on as himself`, async ({ page, context }) => {
  if (before !== 'nobody') {
    await signIn(page, a); if (before.endsWith('Plan')) { await page.goto('/better-man/plans/new'); await fillPlan(page); await PAGES[0].save(page); await page.waitForURL(/plans\/\d+/); }
    await page.goto('/works-offline.html'); await context.clearCookies();
  }
  await page.goto('/?screen=popia'); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const c = 'fw_' + Math.random().toString(36).slice(2, 10); await page.fill('input[name="handle"]', c); await page.fill('input[name="passphrase"]', PASS);
  if (before.endsWith('nothing')) await page.evaluate(() => localStorage.removeItem('mcsa.journal.mark.v1')); // the phone has no marker: no store has been written here
  await page.locator('[data-host-screen="join"] button.primary').click();
  const codes = page.locator('[data-host-screen="codes"]'); await expect(codes.locator('.codes li')).toHaveCount(5); await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; }); await expect.poll(() => now(page), { timeout: 20_000 }).toBe(tag(c)); await page.waitForTimeout(1000); await expect(codes.locator('.codes li')).toHaveCount(5);
  await codes.locator('input[type="checkbox"]').check(); await codes.locator('button.primary').click(); await expect(codes).toHaveCount(0); await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as { same?: boolean }).same), 'the page never left, as it does after a log-out elsewhere').toBe(true); await expect(page.locator('body')).not.toContainText(/logged out|This phone is cleared/i); expect(await page.evaluate(async () => (await (await fetch('/api/me')).json()).handle)).toBe(c);
  await page.goto('/goals'); await expect(main(page)).toBeVisible(); await page.waitForTimeout(500); await expect(page.locator('body')).not.toContainText(WORDS);
});
test('F280: what a man writes before he has signed in on this phone becomes his when he does', async ({ page }) => {
  await page.goto('/better-man/plans/new'); await fillPlan(page); await PAGES[0].save(page); await page.waitForURL(/\/better-man\/plans\/\d+/);
  await signIn(page, a); await page.goto('/goals'); await expect(main(page)).toContainText(WORDS);
});

/** a link the app's own router takes, so the page never loads again */
const go = async (p: Page, href: string) => { await p.evaluate((h) => { document.getElementById('go-there')?.remove(); const l = document.createElement('a'); l.href = h; l.id = 'go-there'; l.textContent = 'Go'; document.body.prepend(l); }, href); await p.locator('#go-there').click(); };
/** Home with no answer yet from MCSA or from the queue: it can't tell who is there. It came from his journal, so the code that hears a log-out is here */
async function homeInTheDark(other: Page) {
  await other.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...x: Parameters<typeof real>) { return x[0] === 'mcsa-queue' ? (new EventTarget() as IDBOpenDBRequest) : real.apply(this, x); }; });
  await other.route('**/api/me', () => { /* no answer yet */ }); await other.goto('/journal'); await running(other); await expect(main(other)).toContainText('Nothing written yet');
  await other.evaluate(() => { (window as unknown as { same: boolean }).same = true; }); await go(other, '/?screen=home'); await other.waitForURL(/screen=home/); await other.waitForTimeout(500);
}
test('F285: Home hears the log-out before it knows who is there; he goes on from it to a new Plan without a reload: nothing is kept', async ({ page, context }) => {
  await signIn(page, a); await page.goto('/works-offline.html'); const other = await context.newPage(); await homeInTheDark(other);
  await logOut(page); await other.waitForTimeout(500); expect(await other.evaluate(() => (window as unknown as { same?: boolean }).same), 'it stayed on Home').toBe(true);
  await go(other, '/better-man/plans/new'); await other.waitForURL('**/better-man/plans/new'); await fillPlan(other); await comeBack(other, '/better-man/plans/new', PAGES[0].save); await nothingForTheNext(page, context);
});
test('F285: the same, but another man signs in before he saves: he is not given it', async ({ page, context }) => {
  await signIn(page, a); await page.goto('/works-offline.html'); const other = await context.newPage(); await homeInTheDark(other);
  await logOut(page); await other.waitForTimeout(500); await go(other, '/better-man/plans/new'); await other.waitForURL('**/better-man/plans/new'); await fillPlan(other);
  await signIn(page, b); await comeBack(other, '/better-man/plans/new', PAGES[0].save);
  await page.goto('/goals'); await expect(main(page)).toBeVisible(); await page.waitForTimeout(500); await expect(page.locator('body')).not.toContainText(WORDS);
});
