import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
/** F232 (PR-01) — the notice over the app. */
test("the notice for a professional passes axe at 320 px, light and dark", async ({ page, baseURL }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 }); const h = 'zz_' + Math.random().toString(36).slice(2, 9), headers = { origin: baseURL! };
  await page.request.post('/api/auth/signup', { headers, data: { handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, false, false, false] } });
  for (const colorScheme of ['light', 'dark'] as const) { await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' }); await page.goto('/?screen=pro2'); const c = page.waitForEvent('filechooser'); await page.getByRole('button', { name: /ID document/ }).click(); await (await c).setFiles({ name: 'id.png', mimeType: 'image/png', buffer: Buffer.from('no') });
    const w = page.locator('[data-host-screen="pro-notice"]'); await w.locator('h2').first().waitFor(); await page.waitForTimeout(400);
    expect((await new AxeBuilder({ page }).include('[data-host-screen="pro-notice"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await w.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true); } });
