import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F233 (N42) — the page at 320 px, light and dark, for somebody who has not sent his papers yet. Signing and sending: expert-onboarding.spec.ts. */
test('the agreement says it is not approved yet, fits 320 px, passes axe and can be signed with no code', async ({ page, browser, baseURL }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 }); const headers = { origin: baseURL! }, handle = 'ag_' + Math.random().toString(36).slice(2, 9);
  expect((await page.request.post('/api/auth/signup', { headers, data: { handle, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/expert/agreement');
  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((t) => { if (t === 'dark') localStorage.setItem('mcsa.theme.v1', 'dark'); }, theme); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(theme === 'dark' ? 1 : 0); await expect(page.locator('main')).toContainText('have not approved these words yet');
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, javaScriptEnabled: false, storageState: { cookies: await page.context().cookies(), origins: [] } }), p = await c.newPage();
  await p.goto('/expert/agreement'); await p.getByRole('button', { name: 'Sign', exact: true }).click(); await expect(p.getByText('You signed this on')).toBeVisible(); await expect(p.getByRole('link', { name: 'Add your papers' })).toBeVisible(); await c.close();
  const out = await browser.newContext({ baseURL, ignoreHTTPSErrors: true }); const no = await out.request.get('/expert/agreement'); expect(no.status()).toBe(403); expect(await no.text()).toContain('href="/signin"'); await out.close(); // L822: the staff gate answers, with the way to sign in
});
