import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/** F358 (PR-44) — an admin asks a professional how it goes, he answers once, the admin reads it. 320 px. Who may do what: tests/tier1/quality-checkin.test.ts. */
test('asked by the team, answered once, read by an admin', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(120_000); const boss = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(); for (const p of [pro, boss]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  const me = await signInAsSyntheticExpert(pro); test.skip(!me || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const press = (p: Page, name: string) => submitForm(p, p.getByRole('button', { name })), clean = async (p: Page) => { await p.waitForLoadState(); expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  const ask = `synthetic: how are the late sessions, ${me}?`, answer = `synthetic: two a week is enough for ${me}`;
  await pro.goto('/expert/thanks'); await pro.getByRole('link', { name: 'What the team asked you' }).click(); await expect(pro.locator('main')).toContainText('Nobody has asked you anything.'); await clean(pro); expect((await pro.request.get('/admin/sessions/check-in')).status()).toBe(403);
  await boss.goto('/admin/sessions'); await boss.getByRole('link', { name: 'Check in with a professional' }).click(); await expect(boss.getByRole('heading', { name: 'Check in with a professional' })).toBeVisible(); await clean(boss); await boss.getByLabel('Who').selectOption(me as string); await boss.getByLabel('What you ask').fill(ask); await press(boss, 'Send'); await expect(boss.getByRole('status')).toHaveText('Sent. He is told.');
  await expect(boss.locator('[data-asked] li').filter({ hasText: ask })).toContainText('No answer yet.'); await boss.getByLabel('Who').selectOption(me as string); await boss.getByLabel('What you ask').fill('synthetic: again'); await press(boss, 'Send'); await expect(boss.getByRole('alert')).toContainText('still has a question'); await expect(boss.getByLabel('What you ask')).toHaveValue('synthetic: again'); await clean(boss);
  await pro.reload(); await expect(pro.locator('[data-ask="open"]')).toContainText(ask); await clean(pro); await pro.getByLabel('Your answer').fill(answer); await press(pro, 'Send my answer'); await expect(pro.getByRole('status')).toContainText('The team has your answer'); await expect(pro.locator('[data-ask="answered"]')).toContainText(answer); await expect(pro.getByLabel('Your answer')).toHaveCount(0); await clean(pro);
  await boss.goto('/admin/sessions/check-in'); await expect(boss.locator('[data-asked] li').filter({ hasText: ask })).toContainText(answer); await boss.context().close();
});
