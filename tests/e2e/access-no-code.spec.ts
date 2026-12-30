import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F224 (N31, X-37) — the pages that load no app code obey his accessibility settings too: double text really doubles, contrast passes, and nothing runs off a 320 px screen. */
const STAFF = ['/staff/status', '/staff/choices', '/staff/comfort', '/staff/shift', '/staff/notice', '/staff/watch', '/staff/record', '/staff/guide', '/staff/practice', '/staff/goodbye'];
const ADMIN = ['/admin/pilot', '/admin/health', '/admin/transparency', '/admin/clinical', '/moderate/edits?why=synthetic', '/staff/look-again', '/admin/invites', '/moderate/bans', '/admin/access', '/admin/roles', '/admin/settings', '/admin/approvals', '/admin/break-glass', '/admin/log?why=look', '/admin/events', '/admin/grootmen/support', ...STAFF];
const EXPERT = ['/expert/registration', '/expert/bookings', '/expert/handover', '/expert/rallies', '/expert/welcome', '/expert/notice', '/expert/check', '/expert/pause', '/expert/breaks', '/expert/reports', '/expert/edits', '/expert/referrals', '/expert/profile', '/expert/questions'];
const MAN = ['/profile/aims', '/care', '/ask-expert', '/ask-expert/report', '/banned', '/help/numbers'];
const size = (p: Page) => p.locator('h1').first().evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects()[0].height; });
async function sweep(p: Page, urls: string[]) {
  await p.setViewportSize({ width: 320, height: 640 }); const wrong: string[] = [];
  for (const u of urls) {
    await p.evaluate(() => localStorage.removeItem('mcsa.access.v1')); expect((await p.goto(u))?.status(), u).toBeLessThan(400); const was = await size(p);
    await p.evaluate(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2, spacing: 'wide', contrast: 'high', font: 'phone' }))); await p.reload();
    if ((await size(p)) < was * 1.7) wrong.push(`${u}: the words did not grow`);
    const over = await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out: string[] = []; for (let n = w.nextNode(); n; n = w.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some((x) => x.right > innerWidth + 1)) out.push(`${n.parentElement?.tagName}: ${n.textContent?.trim().slice(0, 40)}`); } return out.slice(0, 3); });
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) wrong.push(`${u} is wider than the screen: ${over.join(' | ')}`);
    for (const v of (await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze()).violations) wrong.push(`${u}: contrast ${v.nodes.map((n) => n.target).join(' ')}`);
  }
  expect(wrong).toEqual([]);
}
test("an admin's and a moderator's pages", async ({ page }) => {
  test.setTimeout(150_000); test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.goto('/help'); await sweep(page, ADMIN);
});
test('a moderator goes from his choices to bigger words, and his next page has them (X-37)', async ({ page }) => {
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/staff/choices'); await page.getByRole('link', { name: 'Make it work for you' }).click(); await expect(page.getByRole('link', { name: 'Phone alerts' })).toHaveCount(0); const was = await size(page); // the alerts are for people on call
  await page.getByRole('link', { name: 'Change how it looks and reads' }).click(); await page.getByRole('radio', { name: 'Biggest (double)' }).check(); await page.locator('.access button.done').first().click();
  await expect(page).toHaveURL(/staff\/comfort/); expect(await size(page)).toBeGreaterThan(was * 1.7);
  await page.getByRole('link', { name: /go to your desk/ }).click(); await expect(page).toHaveURL(/moderate/); await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
});
test("a professional's pages", async ({ page }) => {
  test.setTimeout(150_000); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.goto('/help'); await sweep(page, EXPERT);
});
test("a man's pages", async ({ page, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'nc_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await sweep(page, MAN);
});
