import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/** F901: Profile and Learn come when he opens them, not with Home. Profile is his way to Settings and to Log out, so where it can't come that way stays. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000, viewport: { width: 320, height: 640 } });
const LATER = { profile: 'data-screen-label="A14 Profile"', learn: 'data-screen-label="L1 Learn' };
/** the script that draws the screen never comes: no signal, and it was never on this phone */
async function never(page: Page, mark: string) {
  let asked = 0;
  await page.route('**/_app/immutable/**/*.js', async (r) => {
    const res = await r.fetch().catch(() => null), body = await res?.text().catch(() => null);
    if (!res || body == null) return r.abort().catch(() => {});
    if (body.includes(mark)) { asked++; return r.abort(); }
    await r.fulfill({ response: res, body });
  });
  return () => asked;
}
const you = (page: Page) => page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
async function joined(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'wl_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}

for (const [id, mark] of Object.entries(LATER)) test(`${id}: Home does not fetch it, and it comes when he opens it`, async ({ page }) => {
  const got: string[] = []; page.on('response', (r) => { if (/_app\/immutable\/.*\.js$/.test(r.url())) got.push(r.url()); });
  const has = async () => (await Promise.all(got.map((u) => page.request.get(u).then((r) => r.text())))).some((b) => b.includes(mark));
  await page.goto('/?screen=home'); await expect(page.locator('.phone[data-screen="home"]')).toBeVisible(); await page.waitForTimeout(1000);
  expect(got.length).toBeGreaterThan(3); expect(await has(), 'not with Home').toBe(false);
  await page.goto(`/?screen=${id}`); await expect(page.locator(`[${mark.replace(/"?$/, '"').replace('="', '^="')}]`)).toBeVisible(); expect(await has()).toBe(true);
});

test('Profile cannot come: he still gets to Settings, and logs out', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000);
  await joined(page); const asked = await never(page, LATER.profile);
  await page.goto('/?screen=home'); await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
  await expect(page.getByRole('alert')).toContainText('We could not get this page'); expect(asked()).toBeGreaterThan(0);
  for (const name of ['Back', 'Settings', 'Try again']) await expect(page.locator('.wait').getByRole('button', { name })).toBeVisible();
  await page.locator('.wait').getByRole('button', { name: 'Settings' }).click(); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect.poll(() => page.evaluate(async () => (await fetch('/api/me').then((r) => r.json()).catch(() => ({}))).handle ?? null), { timeout: 15_000 }).toBeNull();
});

test('Profile cannot come: Help is there, and the numbers', async ({ page }) => {
  await never(page, LATER.profile); await page.goto('/?screen=profile');
  await expect(page.getByRole('alert')).toContainText('We could not get this page'); await page.locator('.wait a[href="/help"]').click();
  await page.waitForURL('**/help'); await expect(page.locator(NUMBERS)).toBeVisible();
});

test('only Profile offers Settings there: Learn does not', async ({ page }) => {
  await never(page, LATER.learn); await page.goto('/?screen=learn');
  await expect(page.getByRole('alert')).toContainText('We could not get this page'); await expect(page.locator('.wait').getByRole('button', { name: 'Settings' })).toHaveCount(0);
});

/** the same log-out, reached by way of Profile and by way of the page that waits for it */
for (const [way, panel] of [['Profile', true], ['the waiting page', true], ['Profile', false], ['the waiting page', false]] as const) test(`no signal at all: from ${way} he logs out, ${panel ? 'with the log-out page on his phone' : 'and the log-out page can not come either'}: the phone is cleared, and his sign-in is still to be ended`, async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); await joined(page); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  if (panel) { // fetched once from Settings, opened straight from its address; then back to Home on the same page
    await page.goto('/?screen=settings'); await page.locator('[data-action="logOut"]').click(); await page.getByRole('button', { name: 'Stay' }).click();
    await page.locator('.phone [data-action="back"]').first().click(); await expect(page.locator('.phone[data-screen="home"]')).toBeVisible();
  }
  if (way === 'Profile') { await you(page); await expect(page.locator('[data-screen-label="A14 Profile"]')).toBeVisible(); }
  await page.context().route('**/*', (r) => r.abort('internetdisconnected')); page.on('dialog', (d) => d.accept());
  if (way !== 'Profile') { await you(page); await page.locator('.wait').getByRole('button', { name: 'Settings' }).click(); } else await page.locator('[data-action="goSettings"]').first().click();
  await page.locator('[data-action="logOut"]').click(); if (panel) await page.locator('[data-action="logOutNow"]').click();
  await expect(page.locator('body')).toContainText(/This phone is cleared/, { timeout: 15_000 });
  expect(await page.evaluate(() => localStorage.getItem('mcsa.out.v1')), 'the next open with signal ends his sign-in').toBe('o');
  // signal again: the next open ends it
  await page.context().unroute('**/*'); await page.goto('/'); await expect.poll(async () => (await (await page.request.get('/api/me')).json()).signedIn ?? false, { timeout: 15_000 }).toBe(false);
});
