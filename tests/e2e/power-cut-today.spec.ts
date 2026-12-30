import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticAdmin, turn } from './targets';
import { homeThatKnowsHim } from './phone-has';
import { BASE } from './base';

/** F452 (X-10) — a cut in the area he picked is a line on Home's Today card. His phone picks his own cut: the server never learns which area is his. 320 px. */
const PLACE = 'Mpumalanga';
test('a power cut in the area he picked is on Home, and only his', async ({ page: man, browser, baseURL }) => {
  test.setTimeout(120_000);
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), boss = await c.newPage();
  test.skip(!(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await man.setViewportSize({ width: 320, height: 760 }); await man.emulateMedia({ reducedMotion: 'reduce' });
  const sent: string[] = []; man.on('request', (r) => { sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')); });
  const cut = boss.locator(`[data-cut="${PLACE}"]`), card = man.getByRole('region', { name: 'Today' }), line = card.getByRole('link', { name: /power cut/ });
  const add = async (hours: number) => {
    await boss.goto('/admin/power-cuts'); await boss.locator('select[name="where"]').selectOption(PLACE);
    await boss.locator('input[name="from"]').fill(new Date(Date.now() + (2 + hours) * 3_600_000).toISOString().slice(0, 13) + ':00'); // South African time
    await boss.getByRole('button', { name: 'Add it' }).click(); await expect(cut).toHaveCount(1);
  };
  const off = async () => { await boss.goto('/admin/power-cuts'); if (await cut.count()) await cut.getByRole('button', { name: /^Take off/ }).first().click(); await expect(cut).toHaveCount(0); };
  const pick = async (p: string) => { await man.goto('/settings/area'); await man.getByRole('button', { name: p, exact: true }).click(); await man.getByRole('button', { name: 'Save my area' }).click(); await expect(man.locator('main')).toHaveAttribute('data-area', p); };
  const home = async () => { await man.goto('/?screen=home'); await expect(card).toHaveAttribute('data-today', 'ok'); };
  expect((await man.request.post('/api/auth/signup', { data: { handle: 'pc_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBe(true);
  await homeThatKnowsHim(man);
  await add(26);
  try {
    await home(); await expect(line).toHaveCount(0); // no area picked: nothing is said
    await pick('Limpopo'); await home(); await expect(line).toHaveCount(0); // not his
    await pick(PLACE); await home(); await expect(line).toHaveText(/^\s*A power cut near you, \w{3},? \d{2}:00\s*$/);
    expect(await card.innerText()).not.toContain(PLACE); // the man next to him reads Home too
    for (const theme of ['light', 'dark'] as const) {
      await turn(man, theme); await settled(man);
      expect(await man.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect((await new AxeBuilder({ page: man }).include('.today-card').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    }
    await line.click(); await expect(man).toHaveURL(/\/settings\/area$/); await expect(man.getByRole('region', { name: 'Power cuts near you' })).toContainText(`A power cut is planned in ${PLACE}`);
    await off(); await home(); await expect(line).toHaveCount(0); // called off: gone
    await add(-1); await home(); await expect(line).toHaveText('A power cut near you is on now');
    expect(sent.filter((u) => /Mpumalanga|Limpopo/.test(u))).toEqual([]);
  } finally { await off(); await c.close(); }
});
