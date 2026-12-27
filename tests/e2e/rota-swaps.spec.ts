import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F342 (N45): one professional asks, another says he will, an admin agrees, and the shift is the other one's. 320 px, light and dark. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a shift passes from one professional to another, and only after the admin says yes', async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: baseURL! }, cs = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [admin, ann, ben] = await Promise.all(cs.map((c) => c.newPage()));
  try {
    const boss = await signInAsSyntheticAdmin(admin), a = await signInAsSyntheticExpert(ann), b = await signInAsSyntheticExpert(ben);
    test.skip(!boss || !a || !b, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await admin.goto('/admin/rota'); await admin.getByRole('link', { name: 'Week after' }).click(); await admin.waitForURL(/week=/);
    await admin.locator('select[name="who"]').selectOption(String(a)); await admin.locator('select[name="from"]').selectOption('10:00'); await admin.locator('select[name="hours"]').selectOption('3'); await admin.getByRole('button', { name: 'Put on the plan' }).click();
    await expect(admin.getByRole('status')).toContainText('On the plan.');

    await ann.goto('/staff/rota'); await clean(ann); await ann.getByRole('button', { name: /^Ask a colleague to take it/ }).click(); await expect(ann.getByRole('status')).toContainText('It is yours until an admin agrees');
    await expect(ann.locator('[data-swap="open"]')).toHaveCount(1); await clean(ann);
    await ben.goto('/staff/rota'); const open = ben.locator(`[data-open="${a}"]`); await expect(open).toContainText('10:00'); await clean(ben);
    await open.getByRole('button', { name: /^I will take it/ }).click(); await expect(ben.getByRole('status')).toContainText('An admin is asked to agree'); await expect(ben.locator(`[data-taking="${a}"]`)).toHaveCount(1); await expect(open).toHaveCount(0); await expect(ben.locator('[data-answer]')).toHaveCount(0);
    await ann.goto('/staff/rota'); await expect(ann.locator('[data-swap="taken"]')).toContainText(`${b} will take it.`); await expect(ann.locator('[data-answer]')).toHaveCount(1);

    await admin.goto('/admin'); await admin.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /two people agreed on/ }).click();
    const w = admin.locator(`[data-swap="${a}"]`); await expect(w).toContainText(`${b} for ${a}, on call`); await clean(admin);
    await admin.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await admin.reload(); await expect(admin.locator('html[data-theme="dark"]')).toHaveCount(1); await clean(admin);
    await w.getByRole('button', { name: /^Agree/ }).click(); await expect(admin.getByRole('status')).toContainText('The swap is on the plan.'); await expect(w).toHaveCount(0);

    await ann.goto('/staff/rota'); await expect(ann.locator('main')).toContainText('Nothing is planned for you.');
    await ben.goto('/staff/rota'); await expect(ben.locator('[data-answer="yes"]')).toContainText('10:00'); await expect(ben.locator('[data-taking]')).toHaveCount(0);
    expect((await cs[1].request.get('/admin/rota')).status()).toBe(403);
  } finally { await Promise.all(cs.map((c) => c.close())); }
});
