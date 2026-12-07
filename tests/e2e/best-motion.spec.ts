import { test, expect, type Page } from '@playwright/test';

/**
 * U7 (operator: "expensive without being expensive"): motion and sound only in Best experience, sound opt-in.
 * A4 Respect/Solidarity springs on press, a sent A20 message rises in, S1 has a Sounds switch (off by default).
 * Never in Offline-ready, Battery saver, Calm screen or reduced motion; no sound unless he turned it on.
 */
async function countTones(page: Page) {
  await page.addInitScript(() => {
    (window as any).__tones = 0;
    const Real = window.AudioContext;
    if (!Real) return;
    (window as any).AudioContext = class extends Real {
      createOscillator() { (window as any).__tones++; return super.createOscillator(); }
    };
  });
}
const tones = (page: Page) => page.evaluate(() => (window as any).__tones as number);
const setStore = (page: Page, kv: Record<string, string>) => page.addInitScript((o) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, kv);

test('S1: the Sounds switch is in Best only, off by default, and kept on this phone', async ({ page }) => {
  await page.goto('/?screen=settings');
  const sw = page.locator('[data-screen-label="S1 Settings"] [data-sound-switch]');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(sw).toHaveAccessibleName(/Sounds/);
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.said')).toContainText('Sounds on.');
  await page.reload();
  await expect(page.locator('[data-sound-switch]')).toHaveAttribute('aria-checked', 'true');
  const box = await page.locator('[data-sound-switch]').boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(47.5);
  // Battery saver: no switch at all
  await page.locator('[data-mode-pick="saver"]').click();
  await expect(page.locator('[data-sound-switch]')).toHaveCount(0);
});

test('A4: no sound unless he turned it on; with it on, one soft tone per press', async ({ page }) => {
  await countTones(page);
  await page.goto('/?screen=home');
  const respect = page.locator('[data-screen-label="A4 Home feed"] [data-action="p.respect"]').first();
  await respect.click();
  expect(await tones(page)).toBe(0);
  await page.evaluate(() => localStorage.setItem('mcsa.sound.v1', 'on'));
  await page.reload();
  await page.locator('[data-action="p.respect"]').first().click();
  expect(await tones(page)).toBe(1);
});

test('A4: sound stays silent in Battery saver even when it was turned on', async ({ page }) => {
  await countTones(page);
  await setStore(page, { 'mcsa.sound.v1': 'on', 'mcsa.mode.v1': 'saver' });
  await page.goto('/?screen=home');
  await page.locator('[data-action="p.respect"]').first().click();
  expect(await tones(page)).toBe(0);
});

test('A4 and A20: the spring and the rise run in Best, not in Battery saver or reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?screen=home');
  const react = page.locator('[data-action="p.respect"]').first();
  await expect(react).toHaveCSS('transition-property', /transform/);
  await page.goto('/?screen=dm');
  const bub = page.locator('[data-screen-label="A20 DM conversation"] .bub').last();
  await expect(bub).toHaveCSS('transition-property', /transform/);
  await expect(page.locator('[data-screen-label="A20 DM conversation"] .bub').first()).not.toHaveCSS('transition-property', /transform/);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.bub').last()).not.toHaveCSS('transition-property', /transform/);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => localStorage.setItem('mcsa.mode.v1', 'saver'));
  await page.goto('/?screen=home');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await expect(page.locator('[data-action="p.respect"]').first()).not.toHaveCSS('transition-property', /transform/);
});

// review U7 (FAIL, fixed): the sound had looser gates than the motion
for (const [name, prep] of [
  ['reduced motion', async (page: Page) => { await page.emulateMedia({ reducedMotion: 'reduce' }); }],
  ['Offline-ready', async (page: Page) => { await setStore(page, { 'mcsa.mode.v1': 'offline' }); }],
  ['Calm screen', async (page: Page) => { await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.documentElement.setAttribute('data-access-calm', ''))); }],
] as const) {
  test(`A4: sound stays silent under ${name} even when it was turned on`, async ({ page }) => {
    await countTones(page);
    await setStore(page, { 'mcsa.sound.v1': 'on' });
    await prep(page);
    await page.goto('/?screen=home');
    const r = page.locator('[data-action="p.respect"]').first();
    await r.waitFor();
    if (name === 'Calm screen') await page.evaluate(() => document.documentElement.setAttribute('data-access-calm', ''));
    await r.click();
    expect(await tones(page)).toBe(0);
  });
}

test('A4: no sound while a plain help or distress card is on screen; the spring stops there too', async ({ page }) => {
  await countTones(page);
  await setStore(page, { 'mcsa.sound.v1': 'on' });
  await page.goto('/?screen=home');
  const screen = page.locator('[data-screen-label="A4 Home feed"]');
  await screen.locator('[data-action="p.respect"]').first().waitFor();
  await screen.evaluate((el) => { const d = document.createElement('div'); d.dataset.plain = ''; d.textContent = 'plain card'; el.appendChild(d); });
  await expect(screen.locator('[data-action="p.respect"]').first()).not.toHaveCSS('transition-property', /transform/);
  await screen.locator('[data-action="p.respect"]').first().click();
  expect(await tones(page)).toBe(0);
});

test('A20: only the newest message is set to rise, and none when a distress card shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  const bubs = screen.locator('.bub');
  const n = await bubs.count();
  expect(n).toBeGreaterThan(1);
  for (let i = 0; i < n - 1; i++) await expect(bubs.nth(i)).not.toHaveCSS('transition-property', /transform/);
  await expect(bubs.last()).toHaveCSS('transition-property', /transform/);
  await screen.locator('.msgs').evaluate((el) => { const d = document.createElement('div'); d.dataset.plain = ''; d.textContent = 'heavy'; el.appendChild(d); });
  await expect(bubs.last()).not.toHaveCSS('transition-property', /transform/);
});
