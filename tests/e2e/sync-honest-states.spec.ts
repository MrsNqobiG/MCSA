import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { watchPage } from './targets';

/**
 * O4 loop 2 (operator, 21 Nov: "the UI shows the honest state everywhere"). Before: a check-in or consent move made with
 * no signal showed "Saved on this phone, not sent yet", and when it went through later the line simply disappeared —
 * he was never told it was sent. Now one line says where his kept writes are, from the sync manager's states:
 * saved on this phone → sending → "Sent." only once OUR server has taken it; or plainly not sent. Written before the
 * change (it failed: no line existed). The help request keeps its own line (ticket-status) until loop 3.
 */
test.use({ serviceWorkers: 'block' });
const STATUS = '[data-host="sync-status"]';
const SWITCH = '[data-action="c.toggle"]';
const RESEARCH = 2;

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'sh_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(status).toBe(200);
}
async function open(page: Page, screen: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
}
/** Signal back: the browser's own 'online' event. */
async function reconnect(context: BrowserContext) { await context.setOffline(true); await context.setOffline(false); }

test('a check-in made with no signal: a server error never shows "Sent."; the server\'s yes does, without a reload', async ({ page, context }) => {
  await join(page);
  await open(page, 'home');
  await context.setOffline(true);
  await page.locator('[data-action="openCheckin"]').click();
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); // "Okay"
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  // signal returns but our server fails: still kept, never "Sent."
  await page.route('**/api/checkin', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }));
  const failed = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/checkin', { timeout: 20_000 });
  await context.setOffline(false);
  await failed;
  await page.waitForTimeout(1500);
  await expect(page.locator(STATUS)).toContainText("Saved on this phone. We can't tell if it was sent yet."); // a 500 may come after it was stored
  await page.unroute('**/api/checkin');
  // now our server takes it
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/checkin' && r.status() === 200, { timeout: 20_000 });
  await reconnect(context);
  const res = await landed;
  expect(res.request().postDataJSON()).toMatchObject({ moodId: expect.any(String) });
  await expect(page.locator(STATUS)).toHaveText('Sent.', { timeout: 10_000 });
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'no reload').toBe(true);
});

test('a consent move made with no signal says "Sent." once the server takes it', async ({ page, context }) => {
  await join(page);
  await open(page, 'privacy');
  await context.setOffline(true);
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/consent' && r.request().method() === 'POST' && r.status() === 200, { timeout: 20_000 });
  await context.setOffline(false);
  await landed;
  await expect(page.locator(STATUS)).toHaveText('Sent.', { timeout: 10_000 });
});

test('the line is never on HELP, and log-out clears it', async ({ page, context, browserName }) => {
  // Safari in CI: after the browser was set offline and back, a part of the page asked for later never loaded ("Importing a module
  // script failed", five runs). The tool's offline switch is at fault there, not the app, so on other browsers the server alone is cut.
  const chromium = browserName === 'chromium', api = '**/api/**';
  const cut = () => (chromium ? context.setOffline(true) : page.route(api, (r) => r.abort()));
  const back = () => (chromium ? context.setOffline(false) : page.unroute(api));
  await join(page);
  await open(page, 'home');
  await cut();
  await page.locator('[data-action="openCheckin"]').click();
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(page.locator(STATUS)).toContainText(chromium ? 'not sent yet' : "We can't tell if it was sent yet"); // a phone that says it has signal cannot know
  // the designed "no connection" panel (G1) covers the screen until he answers it; one tap clears it
  const panel = page.locator('[data-host-screen="queued"] button').first();
  if (await panel.isVisible()) await panel.click();
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(page.locator(STATUS)).toHaveText(''); // the numbers come first; nothing over them
  await back();
  await open(page, 'settings');
  await page.evaluate(() => addEventListener('vite:preloadError', (e) => console.error('preload failed: ' + String((e as Event & { payload?: Error }).payload?.message)))); // the app swallows this to fall back to the browser's own question; here it goes on record
  const explain = watchPage(page); // WebKit: the log-out panel did not open here, cause not known yet; a failure says what the page reported
  await page.locator('[data-action="logOut"]').click(); await explain(() => expect(page.locator('[data-action="logOutNow"]')).toBeVisible()); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect(page.locator(STATUS)).toHaveText('');
});

test('a consent answer kept on his phone, and his sign-in has ended: the line says that he must sign in, not only that it was not sent', async ({ page, context }) => {
  await join(page); await open(page, 'privacy'); await context.setOffline(true); await page.locator(SWITCH).nth(RESEARCH).click(); await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await context.clearCookies({ name: 'mcsa_session' }); await context.setOffline(false);
  await expect(page.locator(STATUS)).toHaveText("Not sent: you're signed out. Saved on this phone; it goes when you sign in here again.", { timeout: 20_000 });
});
test('one check-in that may have arrived, then his sign-in ends: the line says that he must sign in', async ({ page, context }) => {
  await join(page); await open(page, 'home'); await page.route('**/api/checkin', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }));
  await page.locator('[data-action="openCheckin"]').click(); await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await expect(page.locator(STATUS)).toContainText("We can't tell if it was sent yet. It goes again when you open the app and MCSA can be reached.");
  await page.unroute('**/api/checkin'); await context.clearCookies({ name: 'mcsa_session' }); await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(page.locator(STATUS)).toContainText("We can't tell if it was sent yet. You're signed out: sign in here and it goes again.", { timeout: 20_000 });
});
