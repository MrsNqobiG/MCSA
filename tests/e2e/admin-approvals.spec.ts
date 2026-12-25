import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F188 (AD-02) — two real admins on two phones: a role asked for and given, a no with a reason, and the name behind a mark. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('one admin asks, he cannot say yes himself, the other does, and the man holds the role', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const [man, second] = await Promise.all([1, 2].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }))), other = await second.newPage(), handle = 'ap2_' + randomBytes(4).toString('hex'), post = { headers: { origin: baseURL! } };
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const b = await signInAsSyntheticAdmin(other); expect(b).toBeTruthy();
    expect((await man.request.post('/api/auth/signup', { ...post, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    expect((await man.request.get('/admin/approvals')).status()).toBe(403);
    await page.goto('/admin/access'); await page.getByRole('link', { name: 'Give somebody a staff role' }).click();
    await page.locator('summary', { hasText: 'Give somebody a staff role' }).click(); await page.getByLabel('His name in the app').fill(handle + 'x'); await page.getByLabel('Why he should have it').fill('Screened on Monday'); await page.getByLabel('He said yes to this role').check();
    await page.getByRole('button', { name: 'Ask for this role' }).click(); await expect(page.getByRole('alert')).toContainText('Nobody like that was found'); await expect(page.getByLabel('Why he should have it')).toHaveValue('Screened on Monday'); await clean(page);
    await page.getByLabel('His name in the app').fill(handle); await page.getByLabel('He said yes to this role').check(); await page.getByRole('button', { name: 'Ask for this role' }).click(); await expect(page.getByRole('status')).toContainText('Asked.');
    const mine = page.locator(`[data-request="${handle}"]`); await expect(mine).toContainText('A different admin must decide this.'); await expect(mine.getByRole('button', { name: /^Say yes/ })).toHaveCount(0); await clean(page);
    const id = await mine.locator('input[name=id]').getAttribute('value'); await page.request.post('/admin/approvals?/yes', { ...post, form: { id: id! } });
    expect((await (await man.request.get('/api/health')).json()).accounts).toBeTruthy(); expect((await man.request.get('/api/me/export')).status()).not.toBe(403);
    await page.reload(); await expect(mine).toBeVisible(); // his own yes did nothing

    await other.goto('/admin/approvals'); const his = other.locator(`[data-request="${handle}"]`); await expect(his).toContainText(`Asked by ${a}`); await clean(other); await his.getByRole('button', { name: /^Say yes/ }).click();
    await expect(other.getByRole('status')).toContainText('You said yes.'); await expect(other.locator(`[data-decided="${handle}"]`)).toContainText('Yes.');
    // he was signed out; signed in again he is staff, and is sent to set up his second step before anything opens
    expect((await man.request.get('/staff/shift', { maxRedirects: 0 })).status()).toBe(403);
    const p = await man.newPage(); await p.goto('/signin'); await p.locator('input[name="handle"]').fill(handle); await p.locator('input[name="passphrase"]').fill('correct horse battery'); await p.locator('form button').first().click(); await expect.poll(async () => (await man.request.get('/staff/shift', { maxRedirects: 0 })).headers().location).toBe('/mfa/enrol');

    // whose mark: the one who says yes sees the mark only, the one who asked sees the name
    await other.goto('/admin/log?why=synthetic&role=admin'); const mark = (await other.locator('.rows li', { hasText: "another admin's request" }).first().locator('span').first().innerText()).match(/Admin ([0-9a-f]{6})/)![1];
    await page.goto('/admin/approvals'); await page.locator('summary', { hasText: 'Find out whose mark' }).click(); await page.getByLabel('The mark').fill(mark); await page.getByLabel('Why you need the name').fill('Synthetic check'); await page.getByRole('button', { name: 'Ask for the name' }).click(); await expect(page.getByRole('status')).toContainText('Asked.');
    await other.goto('/admin/approvals'); await other.locator(`[data-request="${mark}"]`).getByRole('button', { name: /^Say yes/ }).click(); await expect(other.getByRole('alert')).toContainText("You can't decide this one"); // it is his own mark
    const no = other.locator(`[data-request="${mark}"]`); await no.getByLabel('Why not').fill('Ask me in person'); await no.getByRole('button', { name: /^Say no/ }).click(); await expect(other.getByRole('status')).toContainText('You said no.');
    await page.reload(); await expect(page.locator(`[data-decided="${mark}"]`)).toContainText('Why not: Ask me in person'); await expect(page.locator(`[data-decided="${mark}"]`)).not.toContainText(`It is ${b}`);
  } finally { await man.close(); await second.close(); }
});
