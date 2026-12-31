import { test, expect, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';

/** L872: his request went, and the page looks now and then where it is (F82). Once he logs out on that page, nothing more is asked for it. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000, viewport: { width: 320, height: 640 } });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const status = (page: Page) => page.locator('[data-host="ticket-status"]');
const back = (page: Page) => page.locator('.phone [data-action="back"]').first().click();
const help = (page: Page) => page.locator('[data-action="goHelp"]').first().click();
const logOut = async (page: Page) => { await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); };

async function joined(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'wl_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}

/** signed in, his request sent and looked at once, and he is back in Settings. Every later look is counted. */
async function sentAndWatched(page: Page) {
  await page.clock.install();
  await joined(page);
  const looks: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets/status')) looks.push(r.url()); });
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await help(page); await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect(status(page)).toContainText('Sent to the on-call team');
  await page.clock.runFor(6000); await expect.poll(() => looks.length).toBeGreaterThan(0); // the watch is running
  await expect.poll(async () => { if (!(await page.locator('[data-action="logOut"]').isVisible())) await back(page); return page.locator('[data-action="logOut"]').isVisible(); }).toBe(true);
  return looks;
}
/** eleven minutes on, past the last planned look, with the numbers in front of him */
async function nothingMore(page: Page, looks: string[], had: number) {
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.clock.runFor(11 * 60_000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(300);
  expect(looks.length, 'looks after the log-out').toBe(had);
}

test('it is watched: without a log-out the page does look again', async ({ page }) => {
  const looks = await sentAndWatched(page), had = looks.length;
  await page.clock.runFor(5000); await help(page);
  await expect.poll(() => looks.length).toBeGreaterThan(had);
});

/** he opened the app with no signal: MCSA has not said who he is, his phone has. Signal comes back without a reload */
for (const answers of [true, false]) test(`known only from his phone, no reload: his request goes and he sees it was taken${answers ? '' : ', also while MCSA still does not say who he is'}`, async ({ page }) => {
  await joined(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(500);
  await page.route('**/api/me', (r) => r.abort()); await page.route('**/api/crisis/tickets', (r) => r.abort());
  await page.route('**/api/crisis/tickets/status', (r) => r.fulfill({ json: { ok: true, state: 'taken' } }));
  await page.goto('/?screen=crisis'); await saysNoSignal(page); await page.locator('[data-action="crisisNotSafe"]').click(); await page.locator('[data-action="askNowYes"]').click();
  await expect(status(page)).toContainText('not sent yet');
  await page.unroute('**/api/crisis/tickets'); if (answers) await page.unroute('**/api/me');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(status(page)).toContainText('An on-call professional has taken your request', { timeout: 25_000 });
});

test('he logs out and MCSA does not answer: the page stays, and asks nothing more', async ({ page }) => {
  const looks = await sentAndWatched(page); await page.route('**/api/auth/signout', (r) => r.abort());
  await logOut(page); await expect(page.locator('body')).toContainText(/This phone is cleared/); const had = looks.length;
  await help(page); await nothingMore(page, looks, had);
});

test('he presses HELP while the log-out is on its way, and it goes through: the numbers stay, and nothing more is asked', async ({ page }) => {
  const looks = await sentAndWatched(page);
  let go!: () => void; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await r.continue(); });
  await logOut(page); await help(page); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/auth/signout') && r.ok()), go()]); await page.waitForTimeout(300);
  await nothingMore(page, looks, looks.length);
});

test('he is logged out and the numbers are still open; then the signal goes: this phone never takes him for signed in again', async ({ page }) => {
  const looks = await sentAndWatched(page), asked: string[] = [];
  let go!: () => void; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await r.continue(); });
  await logOut(page); await help(page); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/auth/signout') && r.ok()), go()]); await page.waitForTimeout(300);
  await page.route('**/api/me', (r) => { asked.push('me'); return r.abort(); }); const had = looks.length;
  for (let i = 0; i < 12; i++) { await page.clock.runFor(60_000); await page.waitForTimeout(100); } // slowly: a check that fails gets its turn before the next planned look
  await nothingMore(page, looks, had); expect(asked, 'nor who is here').toEqual([]);
});

test('he logs out in another tab while the numbers are open here: this page asks nothing more either', async ({ page, context }) => {
  const looks = await sentAndWatched(page); await help(page);
  const other = await context.newPage(); await Promise.all([other.waitForResponse((r) => r.url().endsWith('/api/me')), other.goto('/?screen=settings')]); await other.waitForLoadState('networkidle');
  await logOut(other); await other.waitForURL((u) => u.pathname === '/' && !u.search); await page.waitForTimeout(500);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.clock.runFor(2000); // he looks at this tab again
  await nothingMore(page, looks, looks.length);
});

test('MCSA was asked who is here before he logged out, and answers after it: he is not taken for signed in again', async ({ page }) => {
  await page.clock.install(); await joined(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(500);
  await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me') && r.status() === 503), page.goto('/?screen=settings')]); await expect(page.locator('[data-action="logOut"]')).toBeVisible();
  let started = 0, asked = 0, go!: () => void; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/me', async (r) => { started++; const res = await r.fetch(); asked++; await held; await r.fulfill({ response: res }); });
  await expect.poll(async () => { if (!started) await page.clock.runFor(4_000); return started; }, { timeout: 20_000 }).toBe(1); await expect.poll(() => asked).toBe(1); // it says he is signed in, and is on its way. In steps: a slow machine sets the page's timer late
  let out!: () => void; const slow = new Promise<void>((ok) => { out = ok; }); await page.route('**/api/auth/signout', async (r) => { await slow; await r.continue(); });
  await logOut(page); await help(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/auth/signout') && r.ok()), out()]); await page.waitForTimeout(300);
  const more: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/')) more.push(new URL(r.url()).pathname); });
  go(); await page.waitForTimeout(500); expect(more, 'nothing is asked as his').toEqual([]); await expect(page.getByRole('button', { name: /not safe/i })).toHaveCount(0);
});

for (const [what, lines] of [['is with the team, and the answer is slow', /We can't tell if it was sent|Sent to the on-call team/], ['surely did not go', /Not sent: you're signed out/]] as const) test(`he logs out while his request ${what}: "not sent" only when that is certain`, async ({ page }) => {
  await joined(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  let out!: () => void; const slow = new Promise<void>((ok) => { out = ok; }); await page.route('**/api/auth/signout', async (r) => { await slow; await r.continue(); });
  let stored = 0; await page.route('**/api/crisis/tickets', async (r) => { if (what.startsWith('is')) { await r.fetch(); stored++; await new Promise(() => {}); } else { stored++; await r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } }); } });
  await logOut(page); await help(page); await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => stored).toBe(1); await page.waitForTimeout(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/auth/signout')), out()]); await expect(status(page)).toContainText(lines); if (what.startsWith('is')) await expect(status(page)).not.toContainText('Not sent');
});
