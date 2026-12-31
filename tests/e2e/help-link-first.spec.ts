import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { NUMBERS } from './lines';

// L1422: he pressed a link to the help page, and it is still loading (a weak line), when this page hears that he was logged out in another tab.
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

for (const from of ['/?screen=profile', '/journal']) test(`the help page is on its way from ${from} when he is logged out in another tab: it still opens`, async ({ page, context }) => {
  await join(page); const act = await logsOut(context); await page.goto(from); await page.waitForLoadState('networkidle'); await page.bringToFront();
  const go = await slowHelp(page), asked = page.waitForRequest((r) => new URL(r.url()).pathname === '/help'); await link(page).focus(); await page.keyboard.press('Enter'); await asked;
  const urls: string[] = []; page.on('request', (r) => { if (r.isNavigationRequest()) urls.push(new URL(r.url()).pathname); });
  await act(); await page.waitForTimeout(1500); go();
  await expect.poll(() => new URL(page.url()).pathname, { timeout: 10_000 }).toBe('/help'); await expect(page.locator(NUMBERS).first()).toBeVisible(); expect(urls, 'nothing else was opened').toEqual([]);
});
