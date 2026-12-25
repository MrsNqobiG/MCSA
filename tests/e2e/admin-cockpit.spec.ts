import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F234 (N62) — a man writes to the team: it comes up under "Waiting for you", and it stands in one place only. 320 px, light and dark. */
test('what waits for an admin stands first, once, and says how many', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const man = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), headers = { origin: baseURL! };
  expect((await man.request.post('/api/auth/signup', { headers, data: { handle: 'ac_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
  const his = await man.newPage(); await his.goto('/settings/contact'); await his.getByRole('radio', { name: "Something's broken" }).check(); await his.getByRole('textbox', { name: 'Tell us what happened' }).fill('synthetic: a question'); await his.getByRole('button', { name: 'Send', exact: true }).click(); await expect(his.locator('main')).toContainText('synthetic: a question');

  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/admin');
  const waits = page.getByRole('region', { name: 'Waiting for you' }), mail = page.getByRole('link', { name: /^Messages to the team/ });
  await expect(mail).toHaveCount(1); await expect(waits.getByRole('link', { name: /^Messages to the team \d+ waiting for an answer\./ })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('synthetic: a question'); await expect(page.getByText("We can't count this")).toHaveCount(0);
  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((t) => { if (t === 'dark') localStorage.setItem('mcsa.theme.v1', 'dark'); }, theme); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(theme === 'dark' ? 1 : 0);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
  await mail.click(); await expect(page).toHaveURL(/\/admin\/contact$/); await man.close();
});
