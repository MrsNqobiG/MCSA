import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F247 (PR-44) — an admin thanks a professional, who is told and reads it beside his own numbers. 320 px. */
test('thanked by the team, and read by him alone', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(120_000); const boss = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(); for (const p of [pro, boss]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  const me = await signInAsSyntheticExpert(pro); test.skip(!me || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  await pro.goto('/expert/profile'); await pro.getByRole('link', { name: 'Thanks and your numbers' }).click(); await expect(pro.locator('main')).toContainText('Nothing here yet.'); await expect(pro.locator('main')).toContainText('You have not held a session yet.'); await clean(pro); expect((await pro.request.get('/admin/thanks')).status()).toBe(403);
  await boss.goto('/admin'); await boss.getByRole('link', { name: /^Thank a professional/ }).click(); await boss.locator('[name="who"]').selectOption(me as string); await boss.locator('[name="words"]').fill('You stayed on the line. Thank you.'); await boss.locator('[name="award"]').fill('ab'); await boss.getByRole('button', { name: 'Send' }).click();
  await expect(boss.getByRole('alert')).toContainText('Nothing was sent'); await expect(boss.locator('[name="words"]')).toHaveValue('You stayed on the line. Thank you.'); await expect(boss.locator('[name="who"]')).toHaveValue(me as string); await clean(boss); await boss.locator('[name="award"]').fill('Steady hands'); await boss.getByRole('button', { name: 'Send' }).click(); await expect(boss.getByRole('status')).toContainText('Sent. He is told.');
  await pro.reload(); await expect(pro.locator('main')).toContainText('Steady hands'); await expect(pro.locator('main')).toContainText('You stayed on the line. Thank you.'); await clean(pro); await expect.poll(async () => JSON.stringify(await (await pro.request.get('/api/notifications')).json())).toContain('The team thanked you.');
  await boss.context().close();
});
