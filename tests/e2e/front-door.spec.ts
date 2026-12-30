import { randomBytes } from 'node:crypto';
import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * F259 (/signin, /recover) — the two ways in, pressed as a man presses them, with and without the page's script. The server's own rules
 * are in tests/tier1 (auth, recovery). Synthetic men.
 */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const }, OLD = 'correct horse battery', NEW = 'a different long phrase';
const join = async (page: Page, origin: string) => {
  const handle = 'fd_' + randomBytes(5).toString('hex');
  const r = await page.request.post('/api/auth/signup', { headers: { origin }, data: { handle, passphrase: OLD, role: 'member', acks: [true, true, true], consents: [true, false, false, false] } });
  expect(r.ok()).toBeTruthy(); return { handle, codes: (await r.json()).recoveryCodes as string[] };
};
const signIn = async (page: Page, handle: string, passphrase: string) => { await page.goto('/signin'); await page.getByLabel('Handle').fill(handle); await page.getByLabel('Passphrase').fill(passphrase); await page.getByRole('button', { name: 'Sign in' }).click(); };
const getIn = async (page: Page, handle: string, code: string, passphrase = NEW) => { await page.goto('/recover'); await page.getByLabel('Handle').fill(handle); await page.getByLabel('Recovery code').fill(code); await page.getByLabel('New passphrase').fill(passphrase); await page.getByRole('button', { name: 'Change my passphrase' }).click(); };
const whoIs = async (page: Page) => (await (await page.request.get('/api/me')).json().catch(() => ({}))).handle as string | undefined;
const sound = async (page: Page) => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); };
const phone = async (browser: Browser, baseURL: string, javaScriptEnabled = true) => (await browser.newContext({ ...VP, baseURL, javaScriptEnabled })).newPage();

for (const script of [true, false]) test(`signing in ${script ? 'with' : 'without'} the page's script: the wrong passphrase says no more than it must, the right one lets him in`, async ({ browser, baseURL }) => {
  const first = await phone(browser, baseURL!); test.skip(!(await (await first.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const { handle } = await join(first, baseURL!), page = await phone(browser, baseURL!, script);
  const words: string[] = [];
  for (const [h, p] of [[handle, 'not his passphrase'], ['fd_nobody_' + handle.slice(3, 9), OLD]]) { await signIn(page, h, p); await expect(page.getByText('do not match')).toBeVisible(); words.push((await page.locator('.err').textContent())!); expect(await whoIs(page)).toBeUndefined(); }
  expect(words[0]).toBe(words[1]); // it never tells whether a handle exists
  if (script) await sound(page);
  await signIn(page, handle, OLD); await expect(page).not.toHaveURL(/signin$/); expect(await whoIs(page)).toBe(handle);
  await first.context().close(); await page.context().close();
});

for (const script of [true, false]) test(`getting back in with a saved code ${script ? 'with' : 'without'} the page's script: once each, other phones out, then five new ones`, async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const other = await phone(browser, baseURL!); test.skip(!(await (await other.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const { handle, codes } = await join(other, baseURL!), page = await phone(browser, baseURL!, script); expect(codes).toHaveLength(5); expect(await whoIs(other)).toBe(handle);
  await page.goto('/signin'); await page.getByRole('link', { name: 'Forgot your passphrase? Use a recovery code' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Get back in');
  await getIn(page, handle, 'AAAA-AAAA-AAAA-AAAA'); await expect(page.getByRole('alert')).toContainText('do not match'); await expect(page.getByLabel('Handle')).toHaveValue(handle); expect(await whoIs(other)).toBe(handle); // nothing changed for him
  await getIn(page, handle, codes[0]); await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're back in."); await expect(page.locator('[data-remaining]')).toHaveText('You have 4 recovery codes left.');
  expect(await whoIs(page)).toBe(handle); expect(await whoIs(other)).toBeUndefined(); if (script) await sound(page);

  await page.getByLabel('Your passphrase').fill('not his passphrase'); await page.getByRole('button', { name: 'Give me five new codes instead' }).click(); await expect(page.getByRole('alert')).toContainText('The codes you have still work');
  await page.getByLabel('Your passphrase').fill(NEW); await page.getByRole('button', { name: 'Give me five new codes' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep these safe.');
  const fresh = await page.locator('.codes li').allTextContents(); expect(new Set([...fresh, ...codes]).size).toBe(10); if (script) await sound(page);
  await page.getByRole('link', { name: "I've saved them — take me in" }).click(); expect(await whoIs(page)).toBe(handle);

  // the old passphrase and an old code are dead; the new passphrase and a new code work
  const third = await phone(browser, baseURL!, script); await signIn(third, handle, OLD); await expect(third.getByText('do not match')).toBeVisible();
  await getIn(third, handle, codes[1]); await expect(third.getByRole('alert')).toContainText('used already'); await signIn(third, handle, NEW); await expect(third).not.toHaveURL(/signin$/); expect(await whoIs(third)).toBe(handle);
  await Promise.all([other, page, third].map((p) => p.context().close()));
});
