import { test, expect, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { submitForm } from './targets';

/**
 * F319 (operator, 27 Dec: "Only with signal"): once MCSA has really answered that nobody is signed in, his private pages are hidden.
 * Nothing is deleted, no signal hides nothing, and help never waits for it.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ request }) => { test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });
const PASS = 'correct horse battery', WORDS = 'Words only he may read', HIDDEN = 'main[data-private-hidden]';
const tag = (handle: string) => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
const someone = () => 'ph_' + Math.random().toString(36).slice(2, 10);
async function signUp(page: Page, handle = someone()) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  // the app has written down whose records these are (a sign-in does so with a cookie, a sign-up on this page)
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }), { timeout: 20_000 }).toBe(tag(handle));
  return handle;
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form:has(input[name="handle"]) button').first());
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).handle).toBe(handle);
}
const box = (page: Page) => page.getByLabel('Write what you want');
async function write(page: Page, words = WORDS) {
  await page.goto('/journal'); await box(page).fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('main.journal')).toContainText(words);
}
/** 12 hours later: his sign-in has run out, and nobody logged out */
const runOut = (page: Page) => page.context().clearCookies({ name: 'mcsa_session' });

test('his sign-in has run out: the journal is hidden, help comes first, nobody is named, nothing is deleted, and it is back when he signs in', async ({ page }) => {
  const handle = await signUp(page); await write(page); await runOut(page);
  await page.goto('/journal');
  await expect(page.locator(HIDDEN)).toContainText('Sign in to see this page');
  await expect(page.getByText(WORDS)).toBeHidden();
  await expect(page.locator('body')).not.toContainText(handle);
  const help = page.getByRole('link', { name: 'I need help now' });
  await expect(help).toHaveCount(1); // the one on the page behind is out of reach
  expect((await help.boundingBox())!.y).toBeLessThan((await page.locator(HIDDEN).boundingBox())!.y);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await help.click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await signIn(page, handle); await page.goto('/journal');
  await expect(page.getByText(WORDS)).toBeVisible(); await expect(page.locator(HIDDEN)).toHaveCount(0);
});

for (const path of ['/goals', '/better-man', '/better-man/plans', '/better-man/courses', '/better-man/challenges', '/better-man/lookback', '/better-man/tools/patterns', '/majita/week/check-ins'])
  test(`all private pages alike: ${path}`, async ({ page }) => {
    await signUp(page); await page.goto(path); await expect(page.locator('main')).toBeVisible(); await expect(page.locator(HIDDEN)).toHaveCount(0);
    await runOut(page); await page.goto(path); await expect(page.locator(HIDDEN)).toBeVisible(); await expect(page.locator('main:not([data-private-hidden])')).toBeHidden();
  });

for (const [how, answer] of Object.entries({
  'cut off': (r) => r.abort(), 'a fault at MCSA': (r) => r.fulfill({ status: 500, json: { signedIn: false } }), "a Wi-Fi's own page": (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Log in to the Wi-Fi</h1>' }),
  'an answer without the word': (r) => r.fulfill({ json: { ok: false } }), 'no answer at all': () => new Promise(() => {})
} as Record<string, Parameters<Page['route']>[1]>))
  test(`no real answer hides nothing: ${how}`, async ({ page }) => {
    await signUp(page); await write(page); await runOut(page);
    await page.route('**/api/me', answer); await page.goto('/journal');
    await expect(page.getByText(WORDS)).toBeVisible(); await page.waitForTimeout(how === 'no answer at all' ? 9000 : 1500);
    await expect(page.getByText(WORDS)).toBeVisible(); await expect(page.locator(HIDDEN)).toHaveCount(0);
  });

test('words he is typing when the answer comes are kept', async ({ page, context }) => {
  const handle = await signUp(page); await write(page); await runOut(page);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.continue().catch(() => {}); });
  await page.goto('/journal'); await expect(page.getByText(WORDS)).toBeVisible();
  await box(page).pressSequentially('Half a sentence and'); go();
  await expect(page.locator(HIDDEN)).toContainText('The words just typed are still in this page');
  await expect(box(page)).toBeHidden();
  const [beside] = await Promise.all([context.waitForEvent('page'), page.locator(HIDDEN).getByRole('link', { name: /Sign in/ }).click()]);
  await signIn(beside, handle); await beside.close(); await page.bringToFront();
  await page.waitForTimeout(2100); await page.evaluate(() => { dispatchEvent(new Event('focus')); }); // he is back on this page
  await expect(page.locator(HIDDEN)).toHaveCount(0);
  await expect(box(page)).toHaveValue('Half a sentence and'); await expect(page.getByText(WORDS)).toBeVisible();
});

test('another man signs in beside it: the first man\'s page is never shown to him', async ({ page, context }) => {
  await signUp(page); await write(page); await runOut(page);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.continue().catch(() => {}); });
  await page.goto('/journal'); await expect(page.getByText(WORDS)).toBeVisible(); await box(page).pressSequentially('Not finished'); go();
  await expect(page.locator(HIDDEN)).toBeVisible();
  const beside = await context.newPage(); await signUp(beside); await beside.goto('/journal'); await expect(beside.locator('main.journal')).toBeVisible(); await expect(beside.locator('body')).not.toContainText(WORDS);
  await beside.close(); await page.bringToFront(); await page.waitForTimeout(2100); await page.evaluate(() => { dispatchEvent(new Event('focus')); }).catch(() => {});
  await expect(page.locator('main.journal')).toBeVisible(); await expect(page.locator('body')).not.toContainText(WORDS);
  await expect(box(page), 'nor what he had not finished').toHaveValue('');
});

test('a man who has never signed in keeps using what he writes signed out', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/me')) asked.push(r.url()); });
  await write(page, 'Written before joining'); await page.goto('/journal'); await page.waitForTimeout(1500);
  await expect(page.getByText('Written before joining')).toBeVisible(); await expect(page.locator(HIDDEN)).toHaveCount(0);
  expect(asked, 'MCSA is not even asked').toEqual([]);
});

test('his sign-in runs out while the page is open: hidden when he comes back to it', async ({ page }) => {
  await signUp(page); await write(page); await page.waitForTimeout(2100); await runOut(page);
  await page.evaluate(() => { dispatchEvent(new Event('focus')); });
  await expect(page.locator(HIDDEN)).toBeVisible(); await expect(page.getByText(WORDS)).toBeHidden();
});
