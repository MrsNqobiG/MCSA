import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F219 (MD-26) — an admin makes a link, a new man opens it, says yes, and another admin agrees; and a link that reached the wrong person is closed by them. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the link asks for the role and never gives it', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, all = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [mc, bc, nobody] = all, handle = 'si2_' + randomBytes(4).toString('hex');
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const other = await bc.newPage(); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    const make = async (why: string) => { await page.goto('/admin/approvals'); await page.getByRole('link', { name: 'Links to join as a moderator' }).click(); await page.getByLabel(/^Why he should have the role/).fill(why); await page.getByRole('button', { name: 'Make a link' }).click(); return (await page.locator('[data-link]').innerText()).trim(); };
    const link = await make('Screened, ' + handle); expect(link).toMatch(/\/staff\/join\/[\w-]{32}$/); await clean(page); await page.reload(); // reloaded: a GET or the same press again, never the same link twice
    const m = await mc.newPage(); await m.goto(link); await expect(m.locator('main')).toContainText('Sign in first'); await expect(m.getByRole('button', { name: 'Accept and continue' })).toHaveCount(0); expect(await m.content()).not.toContain(a as string); await clean(m);
    expect((await mc.request.get('/admin/invites')).status()).toBe(403);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    await m.goto(link); await expect(m.locator('main')).toContainText(`You are signed in as ${handle}`); await clean(m); await m.getByRole('button', { name: 'Accept and continue' }).click();
    await expect(m.getByRole('status')).toContainText('An admin must now agree.'); await clean(m); expect((await mc.request.get('/moderate', { maxRedirects: 0 })).status()).toBe(403);
    await other.goto('/admin/approvals'); const his = other.locator(`[data-request="${handle}"]`); await expect(his).toContainText(`Asked by ${a}`); await his.getByRole('button', { name: /^Say yes/ }).click(); await expect(other.getByRole('status')).toContainText('You said yes.');
    await page.goto('/admin/invites'); await expect(page.locator('[data-invite="used"]').filter({ hasText: handle }).first()).toContainText('He was given the role.');

    const wrong = await make('Wrong one ' + handle), n = await nobody.newPage(); await n.goto(wrong); await n.getByRole('button', { name: /^This isn't me/ }).click(); await expect(n.getByRole('status')).toContainText('The link is closed'); await clean(n);
    await n.goto(wrong); await expect(n.locator('main')).toContainText('does not work any more');
    await page.goto('/admin/invites'); await expect(page.locator('[data-invite="wrong_person"]').filter({ hasText: 'Wrong one ' + handle })).toHaveCount(1);
    await make('Take back ' + handle); await page.goto('/admin/invites'); await page.getByRole('button', { name: 'Close this link: Take back ' + handle }).click(); await expect(page.getByRole('status')).toContainText('The link is closed.');
  } finally { await Promise.all(all.map((x) => x.close())); }
});
