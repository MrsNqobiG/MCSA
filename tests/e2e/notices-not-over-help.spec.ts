import { test, expect, type Page } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';

/**
 * L1000: a slow answer that lands after he has gone to HELP. Its notice used to open on top of the numbers, with no way to them but "Sharp".
 * It waits now until he leaves HELP, as the notice about what is kept on the phone already did (#30).
 */
test.beforeEach(({}, info) => { info.setTimeout(60_000); });
const join = async (page: Page) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'noh_' + Math.random().toString(36).slice(2, 10))).toBe(200);
};
const help = (page: Page) => page.locator('.phone[data-screen="help"]');
const toHelp = async (page: Page) => {
  const way = page.locator('.help-badge, [data-action="tb.go"]:has-text("help"), .phone [data-action="goHelp"]').first();
  for (let i = 0; i < 4 && !(await way.isVisible()); i++) { await page.locator('.phone [data-action="back"]').first().click(); await page.waitForTimeout(300); } // the booking screen: back first, as he would
  await way.click(); await expect(help(page)).toBeVisible();
};
/** the numbers can be pressed: nothing lies on top of the first one */
const free = async (page: Page) => { await expect(page.locator('.panel')).toHaveCount(0); await page.locator('a[href^="tel:"]').first().click({ trial: true, timeout: 2000 }); };
const back = (page: Page) => page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();

test('a session he asked for is answered after he has gone to HELP: the numbers stay free, and he is told when he leaves them', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const ex = await browser.newContext(), handle = (await signInAsSyntheticExpert(await ex.newPage())) as string; await ex.close();
  await join(page);
  let go = () => {}; const held = new Promise<void>((r) => { go = r; });
  await page.route('**/api/bookings', async (r) => { if (r.request().method() === 'POST') await held; await r.continue(); });
  await page.goto('/?screen=experts');
  await page.locator('[data-screen-label="A22 Find an expert"] button', { hasText: handle }).click();
  await page.getByRole('button', { name: 'Book a session' }).click();
  await page.locator('[data-action="bd.pick"]').nth(4).click();
  await page.locator('[data-action="bt.pick"]:not([disabled])').first().click();
  const asked = page.waitForRequest((r) => r.url().endsWith('/api/bookings') && r.method() === 'POST');
  await page.getByRole('button', { name: 'Confirm session' }).click(); await asked;
  await toHelp(page);
  const answer = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST'); go(); await answer; await page.waitForTimeout(500);
  await free(page);
  await back(page);
  await expect(page.locator('[data-host-screen="booking"]')).toBeVisible();
});

test('his Respect is refused after he has gone to HELP: the numbers stay free, and he is told when he leaves them', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await join(page);
  expect(await page.evaluate(async () => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: 'A made-up post to react to.' }) })).status)).toBeLessThan(300);
  let go = () => {}; const held = new Promise<void>((r) => { go = r; });
  await page.route('**/api/posts/*/react', async (r) => { await held; await r.fulfill({ status: 409, json: { ok: false, reason: 'leaving' } }); });
  await page.goto('/?screen=home');
  const post = page.locator('.thread > .post', { hasText: 'A made-up post to react to.' }).first();
  const asked = page.waitForRequest('**/api/posts/*/react');
  await post.locator('[data-action="p.respect"]').click(); await asked;
  await toHelp(page);
  const answer = page.waitForResponse('**/api/posts/*/react'); go(); await answer; await page.waitForTimeout(500);
  await free(page);
  await back(page);
  await expect(page.locator('[data-host-screen="info"]')).toContainText('Help is open');
});
