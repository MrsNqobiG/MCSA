import { test, expect, type Page } from '@playwright/test';

/** L872: his request went, and the page looks now and then where it is (F82). Once he logs out on that page, nothing more is asked for it. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000, viewport: { width: 320, height: 640 } });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const status = (page: Page) => page.locator('[data-host="ticket-status"]');
const back = (page: Page) => page.locator('.phone [data-action="back"]').first().click();
const help = (page: Page) => page.locator('[data-action="goHelp"]').first().click();
const logOut = async (page: Page) => { await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); };

/** signed in, his request sent and looked at once, and he is back in Settings. Every later look is counted. */
async function sentAndWatched(page: Page) {
  await page.clock.install();
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'wl_' + Math.random().toString(36).slice(2, 10))).toBe(200);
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

test('he logs out in another tab while the numbers are open here: this page asks nothing more either', async ({ page, context }) => {
  const looks = await sentAndWatched(page); await help(page);
  const other = await context.newPage(); await Promise.all([other.waitForResponse((r) => r.url().endsWith('/api/me')), other.goto('/?screen=settings')]); await other.waitForLoadState('networkidle');
  await logOut(other); await other.waitForURL((u) => u.pathname === '/' && !u.search); await page.waitForTimeout(500);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.clock.runFor(2000); // he looks at this tab again
  await nothingMore(page, looks, looks.length);
});
