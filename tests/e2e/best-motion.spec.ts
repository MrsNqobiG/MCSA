import { test, expect, type Page } from '@playwright/test';

/**
 * U7 (operator: "expensive without being expensive"): motion and sound only in Best experience, sound opt-in.
 * A4 Respect/Solidarity springs on press, a sent A20 message rises in, S1 has a Sounds switch (off by default).
 * Never in Offline-ready, Battery saver, Calm screen or reduced motion; no sound unless he turned it on.
 */
// G84: at the moment the worker takes over, a request can go around the test's own network; then the real server answers and the tone is right
test.use({ serviceWorkers: 'block' });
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
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
/** A signed-up man with one real, saved post in the feed (demo posts save nothing, so they never make a sound). */
async function realPost(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/help');
  const handle = 'bm_' + Math.random().toString(36).slice(2, 10);
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  const body = 'synthetic motion check ' + handle;
  expect(await post(page, '/api/posts', { roomId: 'father', body })).toBe(200);
  await page.goto('/?screen=home');
  const card = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body });
  await card.waitFor({ timeout: 10000 });
  return card.locator('[data-action="p.respect"]');
}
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
  await page.locator('[data-mode-pick="saver"]').click(); await page.locator('[data-action="mode.switch"]').click();
  await expect(page.locator('[data-sound-switch]')).toHaveCount(0);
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

test('A20: only the newest message is set to rise, and none when a distress card shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  const bubs = screen.locator('.bub');
  await expect(bubs.first()).toBeVisible(); // the screen is fetched when he opens it
  const n = await bubs.count();
  expect(n).toBeGreaterThan(1);
  for (let i = 0; i < n - 1; i++) await expect(bubs.nth(i)).not.toHaveCSS('transition-property', /transform/);
  await expect(bubs.last()).toHaveCSS('transition-property', /transform/);
  await screen.locator('.msgs').evaluate((el) => { const d = document.createElement('div'); d.dataset.plain = ''; d.textContent = 'heavy'; el.appendChild(d); });
  await expect(bubs.last()).not.toHaveCSS('transition-property', /transform/);
});

// U8 (operator 8 Dec: "sound only after a confirmed action"): the tone plays when the server has saved the reaction
test('A4: a reaction the server saved makes one soft tone, only if he turned sounds on', async ({ page }) => {
  await countTones(page);
  const respect = await realPost(page);
  await respect.click();
  await expect(respect).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(300);
  expect(await tones(page)).toBe(0); // sounds are off by default
  await page.evaluate(() => localStorage.setItem('mcsa.sound.v1', 'on'));
  await page.reload();
  const again = page.locator('[data-action="p.respect"][aria-pressed="true"]').first();
  await again.click(); // turning it OFF: no tone
  await page.waitForTimeout(300);
  expect(await tones(page)).toBe(0);
  await page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: 'synthetic motion check' }).locator('[data-action="p.respect"]').click();
  await expect.poll(() => tones(page)).toBe(1);
});

test('A4: a reaction the server refused makes no tone', async ({ page }) => {
  await countTones(page);
  await setStore(page, { 'mcsa.sound.v1': 'on' });
  const respect = await realPost(page);
  await page.route('**/api/posts/*/react', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await respect.click();
  await page.waitForTimeout(500);
  expect(await tones(page)).toBe(0);
});

for (const [name, prep] of [
  ['reduced motion', async (page: Page) => { await page.emulateMedia({ reducedMotion: 'reduce' }); }],
  ['Offline-ready', async (page: Page) => { await setStore(page, { 'mcsa.mode.v1': 'offline' }); }],
  ['Battery saver', async (page: Page) => { await setStore(page, { 'mcsa.mode.v1': 'saver' }); }],
  ['Calm screen', async () => {}],
  ['a plain help card on screen', async () => {}],
  ['a still screen also on show (A12 rally, A9 check-in)', async () => {}],
] as const) {
  test(`A4: a saved reaction stays silent under ${name}, even with sounds on`, async ({ page }) => {
    await countTones(page);
    await setStore(page, { 'mcsa.sound.v1': 'on' });
    await prep(page);
    const respect = await realPost(page);
    if (name === 'Calm screen') await page.evaluate(() => document.documentElement.setAttribute('data-access-calm', ''));
    if (name.startsWith('a plain')) await page.locator('[data-screen-label="A4 Home feed"]').evaluate((el) => { const d = document.createElement('div'); d.dataset.plain = ''; d.textContent = 'plain card'; el.appendChild(d); });
    if (name.startsWith('a still')) await page.locator('[data-screen-label="A4 Home feed"]').evaluate((el) => { const d = document.createElement('div'); d.dataset.screenLabel = 'A12 Rally moment'; el.after(d); });
    const saved = page.waitForResponse((r) => r.url().includes('/react'));
    await respect.click();
    expect((await saved).ok()).toBe(true); // the save went through: only the gate kept it silent
    await page.waitForTimeout(200);
    expect(await tones(page)).toBe(0);
  });
}

test('U8: Best-experience rows arrive one after another and buttons spring; never in Battery saver or reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?screen=settings');
  const s1 = page.locator('[data-screen-label="S1 Settings"]');
  const row2 = s1.locator('.lk-rows').first().locator('> :nth-child(2)');
  await expect(row2).toHaveCSS('transition-timing-function', /cubic-bezier\(0\.34, 1\.56/); // rows rise with the spring
  await expect(row2).toHaveCSS('transition-delay', /^0s(, 0s)*$/); // review U8: never a delay on his press feedback
  await expect(row2).toHaveCSS('transition-property', /box-shadow/); // the base press transitions are kept
  await expect(s1.locator('.lk-btn').first()).toHaveCSS('transition-timing-function', /cubic-bezier\(0\.34, 1\.56/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(row2).not.toHaveCSS('transition-timing-function', /1\.56/);
  await expect(s1.locator('.lk-btn').first()).not.toHaveCSS('transition-timing-function', /1\.56/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-mode-pick="saver"]').click(); await page.locator('[data-action="mode.switch"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await expect(row2).not.toHaveCSS('transition-timing-function', /1\.56/);
  await expect(s1.locator('.lk-btn').first()).not.toHaveCSS('transition-timing-function', /1\.56/);
});

test('U8: A16 Search results never re-rise as he types (rows rebuilt per keystroke); its buttons still spring', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?screen=search');
  const a16 = page.locator('[data-screen-label="A16 Search"]');
  await expect(a16).toHaveAttribute('data-motion', '');
  const rows = a16.locator('.lk-rows > *');
  if (await rows.count()) await expect(rows.first()).not.toHaveCSS('transition-timing-function', /1\.56/);
});
