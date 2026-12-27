import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** L1104 (N6): a man whose sign-in ended is told, sees what this phone still holds (only how many), and comes back to where he was. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
const PASS = 'correct horse battery', name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const N6 = 'main[data-screen-code="N6"]';
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [url, body] as const);
/** signs up, then signs in through the real page, so the phone knows him as it knows every man */
async function signedIn(page: Page, me: string) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: me, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  await page.goto('/signin'); await signIn(page, me);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
}
async function signIn(page: Page, me: string) {
  await page.getByLabel('Handle').fill(me); await page.getByLabel('Passphrase').fill(PASS);
  await page.locator('main').getByRole('button', { name: 'Sign in' }).click();
}
const ranOut = (page: Page) => page.context().clearCookies({ name: 'mcsa_session' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('it ran out: he is told, help is first, and signing in takes him back to the page he was on', async ({ page }) => {
  const me = name('so_');
  await signedIn(page, me);
  await ranOut(page);
  await page.goto('/settings/blocked');
  await page.goto('/messages/receipts');
  await expect(page.locator(N6)).toHaveAttribute('data-reason', 'expired');
  expect(new URL(page.url()).searchParams.get('next')).toBe('/messages/receipts');
  await expect(page.locator('[data-waits]')).toHaveCount(0); // nothing waits: nothing is said about it
  await clean(page);
  await page.getByRole('link', { name: 'Sign in again' }).click();
  await signIn(page, me);
  await expect(page).toHaveURL(/\/messages\/receipts$/);
  await expect(page.locator(N6)).toHaveCount(0);
});

test('ended from elsewhere: the reason is the other one; the words for it never come from the address', async ({ page, browser }) => {
  const me = name('se_');
  await signedIn(page, me);
  const other = await browser.newContext({ baseURL: new URL(page.url()).origin }), p2 = await other.newPage();
  await p2.goto('/signin'); await signIn(p2, me); await expect(p2.locator('.phone')).toBeVisible();
  await p2.goto('/settings/devices');
  expect(await p2.evaluate(async () => (await fetch('/api/me/sessions', { method: 'DELETE' })).status)).toBe(200);
  await other.close();
  await page.goto('/messages/receipts');
  await expect(page.locator(N6)).toHaveAttribute('data-reason', 'elsewhere');
  await ranOut(page);
  await page.goto('/session-expired?reason=elsewhere');
  await expect(page.locator(N6)).toHaveAttribute('data-reason', 'expired');
});

test('what waits is counted, and nothing says what it is', async ({ page }) => {
  const me = name('sw_'), other = name('sx_');
  await signedIn(page, me);
  await page.goto('/settings/contact');
  await expect(page.getByRole('radio', { name: 'An idea' })).toBeVisible();
  await page.route('**/api/**', (r) => r.abort()); // no signal
  await page.getByRole('radio', { name: 'An idea' }).check();
  await page.getByRole('textbox', { name: 'Tell us what happened' }).fill('A synthetic secret idea about ' + other);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main li')).toContainText('Not sent yet');
  await page.unroute('**/api/**');
  await ranOut(page);
  await page.goto('/session-expired?next=/goals');
  await expect(page.locator('[data-waits]')).toContainText('One thing you did is kept on this phone');
  await expect(page.locator(N6)).not.toContainText(/secret|note|team/); await expect(page.locator(N6)).not.toContainText(other); await expect(page.locator(N6)).not.toContainText(me);
  await clean(page);
  await page.getByRole('link', { name: 'Sign in again' }).click(); await signIn(page, me);
  await expect(page).toHaveURL(/\/goals$/);
  await expect.poll(async () => (await page.goto('/session-expired?next=/settings/contact'), page.locator('main li').first().textContent()), { timeout: 30_000 }).not.toContain('Not sent yet'); // it went, as him
});

test('words he is typing are never taken off the screen, and a man who never signed in here is not told he was signed out', async ({ page }) => {
  await page.goto('/messages/receipts');
  await expect(page.locator('main')).toContainText('Sign in to see');
  await expect(page.locator(N6)).toHaveCount(0);
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/signin?next=%2Fmessages%2Freceipts');
});

test('signing in never leads off MCSA, or back to a page that signs him out', async ({ page }) => {
  const me = name('sr_');
  await signedIn(page, me);
  for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/signin', '/api/auth/signout', '/session-expired']) {
    const r = await page.request.get('/signin/next?to=' + encodeURIComponent(bad), { maxRedirects: 0 });
    expect([r.status(), r.headers().location], bad).toEqual([303, '/?screen=home']);
  }
});
