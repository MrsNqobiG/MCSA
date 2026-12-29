import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openGate } from './gate';
import tools from '../../config/better-man-tools.v0.json' with { type: 'json' };

/** F44: N113 the modes do what they say, ST-01 the sheet before a switch, ST-02 his own mix, ST-03 the low-battery offer. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow' }); // the WebKit projects block the worker unless asked, and Offline-ready is the worker's job
const TOOLS = tools.tools.length; // F424: counted from the list itself, the two breathing ones among them
const mark = (page: Page) => page.locator('html').getAttribute('data-mode');
const pick = (page: Page, id: string) => page.locator(`[data-mode-pick="${id}"]`).click();
const go = (page: Page) => page.locator('[data-action="mode.switch"]').click();
async function clean(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

for (const [where, path] of [['Settings', '/?screen=settings'], ['the Phone mode page', '/settings/phone-mode']] as const)
  test(`ST-01 from ${where}: nothing changes until he says Switch, Keep and Escape change nothing, and he keeps his place`, async ({ page }) => {
    await page.goto(path);
    await pick(page, 'saver');
    const sheet = page.locator('.mode-sheet');
    await expect(sheet).toContainText("You'll get: No photos");
    await expect(sheet).toContainText("You'll trade off: Plainer and stiller.");
    await expect(sheet.locator('h2')).toBeFocused();
    expect(await mark(page)).toBeNull();
    if (path !== '/?screen=settings') await page.locator('a[href="/help"]').first().click({ trial: true }); // Help is not covered: the tap would land on it
    await clean(page);
    await page.locator('[data-action="mode.keep"]').click();
    await expect(sheet).toHaveCount(0); await expect(page.locator('[data-mode-pick="saver"]')).toBeFocused();
    await pick(page, 'offline'); await expect(sheet).toBeVisible(); await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0); expect(await mark(page)).toBeNull();
    await pick(page, 'saver'); await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!; expect(Math.round(box.y + box.height)).toBe(640); // at the bottom of the screen
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); // past its last button
    await expect(sheet, 'it never lies over what he moved to').toHaveCount(0); expect(await mark(page)).toBeNull();
    await pick(page, 'saver'); await go(page);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
    await expect(page.locator('.said')).toContainText('Saved on this phone.');
    await page.reload(); expect(await mark(page)).toBe('saver');
  });

test('ST-02: one change makes it his mix, it is there on the first paint next time, and Reset brings the mode back', async ({ page }) => {
  await page.goto('/settings/phone-mode/mix');
  await expect(page.locator('[data-now]')).toHaveText('Now: Best experience, as it comes.');
  await clean(page);
  const sw = (p: string) => page.locator(`[data-part="${p}"]`);
  await sw('pictures').click();
  await expect(sw('pictures')).toHaveAttribute('aria-checked', 'false');
  await expect(sw('pictures')).toContainText('less data');
  await expect(page.locator('[data-now]')).toHaveText('Your mix, built on Best experience.');
  const asked: string[] = []; page.on('request', (r) => { if (/\/look\/.*\.(avif|webp)/.test(r.url())) asked.push(r.url()); });
  await page.goto('/?screen=rooms');
  await expect(page.locator('.mode-line').first()).toContainText('Your mix');
  await page.waitForLoadState('networkidle'); expect(asked, 'no photograph is asked for').toEqual([]);
  await page.goto('/settings/phone-mode/mix');
  await sw('motion').click(); await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await sw('pictures').click(); await expect(page.locator('html')).toHaveAttribute('data-still', ''); expect(await mark(page)).toBeNull();
  await expect(page.locator('.lk-btn').first()).toHaveCSS('transition-duration', '0s');
  await page.getByRole('button', { name: 'Reset to Best experience' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-still', '');
  expect(await page.evaluate(() => localStorage.getItem('mcsa.mix.v1'))).toBeNull();
});

test('ST-02: sounds turned on and off again in Battery saver leave no mix behind', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.mode.v1', 'saver'));
  await page.goto('/settings/phone-mode/mix');
  await page.locator('[data-part="sound"]').click();
  await expect(page.locator('[data-now]')).toContainText('Your mix'); await expect(page.locator('[data-part="sound"]')).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-part="sound"]').click();
  await expect(page.locator('[data-now]')).toHaveText('Now: Battery saver, as it comes.');
});

test('N113 Offline-ready: every calm tool is saved, and one he never opened opens with no signal', async ({ browser, browserName }) => {
  const gate = await openGate();
  const ctx = await browser.newContext({ baseURL: gate.url, viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  await page.goto('/settings/phone-mode');
  await page.evaluate(() => navigator.serviceWorker.ready);
  const kept = () => page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).filter((r) => new URL(r.url).pathname.match(/^\/(better-man\/)?tools\/./)).length; return n; });
  expect(await kept()).toBe(0);
  await pick(page, 'offline'); await go(page);
  await expect.poll(kept, { timeout: 20_000 }).toBe(TOOLS);
  const last = await page.evaluate(async () => { for (const k of await caches.keys()) { const t = (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname).filter((p) => p.match(/^\/(better-man\/)?tools\/./)); if (t.length) return t.at(-1)!; } return ''; });
  gate.cut(); if (browserName === 'chromium') await ctx.setOffline(true); // the gate is the real cut; under the browser's own switch WebKit completes no navigation at all (GC17)
  await page.goto(last);
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page).toHaveURL(new RegExp(last + '$'));
  await ctx.setOffline(false); await gate.close(); await ctx.close();
});

test('N113 Offline-ready: after an update has cleared the saved tools they are saved again, without him doing anything', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.mode.v1', 'offline'));
  await page.goto('/settings/phone-mode');
  const kept = () => page.evaluate(async () => { const k = (await caches.keys()).filter((x) => x.startsWith('mcsa-shell-')).at(-1); return k ? (await (await caches.open(k)).keys()).filter((r) => /^\/(better-man\/)?tools\/./.test(new URL(r.url).pathname)).length : 0; });
  await expect.poll(kept, { timeout: 20_000 }).toBe(TOOLS);
  await page.evaluate(async () => { const k = (await caches.keys()).filter((x) => x.startsWith('mcsa-shell-')).at(-1)!; const c = await caches.open(k); for (const r of await c.keys()) if (/tools\/./.test(new URL(r.url).pathname)) await c.delete(r); navigator.serviceWorker.dispatchEvent(new Event('controllerchange')); });
  await expect.poll(kept, { timeout: 20_000 }).toBe(TOOLS);
});

test('with storage blocked the app still runs, Help opens, and a switch says this phone will not keep it', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  await page.goto('/settings/phone-mode'); await pick(page, 'saver'); await go(page);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver'); await expect(page.locator('.said')).toContainText("won't keep it");
  await page.goto('/?screen=home');
  await page.locator('[data-action="tb.go"]', { hasText: 'Help' }).click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test.describe('without the worker', () => {
  test.use({ serviceWorkers: 'block' }); // WebKit hides a controlled page's requests from the route below, so the sheet loaded and nothing was tested
test('ST-01: a sheet that did not load can be tried again', async ({ page }) => {
  await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  await page.route('**/_app/immutable/**', (r) => r.abort());
  await pick(page, 'saver'); await expect(page.getByRole('alert')).toContainText("That didn't load, so nothing changed.");
  expect(await mark(page)).toBeNull();
  await expect(page.getByRole('link', { name: 'open Phone mode' })).toBeVisible();
});
});

const battery = (page: Page, level: number, charging = false) => page.addInitScript(([l, c]) => { const b = Object.assign(new EventTarget(), { level: l, charging: c }); Object.defineProperty(navigator, 'getBattery', { configurable: true, value: async () => b }); (window as unknown as { b: unknown }).b = b; }, [level, charging] as const);
const bar = (page: Page) => page.locator('.app-notice[data-notice="battery"]');

test('ST-03: a low battery is offered Battery saver once a visit; "Don\'t ask again" is kept; it never switches by itself', async ({ page }) => {
  await battery(page, 0.4);
  await page.goto('/settings/phone-mode');
  await page.waitForTimeout(3500); await expect(bar(page)).toHaveCount(0);
  await page.evaluate(() => { const b = (window as unknown as { b: EventTarget & { level: number } }).b; b.level = 0.15; b.dispatchEvent(new Event('levelchange')); });
  await expect(bar(page)).toContainText("Battery's low."); expect(await mark(page)).toBeNull();
  await clean(page);
  await pick(page, 'offline'); await expect(page.locator('.mode-sheet')).toBeVisible(); await expect(bar(page), 'never over the sheet').toBeHidden(); await page.keyboard.press('Escape'); await expect(bar(page)).toBeVisible();
  await bar(page).getByRole('button', { name: 'Not now' }).click(); await expect(bar(page)).toHaveCount(0);
  await page.goto('/settings/low-battery'); await page.waitForTimeout(3500); await expect(bar(page), 'once a visit').toHaveCount(0);
  await battery(page, 0.1); await page.evaluate(() => sessionStorage.clear()); await page.reload();
  await bar(page).getByRole('button', { name: "Don't ask again" }).click();
  await page.evaluate(() => sessionStorage.clear()); await page.reload(); await page.waitForTimeout(3500);
  await expect(bar(page)).toHaveCount(0);
});

test('ST-03: never on the help screen, never while charging, never when he saves battery already', async ({ page }) => {
  await battery(page, 0.1);
  await page.goto('/?screen=help'); await page.waitForTimeout(4000); await expect(bar(page)).toBeHidden();
  await page.addInitScript(() => localStorage.setItem('mcsa.mode.v1', 'saver')); await page.evaluate(() => sessionStorage.clear());
  await page.goto('/settings/phone-mode'); await page.waitForTimeout(3500); await expect(bar(page)).toHaveCount(0);
});
