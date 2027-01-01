import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { submitForm } from './targets';

/** F902: another man signs in in a second tab. His sign-in writes several things on the phone, and the first man's page used to ask for a new page at each of them:
 *  two to four times, and in Chromium the tab died of it now and then (3 in 100). The asks are counted here, so this fails every time. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(async ({ request }) => { test.skip(!process.env.PG_URL_OWNER || !(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const PASS = 'correct horse battery', WORDS = 'words of the first man';
async function join(page: Page) {
  const h = 'ao_' + randomBytes(5).toString('hex'); await page.goto('/help');
  expect(await page.evaluate(async ([handle, passphrase]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [h, PASS])).toBe(200); return h;
}
type Seen = { all: string; hidden: boolean; links: string[] };
/** his journal with his words on it; the second man is about to sign in in another tab. The page tells by itself how often it asks and what can be read on it */
async function ready(page: Page, context: BrowserContext, other: string) { const r = await readyAs(page, context); return { ...r, signs: () => r.signs(other) }; }
async function readyAs(page: Page, context: BrowserContext) {
  const me = await join(page); await page.goto('/journal'); await page.waitForLoadState('networkidle');
  await page.getByLabel('Write what you want').fill(WORDS); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.locator('main')).toContainText(WORDS);
  await context.clearCookies({ name: 'mcsa_session' }); const two = await context.newPage(); await two.goto('/signin'); await page.bringToFront();
  const heard: Seen[] = []; page.on('console', (m) => { if (m.text().startsWith('SEEN ')) heard.push(JSON.parse(m.text().slice(5))); });
  const asked: string[] = []; page.on('console', (m) => { if (m.text().startsWith('ASKS ')) asked.push(m.text().slice(5)); });
  // every ask, also one the browser drops because another is under way
  await page.evaluate(() => { const n = (window as unknown as { navigation?: EventTarget }).navigation; if (!n) console.log('ASKS none'); else n.addEventListener('navigate', (e) => console.log('ASKS ' + (e as unknown as { navigationType: string }).navigationType)); });
  await page.evaluate(() => { setInterval(() => console.log('SEEN ' + JSON.stringify({ all: document.body.innerText, hidden: getComputedStyle(document.body).visibility === 'hidden', links: [...document.querySelectorAll('#on-the-way a')].map((a) => a.getAttribute('href')) })), 100); });
  const signs = async (who: string) => { await two.fill('input[name="handle"]', who); await two.fill('input[name="passphrase"]', PASS); await submitForm(two, two.locator('form button')); await two.waitForURL(/screen=home/); };
  /** the phone's list of men is written again, as his next pages do: each time the first man's page hears it */
  const writes = () => two.evaluate(async () => { for (let i = 0; i < 3; i++) { localStorage.setItem('mcsa.whose.v1', localStorage.getItem('mcsa.whose.v1') + ' '); await new Promise((ok) => setTimeout(ok, 50)); } });
  return { heard, asked, signs, writes, two, me };
}
const gone = (s?: Seen) => !!s && (s.hidden || !s.all.includes(WORDS));
async function second(browser: import('@playwright/test').Browser) { const c = await browser.newContext(), h = await join(await c.newPage()); await c.close(); return h; }

test('the new page is slow to come: it is asked for once, nothing of his can be read meanwhile, and then it comes', async ({ page, context, browser, browserName }) => {
  const { heard, asked, signs, writes } = await ready(page, context, await second(browser));
  let come!: () => void, asks = 0; const held = new Promise<void>((ok) => { come = ok; });
  await page.route((u) => u.pathname === '/journal', async (r) => { asks++; await held; await r.continue().catch(() => {}); });
  await signs(); await expect.poll(() => asks).toBeGreaterThan(0); await writes(); await page.waitForTimeout(500); console.log(`ASKED ${browserName} ${asks} ${JSON.stringify(asked)}`); expect.soft(asked, 'asked once').toHaveLength(1); await expect.poll(() => gone(heard.at(-1))).toBe(true);
  await expect.poll(() => heard.at(-1)?.links, { timeout: 4000 }).toEqual([...crisisLines.map((l) => l.href), '/help', '/']); // he isn't left with an empty screen
  await page.waitForTimeout(6000); expect(gone(heard.at(-1))).toBe(true); expect(asks, 'asked once').toBe(1);
  come(); await expect(page.getByLabel('Write what you want')).toBeVisible({ timeout: 15_000 }); await expect(page.locator('body')).not.toContainText(WORDS); await expect(page.locator('#on-the-way')).toHaveCount(0);
});

test('the new page never comes: help and the numbers stay, nothing of his, and it is asked for again when there is signal', async ({ page, context, browser }) => {
  const { heard, signs } = await ready(page, context, await second(browser));
  let asks = 0, signal = false; await page.route((u) => u.pathname === '/journal', async (r) => { asks++; if (signal) await r.continue(); else await r.fulfill({ status: 204 }); }); // the page stays where it is
  await signs(); await expect.poll(() => heard.at(-1)?.links.length, { timeout: 6000 }).toBe(crisisLines.length + 2); expect(gone(heard.at(-1))).toBe(true); expect(asks).toBe(1);
  signal = true; await page.evaluate(() => { dispatchEvent(new Event('online')); }).catch(() => {});
  await expect(page.getByLabel('Write what you want')).toBeVisible({ timeout: 15_000 }); expect(asks).toBe(2); await expect(page.locator('body')).not.toContainText(WORDS);
});

test('he signs in again as himself in the other tab: his page is not hidden, nothing is asked, and the words he was writing stay', async ({ page, context }) => {
  const { heard, asked, signs, writes, me } = await readyAs(page, context); await page.getByLabel('Write what you want').fill('not saved yet');
  await signs(me); await writes(); await page.waitForTimeout(2500);
  expect(asked).toEqual([]); expect(heard.every((s) => !s.hidden && s.links.length === 0)).toBe(true); await expect(page.getByLabel('Write what you want')).toHaveValue('not saved yet'); await expect(page.locator('main')).toContainText(WORDS);
});

test('another man was here, then the first man signs in again: what he had not saved', async ({ page, context, browser, browserName }) => {
  const { signs, two, me } = await readyAs(page, context), other = await second(browser); await page.getByLabel('Write what you want').fill('not saved yet'); await page.waitForTimeout(1500);
  await signs(other); await expect(page.getByLabel('Write what you want')).toBeVisible({ timeout: 15_000 }); await expect(page.locator('main')).not.toContainText(WORDS); const his = await page.getByLabel('Write what you want').inputValue();
  await context.clearCookies({ name: 'mcsa_session' }); await two.goto('/signin'); await signs(me);
  await page.goto('/journal'); await expect(page.locator('main')).toContainText(WORDS, { timeout: 15_000 });
  await expect(page.getByLabel('Write what you want'), 'his own unsaved words, kept encrypted on the phone (F13), come back to him').toHaveValue('not saved yet');
  // KNOWN LIMIT: Firefox puts what stood in the box back when the page loads again, for the other man too, as on main. The shared-phone page (F329) closes it; then this says '' for every browser
  expect(his, 'what the other man sees in the box').toBe(browserName === 'firefox' ? 'not saved yet' : '');
});

/** another man is here and his page does not come: the cover stands */
async function covered(page: Page, context: BrowserContext, browser: import('@playwright/test').Browser) {
  const r = await ready(page, context, await second(browser)); await page.route((u) => u.pathname === '/journal', (route) => route.fulfill({ status: 204 }));
  await r.signs(); await expect.poll(() => r.heard.at(-1)?.links.length, { timeout: 6000 }).toBe(crisisLines.length + 2); return r;
}
for (const [text, path] of [['Open MCSA', '/'], ['I need help now', '/help']]) test(`the page never comes and he presses "${text}": it opens`, async ({ page, context, browser }) => {
  await covered(page, context, browser); await page.locator('#on-the-way').getByRole('link', { name: text }).click({ noWaitAfter: true });
  await page.waitForURL((u) => u.pathname === path, { timeout: 15_000 }); await expect(page.locator('#on-the-way')).toHaveCount(0, { timeout: 15_000 }); await expect(page.locator('body')).not.toContainText(WORDS);
  if (path === '/help') await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('signal comes and goes while the numbers stand there: they are never hidden, and can be pressed', async ({ page, context, browser }) => {
  const { heard, asked } = await covered(page, context, browser); heard.length = 0; const had = asked.length;
  for (let i = 0; i < 2; i++) { await page.evaluate(() => { dispatchEvent(new Event('online')); }); await page.waitForTimeout(300); await page.locator('#on-the-way a[href^="tel:"]').first().click({ trial: true, timeout: 500 }); await page.waitForTimeout(500); }
  await page.waitForTimeout(3500); expect(heard.length).toBeGreaterThan(10); expect(heard.filter((s) => s.hidden || s.links.length !== crisisLines.length + 2)).toEqual([]);
  expect(asked.length - had, 'not at every signal').toBeLessThanOrEqual(2);
});

test('he presses help and it never comes, and then the page does not come either: he can still open MCSA', async ({ page, context, browser }) => {
  test.setTimeout(150_000); const { heard, signs } = await ready(page, context, await second(browser));
  await page.route((u) => ['/journal', '/help'].includes(u.pathname), (r) => r.fulfill({ status: 204 }));
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/help'; a.dataset.sveltekitReload = ''; a.textContent = 'x'; document.body.append(a); a.click(); a.remove(); });
  await signs(); await expect.poll(() => heard.at(-1)?.links, { timeout: 6000 }).toEqual([...crisisLines.map((l) => l.href), '/help']);
  await expect.poll(() => heard.at(-1)?.links, { timeout: 45_000 }).toEqual([...crisisLines.map((l) => l.href), '/help', '/']);
  expect(heard.slice(-20).every((s) => !s.hidden)).toBe(true);
  await page.locator('#on-the-way').getByRole('link', { name: 'Open MCSA' }).click({ noWaitAfter: true }); await page.waitForURL((u) => u.pathname === '/', { timeout: 15_000 }); await expect(page.locator('#on-the-way')).toHaveCount(0, { timeout: 15_000 });
});

test('his own log-out on a slow line: what he is looking at stays until the next page is there', async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]); await page.waitForLoadState('networkidle');
  const heard: Seen[] = []; page.on('console', (m) => { if (m.text().startsWith('SEEN ')) heard.push(JSON.parse(m.text().slice(5))); });
  let come!: () => void, asks = 0; const held = new Promise<void>((ok) => { come = ok; }); await page.route((u) => u.pathname === '/' && !u.search, async (r) => { asks++; await held; await r.continue().catch(() => {}); });
  await page.evaluate(() => { setInterval(() => console.log('SEEN ' + JSON.stringify({ all: '', hidden: getComputedStyle(document.body).visibility === 'hidden', links: [...document.querySelectorAll('#on-the-way a')].map(() => 'x') })), 100); });
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click({ noWaitAfter: true }); await expect.poll(() => asks, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(3000); expect(heard.length).toBeGreaterThan(20); expect(heard.filter((s) => s.hidden || s.links.length)).toEqual([]); expect(asks).toBe(1);
  come(); await page.waitForURL((u) => u.pathname === '/' && !u.search); await expect(page.locator('[data-action="logOutNow"]')).toHaveCount(0, { timeout: 15_000 });
});
