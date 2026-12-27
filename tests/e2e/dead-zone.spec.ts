import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** ST-17 (L1128): a switch that does something: this phone learns the hours, saves the calm tools the hour before, and forgets at log-out or "off". */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow', timezoneId: 'Africa/Johannesburg' });
const KEY = 'mcsa.signal.v1';
const kept = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);
const tools = (page: Page) => page.evaluate(async () => { let n = 0; for (const c of await caches.keys()) for (const r of await (await caches.open(c)).keys()) if (/\/tools\/[a-z0-9-]+$/.test(new URL(r.url).pathname)) n++; return n; });
const signal = (page: Page, on: boolean) => page.evaluate((v) => { Object.defineProperty(navigator, 'onLine', { value: v, configurable: true }); dispatchEvent(new Event(v ? 'online' : 'offline')); }, on);

test('off by default and nothing kept; on, it learns a lost hour; off again, it is gone', async ({ page }) => {
  await page.goto('/settings/phone-mode');
  await page.getByRole('link', { name: 'When your signal drops' }).click();
  const learn = page.getByRole('switch', { name: 'Learn my signal times' });
  await expect(learn).toHaveAttribute('aria-checked', 'false');
  await signal(page, false); await signal(page, true);
  expect(await kept(page)).toBeNull();
  await learn.click();
  await expect(learn).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-usual]')).toContainText('Not enough yet');
  await signal(page, false);
  await expect.poll(() => kept(page)).toMatch(/^\{"\d{4}-\d\d-\d\d":"-*x-*"\}$/); // hours only: nothing else about him
  await signal(page, true);
  await settled(page);
  expect(await page.locator('a, button').first().getAttribute('href')).toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  await learn.click();
  await expect(page.getByRole('status')).toHaveText('Off. What your phone learned is deleted.');
  expect(await kept(page)).toBeNull();
});

for (const [when, hour, saves] of [['the hour before a usual drop', 17, true], ['any other hour', 12, false]] as const)
  test(`${when}: the calm tools are ${saves ? 'saved' : 'left alone'}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`2026-12-10T${hour}:20:00+02:00`));
    await page.goto('/settings/dead-zone');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    expect(await tools(page)).toBe(0);
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify(Object.fromEntries([7, 8, 9].map((d) => [`2026-12-0${d}`, '-'.repeat(18) + 'xx' + '-'.repeat(4)])))), KEY);
    await page.reload();
    await expect(page.locator('[data-usual]')).toContainText('usually drops from 18:00 to 20:00');
    if (saves) await expect.poll(() => tools(page), { timeout: 20_000 }).toBeGreaterThan(3);
    else { await expect.poll(() => kept(page)).toContain('2026-12-10'); expect(await tools(page)).toBe(0); }
  });
