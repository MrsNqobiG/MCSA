import { test, expect, type Page } from '@playwright/test';

/**
 * L949: Back can bring a page here exactly as it was left. That keeps the words he typed, but it would also show the next person on
 * a shared phone what the page held about him. So after a log-out on this phone the page is opened again instead. The browsers these
 * tests run in never keep a page for Back, so the browser's own signal for it ('pageshow', persisted) is sent by the test.
 */
const back = (page: Page) => page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
const same = (page: Page) => page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true).catch(() => false);
// what a log-out does to this phone's marker (private-wipe.js); the test below asks a real one
const MARK = 'mcsa.journal.mark.v1';
const logOutElsewhere = (page: Page) => page.evaluate((k) => localStorage.removeItem(k), MARK);
const someoneHere = (page: Page) => page.addInitScript((k) => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem(k, 'synthetic-mark'); } }, MARK);

test('nobody logged out: Back gives him his page as it was, with what he typed', async ({ page }) => {
  await someoneHere(page);
  await page.goto('/goals');
  await page.waitForLoadState('networkidle');
  const box = page.locator('#goal-title');
  if (!(await box.isVisible())) await page.getByRole('button', { name: /goal/i }).first().click();
  await box.fill('synthetic words');
  await back(page);
  await page.waitForTimeout(500);
  expect(await same(page)).toBe(true);
  await expect(box).toHaveValue('synthetic words');
});
for (const path of ['/settings/contact', '/goals', '/firesides', '/better-man/lookback']) {
  test(`someone logged out on this phone since: ${path} is opened again, empty`, async ({ page }) => {
    await someoneHere(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await logOutElsewhere(page);
    await Promise.all([page.waitForEvent('load'), back(page)]);
    expect(await same(page)).toBe(false);
    await expect(page.locator('body')).toBeVisible();
  });
}
test('the numbers are never taken away, whoever logged out', async ({ page }) => {
  await someoneHere(page);
  await page.goto('/help/numbers');
  await page.waitForLoadState('networkidle');
  await logOutElsewhere(page);
  await back(page);
  await page.waitForTimeout(500);
  expect(await same(page)).toBe(true);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});
test('another man has signed in since, with no log-out: the page is opened again', async ({ page, context, baseURL }) => {
  await someoneHere(page);
  await page.goto('/settings/contact');
  await page.waitForLoadState('networkidle');
  await context.addCookies([{ name: 'mcsa_named', value: 'ab'.repeat(8), url: baseURL! }]);
  await Promise.all([page.waitForEvent('load'), back(page)]);
  expect(await same(page)).toBe(false);
});

test('a real log-out in another tab: his page is opened again on Back', async ({ page, context }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'bk_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
  const tab = await context.newPage();
  await tab.goto('/?screen=home');
  await expect.poll(() => tab.evaluate((k) => localStorage.getItem(k), MARK)).toBeTruthy(); // his marker is there
  // a page the browser keeps for Back is asleep, so it hears nothing of the log-out while it happens (a page still open leaves at once)
  await page.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
  await page.goto('/settings/contact');
  await page.waitForLoadState('networkidle');
  await tab.goto('/?screen=settings');
  await tab.locator('[data-action="logOut"]').click();
  await tab.locator('[data-action="logOutNow"]').click();
  await expect(tab.locator('.phone[data-screen="landing"]')).toBeVisible(); // MCSA answered, so he is out and on the first page
  await Promise.all([page.waitForEvent('load'), back(page)]);
  expect(await same(page)).toBe(false);
});
