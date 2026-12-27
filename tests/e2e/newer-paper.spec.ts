import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/** F347 (PR-05): a professional sends a newer paper, an admin opens it and writes down what she found, and he reads that. 320 px, synthetic file. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('sent, opened, looked up, and he sees it', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(120_000); await pro.setViewportSize({ width: 320, height: 640 }); const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }), admin = await c.newPage();
  try {
    const handle = await signInAsSyntheticExpert(pro); test.skip(!handle || !(await signInAsSyntheticAdmin(admin)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await pro.goto('/expert/registration'); const file = pro.getByLabel(/^PDF, JPG or PNG/), send = pro.getByRole('button', { name: 'Send this paper' });
    await file.setInputFiles({ name: 'card.pdf', mimeType: 'application/pdf', buffer: Buffer.from('no paper at all') }); await submitForm(pro, send); await expect(pro.getByRole('alert')).toContainText('not a PDF, JPG or PNG');
    await file.setInputFiles({ name: 'card.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 synthetic yearly card') }); await submitForm(pro, send); await expect(pro.locator('[role="status"]').first()).toContainText('Your paper is in.'); await expect(pro.locator('[data-paper]')).toContainText('Nobody has looked at it yet.'); await clean(pro);
    await admin.goto('/admin/access'); const due = admin.locator(`[data-due="${handle}"]`); await expect(due).toContainText('He sent a newer paper'); await clean(admin);
    const got = await c.request.get(String(await due.getByRole('link', { name: `Open the paper of ${handle}` }).getAttribute('href'))); expect(got.status()).toBe(200); expect(await got.text()).toContain('synthetic yearly card');
    await due.getByRole('radio').first().check(); await due.getByLabel(/^Note/).fill('synthetic: the card is the new one'); await submitForm(admin, due.getByRole('button', { name: /^Save the check/ })); await expect(due).toHaveCount(0);
    await pro.goto('/expert/registration'); await expect(pro.locator('[data-paper]')).toContainText('An admin has looked at it.'); await expect(pro.locator('main')).toContainText('synthetic: the card is the new one');
  } finally { await c.close(); }
});
