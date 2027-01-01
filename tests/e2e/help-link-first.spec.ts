import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { NUMBERS } from './lines';

// F900: he pressed a link to the help page, and it is still loading (a weak line), when this page hears that he was logged out in another tab.
// That page used to open the front page then, which called off the help page he had asked for.
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ request }) => { test.skip(!process.env.PG_URL_OWNER || !(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });
const PASS = 'correct horse battery', name = () => 'hl_' + randomBytes(5).toString('hex');
async function join(page: Page) {
  const h = name(); await page.goto('/works-offline.html'); expect(await page.evaluate(async (b) => (await (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json()).ok, { handle: h, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(true);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=profile')]); await page.waitForLoadState('networkidle'); return h;
}
/** the help page takes its time; the promise ends when the press has asked for it */
async function slowHelp(page: Page) { let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route((u) => u.pathname === '/help', async (r) => { await held; await r.continue().catch(() => {}); }); return () => go(); }
const link = (page: Page) => page.locator('a[href^="/help"]').first();
async function logsOut(context: BrowserContext) { const two = await context.newPage(); await two.goto('/?screen=settings'); await two.waitForLoadState('networkidle'); return async () => { await two.locator('[data-action="logOut"]').click(); await two.locator('[data-action="logOutNow"]').click(); await two.waitForURL((u) => u.pathname === '/' && !u.search); }; }

/** he is on `from`, with something of his on it, and his settings are open in another tab */
async function ready(page: Page, context: BrowserContext, from: string) {
  const h = await join(page), act = await logsOut(context); await page.goto(from); await page.waitForLoadState('networkidle'); await page.bringToFront(); if (from !== '/journal') { await expect(page.locator('.phone')).toContainText(h, { ignoreCase: true }); return { act, his: h }; }
  await page.getByLabel('Write what you want').fill(WORDS); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.locator('main')).toContainText(WORDS); return { act, his: WORDS };
}
const WORDS = 'words of the first man', loads = (page: Page) => { const urls: string[] = []; page.on('request', (r) => { if (r.isNavigationRequest()) urls.push(new URL(r.url()).pathname); }); return urls; };
const press = async (page: Page) => { const asked = page.waitForRequest((r) => new URL(r.url()).pathname === '/help'); await link(page).focus(); await page.keyboard.press('Enter'); await asked; };
type Seen = { cover: boolean; all: string; parts: number; links: { href: string; high: number; wide: boolean; top: number }[] };
/** the page tells what stands on it, five times a second: Chromium answers no question from outside while a load is under way */
async function tells(page: Page) {
  const heard: Seen[] = []; page.on('console', (m) => { if (m.text().startsWith('SEEN ')) heard.push(JSON.parse(m.text().slice(5))); });
  await page.evaluate(() => { setInterval(() => console.log('SEEN ' + JSON.stringify({ cover: !!document.getElementById('on-the-way'), all: document.documentElement.outerHTML.toLowerCase(), parts: document.body.children.length,
    links: [...document.querySelectorAll('#on-the-way a')].map((a) => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), high: r.height, wide: r.right <= innerWidth, top: r.top }; }) })), 200); });
  return heard;
}
/** nothing of his is on the page any more, only Help and every number */
async function bare(heard: Seen[], his: string) {
  await expect.poll(() => heard.at(-1)?.cover, { timeout: 3000 }).toBe(true); const at = heard.at(-1)!;
  expect(at.all).not.toContain(his.toLowerCase()); expect(at.parts).toBe(1); expect(at.links.map((l) => l.href)).toEqual([...crisisLines.map((l) => l.href), '/help']);
  for (const l of at.links) { expect(l.high).toBeGreaterThanOrEqual(48); expect(l.wide).toBe(true); } expect(at.links[0].top, 'the first number is in view').toBeLessThan(300);
}

for (const from of ['/?screen=profile', '/journal']) {
  test(`the help page is on its way from ${from} when he is logged out in another tab: nothing of his stays readable meanwhile, and it still opens`, async ({ page, context }) => {
    const { act, his } = await ready(page, context, from), go = await slowHelp(page), heard = await tells(page); await press(page); const urls = loads(page);
    await act(); await bare(heard, his); await page.waitForTimeout(1500); await bare(heard, his); go();
    await expect.poll(() => new URL(page.url()).pathname, { timeout: 10_000 }).toBe('/help'); await expect(page.locator(NUMBERS).first()).toBeVisible(); expect(urls, 'nothing else was opened').toEqual([]);
  });
  test(`the help page never comes, from ${from}: after 30 seconds the page leaves, once`, async ({ page, context }) => {
    const { act, his } = await ready(page, context, from); await page.clock.install(); await page.route((u) => u.pathname === '/help', (r) => r.fulfill({ status: 204 })); const heard = await tells(page); await press(page); const urls = loads(page);
    await act(); await page.clock.runFor(1000); await bare(heard, his); await page.clock.runFor(20_000); await bare(heard, his); expect(urls).toEqual([]);
    await page.clock.runFor(12_000); await page.waitForURL((u) => u.pathname === '/' && !u.search); await page.clock.runFor(5000); expect(urls, 'once').toEqual(['/']); await expect(page.locator('#on-the-way')).toHaveCount(0);
  });
  test(`help pressed from ${from} into a new tab, or stopped by a script: this page doesn't wait`, async ({ page, context, browserName }) => {
    const { act } = await ready(page, context, from), urls = loads(page);
    if (from === '/journal') { await page.evaluate(() => window.addEventListener('click', (e) => e.preventDefault(), { once: true })); await link(page).focus(); await page.keyboard.press('Enter'); }
    else { await page.evaluate(() => { const a = document.createElement('a'); a.href = '/help'; a.target = '_blank'; a.textContent = 'new tab'; a.id = 'fresh'; document.body.prepend(a); }); const [two] = await Promise.all([context.waitForEvent('page'), page.locator('#fresh').click()]); await two.close(); }
    await page.bringToFront(); await act(); await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 5000 }); expect(urls, browserName).toEqual(['/']);
  });
}
test('no signal: the press on help is not taken from him', async ({ page, context }) => {
  const { act } = await ready(page, context, '/?screen=profile'); await page.route((u) => u.pathname === '/help', (r) => r.abort('internetdisconnected')); await link(page).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500); await act(); await page.waitForTimeout(1500);
  expect((await page.content()).toLowerCase(), 'what the browser shows, or the first page: nothing of his').not.toContain('hl_');
});
