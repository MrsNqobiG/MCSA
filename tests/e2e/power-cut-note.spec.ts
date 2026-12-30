import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';
import { test as signalTest } from './signal';
import { BASE } from './base';

/** X-10 (F248) — a cut an admin typed in reaches a man who picked that province, and his phone never says which one he picked. 320 px. */
test('a man reads about a cut in the area he picked, and only then', async ({ page: boss, browser, baseURL }) => {
  test.setTimeout(120_000); const man = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' })).newPage(); await man.setViewportSize({ width: 320, height: 640 }); await man.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const sent: string[] = []; man.on('request', (r) => { sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')); });
  const clean = async () => { expect((await new AxeBuilder({ page: man }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await man.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  const at = new Date(Date.now() + 26 * 3_600_000).toISOString().slice(0, 13) + ':00', cut = boss.locator('[data-cut="Northern Cape"]'), note = man.getByRole('region', { name: 'Power cuts near you' });
  await boss.goto('/admin/power-cuts'); await boss.locator('select[name="where"]').selectOption('Northern Cape'); await boss.locator('input[name="from"]').fill(at); await boss.getByRole('button', { name: 'Add it' }).click(); await expect(cut).toHaveCount(1);
  try {
    await man.goto('/better-man'); await expect(man.getByRole('link', { name: 'Start a small Plan' })).toBeVisible(); await expect(note).toHaveCount(0); expect(sent.some((u) => u.includes('/api/power-cuts'))).toBe(false); // no area, no question
    await man.goto('/settings/area'); const pick = async (p: string) => { await man.getByRole('button', { name: p, exact: true }).click(); await man.getByRole('button', { name: 'Save my area' }).click(); };
    await pick('Limpopo'); await expect(note).toContainText('We know of none in Limpopo'); await pick('Northern Cape'); await expect(note).toContainText('A power cut is planned in Northern Cape'); await expect(note).toContainText(at.slice(11)); await clean();
    await man.goto('/better-man'); await expect(note).toContainText('A power cut is planned in Northern Cape'); await man.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.style.setProperty('--access-text', '2'); }); await clean();
    expect(sent.filter((u) => /Northern Cape|Limpopo/.test(u))).toEqual([]);
    await man.context().clearCookies(); await man.route('**/api/power-cuts', (r) => r.abort()); const tries = () => sent.filter((u) => u.includes('/api/power-cuts')).length, before = tries(); await man.goto('/settings/area'); await expect(note).toContainText('We could not look just now'); await man.waitForTimeout(500); expect(tries() - before).toBe(1); // F264: once, not again and again
  } finally { await cut.getByRole('button', { name: /^Take off/ }).first().click(); await expect(cut).toHaveCount(0); await man.context().close(); }
});

/** F264 — the sentence promises the help numbers with no signal: the link in it opens them from the phone. */
signalTest.use({ serviceWorkers: 'allow' }); // off by default on Safari's engine, where this test then skipped (F409)
signalTest('with no signal, the help link in the power-cut note opens the numbers', async ({ page: man, browser, signal }) => {
  signalTest.setTimeout(120_000); const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: BASE, serviceWorkers: 'block' }), boss = await c.newPage(), cut = boss.locator('[data-cut="Free State"]'); // the admin keeps the signal
  signalTest.skip(!(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await man.goto('/');
  await boss.goto('/admin/power-cuts'); await boss.locator('select[name="where"]').selectOption('Free State'); await boss.locator('input[name="from"]').fill(new Date(Date.now() + 26 * 3_600_000).toISOString().slice(0, 13) + ':00'); await boss.getByRole('button', { name: 'Add it' }).click(); await expect(cut).toHaveCount(1);
  try {
    await man.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 20_000 }); await man.goto('/settings/area'); await man.getByRole('button', { name: 'Free State', exact: true }).click(); await man.getByRole('button', { name: 'Save my area' }).click();
    const link = man.getByRole('region', { name: 'Power cuts near you' }).getByRole('link', { name: 'The help numbers' }); await expect(link).toBeVisible(); await signal.cut(man); await link.click(); await expect(man.locator('a[href^="tel:"]').first()).toBeVisible(); expect(new URL(man.url()).pathname).toBe('/help');
  } finally { await cut.getByRole('button', { name: /^Take off/ }).first().click(); await expect(cut).toHaveCount(0); await c.close(); }
});
