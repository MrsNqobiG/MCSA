import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { randomBytes } from 'node:crypto';
import { signInAsSyntheticAdmin } from './targets';

/** L1114 (ON-31): the link fills in the code, he can type it, each works once, and no code never stops a man. */
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
};
const box = (page: Page) => page.getByLabel('Your code');

test('an admin makes a code; its link fills it in; it is used up when he joins, not before', async ({ browser }) => {
  test.setTimeout(90_000);
  const ad = await (await browser.newContext()).newPage();
  test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO DATABASE / no staff passphrase — this test DID NOT RUN');
  await ad.goto('/admin/invite-codes');
  const group = `Test ${randomBytes(3).toString('hex')}`;
  await ad.getByLabel('Who they are for').fill(group); await ad.getByLabel('How many').fill('1');
  await ad.getByRole('button', { name: 'Make codes' }).click();
  const link = new URL((await ad.locator('ol li span').innerText()).trim());
  await clean(ad);

  const man = await (await browser.newContext({ viewport: { width: 320, height: 640 } })).newPage();
  const lookups: string[] = []; man.on('request', (r) => lookups.push(r.url()));
  await man.goto(link.pathname + link.hash);
  await expect(box(man)).toHaveValue(link.hash.slice(1));
  await clean(man);
  await man.getByRole('button', { name: 'Continue' }).click();
  await expect(man).toHaveURL(/\/welcome\/age$/);
  expect(lookups.some((u) => u.split('#')[0]!.includes(link.hash.slice(1))), 'the code never stands in an address we are sent').toBe(false);
  await ad.goto('/admin/invite-codes');
  const row = ad.locator('li', { hasText: group });
  await expect(row).toContainText('0 used, 1 left');

  const joined = await man.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', acks: [true, true, true], consents: [true, false, false, false] }) })).json(), 'inv_' + randomBytes(5).toString('hex'));
  expect(joined.ok).toBe(true); expect(joined.recoveryCodes.length).toBeGreaterThan(0);
  await ad.reload(); await expect(row).toContainText('1 used, 0 left');
  expect((await man.context().cookies()).some((c) => c.name === 'mcsa_invite')).toBe(false);

  const next = await (await browser.newContext()).newPage();
  await next.goto(link.pathname + link.hash); await next.getByRole('button', { name: 'Continue' }).click();
  await expect(next.getByText('used already')).toBeVisible();
  await expect(box(next)).toHaveValue(link.hash.slice(1));
});

test('a wrong code says so and stays; no signal says so; without a code he carries on', async ({ page }) => {
  await page.goto('/welcome/invite');
  await box(page).fill('nope'); await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText("doesn't look like one of our codes")).toBeVisible();
  await expect(box(page)).toHaveValue('nope'); await expect(box(page)).toBeFocused(); await clean(page);
  await box(page).fill('22222 33333'); await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText("We don't know that code")).toBeVisible();
  await page.route('**/welcome/invite', (r) => r.abort());
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('your code was not checked')).toBeVisible();
  await expect(box(page)).toHaveValue('22222 33333');
  await page.unroute('**/welcome/invite');
  await page.getByRole('link', { name: "I don't have a code" }).click();
  await expect(page).toHaveURL(/\/welcome\/age$/);
});

test('it works with JavaScript off, and the staff page opens for admins only', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/welcome/invite');
  await box(page).fill('22222-33333'); await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText("We don't know that code")).toBeVisible();
  await expect(box(page)).toHaveValue('22222-33333');
  expect((await page.goto('/admin/invite-codes'))?.status()).toBe(403);
});
