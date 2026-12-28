import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, turn } from './targets';

/** F420 (BM-35, BM-36): the two tools and the card that were missing, and a sound or buzz only when he asks for it. */
test.use({ viewport: { width: 320, height: 640 } });
test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });
const clean = async (page: Page) => {
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'fits').toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};

test('from the tools: a wish becomes a Plan, the sleep tool says its evidence is mixed, and the drink card opens a person or a service', async ({ page }) => {
  await page.goto('/better-man/tools'); await clean(page);
  await page.getByRole('link', { name: 'Start Wish, snag, plan' }).click(); await page.waitForURL('**/tools/woop'); await expect(page.locator('ol.steps li')).toHaveCount(4); await clean(page);
  await page.getByRole('link', { name: 'Make it a Plan' }).click(); await page.waitForURL('**/better-man/plans/new'); await expect(page.locator('#pn-title')).toBeVisible();
  await page.goto('/better-man/tools'); await page.getByRole('link', { name: 'Evidence and source for Sleep wind-down' }).click(); await expect(page.getByRole('main')).toContainText('Mixed.');
  await page.getByRole('link', { name: 'Open the tool' }).click(); await expect(page.getByRole('heading', { name: 'Sleep wind-down' })).toBeVisible(); await expect(page.getByRole('link', { name: 'Make it a Plan' })).toHaveCount(0);
  for (const [name, to] of [['See a professional', '/better-man/pros'], ['Services near you', '/directory']] as const) {
    await page.goto('/better-man/tools'); const card = page.getByRole('region', { name: 'Drinking or drugs on your mind?' }); await expect(card).toContainText('No clinician has checked these words yet.');
    await card.getByRole('link', { name }).click(); await expect(page).toHaveURL((u) => u.pathname === to);
  }
});

type Heard = Window & { rang: string[] };
const listen = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as Heard; w.rang = [];
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class Fake { currentTime = 0; destination = {}; createGain() { const g = { gain: param(), connect: () => g }; return g; } createOscillator() { return { frequency: param(), connect: (to: unknown) => to, start: () => w.rang.push('sound'), stop() {} }; } }
  Object.defineProperty(window, 'AudioContext', { value: Fake, configurable: true });
  Object.defineProperty(navigator, 'vibrate', { value: () => { w.rang.push('buzz'); return true; }, configurable: true });
});
const minute = async (page: Page) => {
  await page.getByRole('button', { name: '1 min', exact: true }).click(); await page.getByRole('button', { name: 'Start (1 min)' }).click();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible(); await page.clock.runFor(61_000); await page.waitForURL('**/after');
  return page.evaluate(() => (window as unknown as Heard).rang);
};

test('when time is up it sounds once if he asked, is silent if he did not, and the calm screen never offers it', async ({ page }) => {
  await listen(page); await page.clock.install();
  await page.goto('/better-man/tools/grounding'); const cue = page.getByRole('checkbox', { name: 'Buzz and a soft sound when time is up' });
  await expect(cue).not.toBeChecked(); expect(await minute(page), 'silent by itself').toEqual([]);
  await page.goto('/better-man/tools/grounding'); await cue.check(); const rang = await minute(page);
  expect(rang.filter((r) => r === 'sound')).toHaveLength(1); expect(rang.filter((r) => r === 'buzz').length).toBeLessThanOrEqual(1);
  await page.goto('/better-man/tools/grounding'); await cue.check(); await page.getByRole('button', { name: '1 min', exact: true }).click(); await page.getByRole('button', { name: 'Start (1 min)' }).click(); await page.getByRole('button', { name: 'Stop' }).click();
  await page.clock.runFor(70_000); expect(await page.evaluate(() => (window as unknown as Heard).rang), 'stopped: nothing rings later').toEqual([]);
});

test('on the calm screen the sound is not offered at all', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })));
  await page.goto('/better-man/tools/grounding'); await expect(page.locator('html')).toHaveAttribute('data-access-calm', ''); await expect(page.getByRole('button', { name: 'Start (2 min)' })).toBeEnabled();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
});
