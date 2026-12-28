import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** N40 (L1134) on the real server. The rules themselves are in tests/tier1/change-passphrase.test.ts. Synthetic accounts only. */
test.use({ serviceWorkers: 'block' });
const OLD = 'correct horse battery', NEW = 'a brand new passphrase';
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
async function man(page: Page) {
  const handle = 'pp_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const r = await page.request.post('/api/auth/signup', { data: { handle, passphrase: OLD, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: new URL(page.url()).origin } });
  expect(r.status()).toBe(200);
  return handle;
}
const signIn = async (page: Page, handle: string, passphrase: string) => { await page.goto('/signin'); await page.getByLabel('Handle').fill(handle); await page.getByLabel('Passphrase', { exact: true }).fill(passphrase); await page.locator('main form button').first().click(); };
const change = async (page: Page, now: string, next: string) => { await page.getByLabel('The one you have now').fill(now); await page.getByLabel('The new one').fill(next); await page.getByRole('button', { name: 'Change my passphrase' }).click(); };
const signedIn = async (page: Page) => (await page.request.get('/api/me/sessions')).status();

test('he changes it: he stays in here, is out everywhere else, and only the new one signs him in', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'needs the database');
  const handle = await man(page), ctx = await browser.newContext(), other = await ctx.newPage();
  await signIn(other, handle, OLD); await expect.poll(() => signedIn(other)).toBe(200);
  await page.goto('/?screen=settings'); await page.getByRole('link', { name: /Passphrase and codes/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Show what I type' })).toBeVisible();
  await change(page, 'not the right one', NEW);
  await expect(page.getByRole('alert')).toHaveText('That is not the passphrase you have now. Nothing has changed.');
  await expect(page.getByRole('alert')).toBeFocused();
  expect(await signedIn(other)).toBe(200);
  await change(page, OLD, NEW);
  await expect(page.getByRole('status').filter({ hasText: 'Your passphrase is changed.' })).toBeFocused();
  await expect(page.getByLabel('The new one')).toHaveValue('');
  expect([await signedIn(page), await signedIn(other)]).toEqual([200, 401]);
  await signIn(other, handle, OLD); await expect(other.locator('main')).toContainText(/don.t match|do not match|not right|wrong/i); expect(await signedIn(other)).toBe(401);
  await signIn(other, handle, NEW); await expect.poll(() => signedIn(other)).toBe(200);
  await ctx.close();
});

test('five new codes are shown once; the old ones stop, a new one gets him back in', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'needs the database');
  const handle = await man(page);
  await page.goto('/settings/passphrase'); await expect(page.getByRole('checkbox')).toBeVisible();
  await expect(page.getByText('You have 5 codes left.')).toBeVisible();
  const codes = async (p: string) => { await page.getByLabel('Your passphrase').fill(p); await page.getByRole('button', { name: 'Give me five new codes' }).click(); };
  await codes('not his'); await expect(page.getByRole('alert')).toContainText('The codes you have still work.');
  await codes(OLD); await expect(page.getByRole('heading', { name: 'Your five new codes' })).toBeFocused();
  const list = await page.locator('.codes li').allInnerTexts(); expect(new Set(list).size).toBe(5);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain(list[0]);
  await page.getByRole('link', { name: "I've saved them" }).click();
  await expect(page.getByText('You have 5 codes left.')).toBeVisible(); await expect(page.locator('.codes')).toHaveCount(0);
  const ctx = await browser.newContext(), p = await ctx.newPage();
  await p.goto('/recover'); await p.getByLabel('Handle').fill(handle); await p.getByLabel('Recovery code').fill(list[2]); await p.getByLabel('New passphrase').fill(NEW); await p.getByRole('button', { name: 'Change my passphrase' }).click();
  await expect(p.getByRole('heading', { name: "You're back in." })).toBeVisible();
  await ctx.close();
});

test('no answer: he is told to try the new one first; nothing claims it changed', async ({ page }) => {
  test.skip(!(await db(page)), 'needs the database');
  await man(page); await page.goto('/settings/passphrase'); await expect(page.getByRole('checkbox')).toBeVisible();
  await page.route(/\/settings\/passphrase\?\/change/, (r) => r.abort());
  await change(page, OLD, NEW);
  await expect(page.getByRole('alert')).toContainText('try the new one first, then the old one'); await expect(page.locator('body')).not.toContainText('Your passphrase is changed');
});

test('with no scripts it works the same', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  test.skip(!(await db(page)), 'needs the database');
  await man(page); await page.goto('/settings/passphrase');
  await change(page, OLD, NEW);
  await expect(page.locator('#pp-said')).toHaveText(/^Your passphrase is changed\./); expect(await signedIn(page)).toBe(200);
  await ctx.close();
});

for (const [theme, width, text] of [['light', 320, 2], ['dark', 390, 1]] as const) test(`${theme}, ${width}px, text at ${text * 100}%: nothing cut off, 48px controls, axe finds nothing`, async ({ page }) => {
  test.skip(!(await db(page)), 'needs the database');
  await man(page); await page.setViewportSize({ width, height: 780 });
  await page.addInitScript(([t, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.access.v1', a); }, [theme, JSON.stringify({ textScale: text })]);
  await page.goto('/settings/passphrase'); await expect(page.getByRole('checkbox')).toBeVisible(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await page.locator('main').evaluate((m) => [...m.querySelectorAll<HTMLElement>('button, a, .tick, input:not(.vh, [type="checkbox"])')].filter((e) => e.getBoundingClientRect().height < 47.5).map((e) => e.outerHTML.slice(0, 80)))).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
});
