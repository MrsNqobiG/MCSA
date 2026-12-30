import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F164 (PR-42) — from his desk a professional opens My record and finds what he just did; a member gets nothing. Real screens. */
test('he goes on call, and his record says so', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const expert = await signInAsSyntheticExpert(page);
  test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  expect((await page.request.post('/expert?/oncall', { headers: { origin: baseURL! }, form: { active: 'true' } })).ok()).toBeTruthy();
  await page.goto('/expert'); await page.getByRole('link', { name: 'My record' }).click();
  await expect(page.getByRole('heading', { name: 'My record' })).toBeVisible();
  await expect(page.locator('main')).toContainText('You went on call'); await expect(page.locator('main')).toContainText('You sent in a document'); await expect(page.locator('main')).not.toContainText(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  await page.getByRole('link', { name: 'Each check' }).click(); await expect(page.getByRole('heading', { name: 'What the system watches' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Private things opened at night');

  const out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await out.request.get('/staff/record')).status()).toBe(403);
  const r = await out.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'sr_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } }); expect(r.ok()).toBeTruthy();
  for (const u of ['/staff/record', '/staff/watch']) expect((await out.request.get(u)).status()).toBe(403);
  await out.close();
});
