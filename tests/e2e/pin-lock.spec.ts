import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { goTrulyOffline, appSaved } from './offline';

/** L1101 (N4, X-31): a man who set a PIN is asked for it, nothing of his shows before it, and help is never behind it. */
const PIN = '4826', LOCKED = '#locked';
async function setPin(page: Page) {
  await page.goto('/lock/pin');
  await page.getByLabel('New PIN (4 to 6 digits)').fill(PIN);
  await page.getByLabel('Enter PIN again').fill(PIN);
  await page.getByRole('button', { name: 'Save PIN on this phone' }).click();
  await expect(page.locator('main')).toContainText('Your PIN is on');
}
const unlock = async (page: Page, pin = PIN) => { await page.getByLabel('PIN (4 to 6 digits)', { exact: true }).fill(pin); await page.getByRole('button', { name: 'Unlock MCSA' }).click(); };
/** a new visit on the same phone: the browser forgets what belongs to one visit */
const nextVisit = async (page: Page, url: string) => { await page.evaluate(() => sessionStorage.clear()); await page.goto(url); };

test('set, asked for on the next visit, wrong then right; the page he opened is under it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setPin(page);
  await page.goto('/goals'); await expect(page.locator(LOCKED)).toHaveCount(0); // this visit is open
  await nextVisit(page, '/goals');
  await expect(page.locator(LOCKED)).toBeVisible();
  await expect(page.locator('main:not([data-host="pin-pad"])').first()).toBeHidden();
  await expect(page.getByLabel('PIN (4 to 6 digits)', { exact: true })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.getByText('Forgot your PIN?').click();
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  // the way to help reads the same in dark mode: dark words on a white button (it was dark on dark at first, and axe above runs in light mode)
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await expect.poll(async () => (await new AxeBuilder({ page }).include('#locked').withRules(['color-contrast']).analyze()).violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
  expect(await page.locator('#locked nav a').evaluate((a) => { const lum = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).reduce((x, n) => x + Number(n), 0); const c = getComputedStyle(a); return lum(c.backgroundColor) - lum(c.color); })).toBeGreaterThan(500);
  await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  await unlock(page, '1111');
  await expect(page.locator(LOCKED)).toContainText("didn't match");
  await unlock(page);
  await expect(page.locator(LOCKED)).toHaveCount(0);
  await expect(page.locator('main').first()).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/goals');
  await page.reload(); await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator(LOCKED)).toHaveCount(0);
});

test('nothing of the page is painted before the PIN, and help is there while the code has not come', async ({ page }) => {
  await setPin(page);
  await page.evaluate(() => sessionStorage.clear());
  await page.route('**/_app/immutable/**/*.js', (r) => r.abort()); // the app's code never arrives
  await page.goto('/journal');
  await expect(page.locator(LOCKED).getByRole('link', { name: 'I need help now' })).toBeVisible();
  expect(await page.evaluate(() => [...document.querySelectorAll('body > :not(#locked), body > :not(#locked) *')].some((e) => (e as HTMLElement).checkVisibility()))).toBe(false);
  await page.locator(LOCKED).getByRole('link', { name: 'I need help now' }).click();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('help is never behind the PIN: the card, the help pages and "I\'m not safe"; leaving them asks for it', async ({ page }) => {
  await setPin(page);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('/help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator(LOCKED)).toHaveCount(0);
  for (const url of ['/help/numbers', '/help/someone-else', '/worried', '/?screen=crisis', '/?screen=help']) {
    await page.goto(url);
    await expect(page.locator('main').first(), url).toBeVisible();
    await expect(page.locator(LOCKED), url).toBeHidden();
  }
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#locked-pin form')).toHaveCount(1); // ready under it
  await page.goto('/help/numbers');
  await page.locator('a[href="/"]').first().click();
  await expect(page.locator(LOCKED)).toBeVisible();
});

test('he comes back after a minute away: asked again, and what he was typing is still there', async ({ page }) => {
  await setPin(page);
  const box = page.getByLabel('New PIN (4 to 6 digits)');
  await page.goto('/lock/pin'); await page.waitForLoadState('networkidle'); await box.fill('555');
  const away = (ms: number) => page.evaluate((x) => {
    const see = (v: string) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
    see('hidden'); const now = Date.now(); const real = Date.now; Date.now = () => now + x; see('visible'); Date.now = real;
  }, ms);
  await away(20_000); await expect(page.locator(LOCKED)).toHaveCount(0);
  await away(61_000); await expect(page.locator(LOCKED)).toBeVisible(); await expect(box).toBeHidden();
  await unlock(page);
  await expect(box).toBeVisible(); await expect(box).toHaveValue('555');
});

test('five wrong tries: he waits, also after loading the page again, and nothing is deleted', async ({ page }) => {
  await setPin(page);
  await page.evaluate(() => localStorage.setItem('mcsa.sound.v1', 'on'));
  await nextVisit(page, '/goals');
  for (let i = 0; i < 5; i++) { await unlock(page, '1111'); await expect(page.getByLabel('PIN (4 to 6 digits)', { exact: true })).toHaveValue(''); }
  await expect(page.locator(LOCKED)).toContainText('You can try again in');
  await expect(page.getByRole('button', { name: 'Unlock MCSA' })).toBeDisabled();
  await page.reload();
  await expect(page.locator(LOCKED)).toContainText('You can try again in');
  expect(await page.evaluate(() => [localStorage.getItem('mcsa.sound.v1'), localStorage.getItem('mcsa.pin.v1') !== null])).toEqual(['on', true]);
});

test('no signal: the PIN is still asked for, and opens', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'the browser goes offline only in Chromium');
  await setPin(page);
  await page.goto('/goals'); await page.evaluate(() => navigator.serviceWorker.ready.then(() => {})); await appSaved(page);
  await page.goto('/goals'); await page.waitForLoadState('networkidle');
  await page.evaluate(() => sessionStorage.clear());
  await goTrulyOffline(context, page, browserName);
  await page.goto('/goals');
  await unlock(page);
  await expect(page.locator(LOCKED)).toHaveCount(0); await expect(page.locator('main').first()).toBeVisible();
});

test('Lock it now, and turning it off', async ({ page }) => {
  await setPin(page);
  await page.getByRole('link', { name: 'Lock it now and try it' }).click();
  await page.getByRole('button', { name: 'Lock it now' }).click();
  await expect(page.locator(LOCKED)).toBeVisible(); await unlock(page); await expect(page.locator(LOCKED)).toHaveCount(0);
  await page.goto('/lock/pin'); await page.getByRole('button', { name: 'Turn off PIN' }).click();
  await expect(page.locator('main')).toContainText('no longer asks for it');
  await nextVisit(page, '/goals'); await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator(LOCKED)).toHaveCount(0);
});

test.describe('with an account', () => {
  const join = (page: Page, h: string) => page.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
  const name = () => 'pin_' + Math.random().toString(36).slice(2, 10);
  const signIn = async (page: Page, h: string) => { await page.locator('input[name="handle"]').fill(h); await page.locator('input[name="passphrase"]').fill('correct horse battery'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); };
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — these legs DID NOT RUN');

  test('forgotten: his passphrase opens it, his things are still there, and another man who signs in is not asked', async ({ page }) => {
    const me = name(), other = name();
    await page.goto('/help'); expect(await join(page, other)).toBe(200); await page.context().clearCookies(); expect(await join(page, me)).toBe(200);
    await page.goto('/signin'); await signIn(page, me); await page.waitForURL(/screen=home/);
    await page.waitForLoadState('networkidle');
    await setPin(page);
    await nextVisit(page, '/?screen=home'); await expect(page.locator(LOCKED)).toBeVisible();
    await page.getByText('Forgot your PIN?').click(); await page.getByRole('link', { name: 'Sign in with your passphrase' }).click();
    await signIn(page, me); await page.waitForURL(/screen=home/);
    await expect(page.locator('[data-screen-label="A4 Home feed"]').first()).toBeVisible(); await expect(page.locator(LOCKED)).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('mcsa.pin.v1') !== null)).toBe(true); // still set: he can set a new one
    await nextVisit(page, '/signin'); await signIn(page, other); await page.waitForURL(/screen=home/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.pin.v1'))).toBeNull();
  });

  test('"Clear this phone" asks first, then signs out and takes the PIN with it', async ({ page }) => {
    const me = name(); await page.goto('/help'); expect(await join(page, me)).toBe(200);
    await setPin(page); await nextVisit(page, '/goals');
    await page.getByText('Forgot your PIN?').click(); await page.getByRole('button', { name: /Clear this phone/ }).click();
    await page.getByRole('button', { name: 'Yes, clear this phone' }).click();
    await page.waitForURL((u) => u.pathname === '/');
    await expect.poll(() => page.evaluate(async () => [localStorage.getItem('mcsa.pin.v1'), (await (await fetch('/api/me')).json()).signedIn])).toEqual([null, false]);
    await expect(page.locator(LOCKED)).toHaveCount(0);
  });
});
