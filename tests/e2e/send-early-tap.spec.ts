import { test, expect } from '@playwright/test';

/**
 * L747: on a slow phone the page can be read and typed in before the app has started. A tap on Send in that time did
 * nothing and said nothing, and starting the app wiped his words. Send is now held until it works, and his words stay.
 */
const BOXES = [
  { name: 'room', url: '/?screen=room', screen: 'A10' },
  { name: 'rally', url: '/?screen=rally', screen: 'A12' },
  { name: 'dm', url: '/?screen=dm', screen: 'A20' },
  { name: 'dm locked', url: '/?screen=dm&dm=locked', screen: 'A20' },
  { name: 'session', url: '/?screen=session', screen: 'E5' },
  { name: 'sticker overlay', url: '/?screen=room&overlay=sticker', screen: 'A10' }
];

for (const b of BOXES) {
  test(`${b.name}: Send waits until it works, and words typed early are kept`, async ({ page }) => {
    let release = () => {};
    const started = new Promise<void>((r) => { release = r; });
    await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
    await page.goto(b.url, { waitUntil: 'commit' });
    const screen = page.locator(`[data-screen-label^="${b.screen}"]`);
    const box = screen.locator('.compose input');
    const send = screen.locator('.compose button');
    await box.fill('Sharp, I hear you');
    await expect(send, 'the app has not started yet').toBeDisabled();
    release();
    await expect(send).toBeEnabled();
    await expect(box).toHaveValue('Sharp, I hear you');
  });
}

test('dm: heavy words typed before the app has started still bring the help card', async ({ page }) => {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto('/?screen=dm', { waitUntil: 'commit' });
  const screen = page.locator('[data-screen-label^="A20"]');
  await screen.locator('.compose input').fill("I'm tired of everything");
  await expect(screen, 'the app has not started yet').not.toContainText('If tonight is heavy');
  release();
  await expect(screen).toContainText('If tonight is heavy');
  await expect(screen.locator('.compose input')).toHaveValue("I'm tired of everything");
});

test('rally: words typed early are the words that get sent', async ({ page }) => {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto('/?screen=rally', { waitUntil: 'commit' });
  const screen = page.locator('[data-screen-label^="A12"]');
  await screen.locator('.compose input').fill('We are with you, bra');
  release();
  await expect(screen.locator('.compose button')).toBeEnabled();
  await screen.locator('.compose button').click();
  await expect(screen.locator('.words')).toContainText('We are with you, bra');
  await expect(screen.locator('.compose input')).toHaveValue('');
});

/** L748: buttons that matter most when a tap is lost. They cannot be pressed until they work. Help buttons are not here:
 *  they are the Crisis builder's, and are never held. */
const HELD = [
  { name: 'POPIA: the ticks and Agree', url: '/?screen=popia', buttons: ['[data-action="pc.toggle"]', '[data-action="popiaContinue"]'] },
  { name: 'composer: the rooms and Post & route', url: '/?screen=composer', buttons: ['[data-action="r.pick"]', '[data-action="share"]'] },
  { name: 'dm: Report and Block', url: '/?screen=dm', buttons: ['[data-action="reportDm"]', '[data-action="blockDm"]'] }
];
for (const h of HELD) {
  test(`${h.name} cannot be pressed until they work`, async ({ page }) => {
    let release = () => {};
    const started = new Promise<void>((r) => { release = r; });
    await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
    await page.goto(h.url, { waitUntil: 'commit' });
    // the button's own state: Agree also says aria-disabled until the three boxes are ticked, which is right
    for (const b of h.buttons) await expect(page.locator(b).first(), 'the app has not started yet').toHaveJSProperty('disabled', true);
    for (const help of await page.locator('[data-action="goHelp"], [data-action="goCrisis"]').all()) await expect(help, 'help is never held').toBeEnabled();
    release();
    for (const b of h.buttons) await expect(page.locator(b).first()).toHaveJSProperty('disabled', false);
  });
}

test('POPIA: three ticks and Agree go through once the app has started', async ({ page }) => {
  await page.goto('/?screen=popia');
  for (const box of await page.locator('[data-action="pc.toggle"]').all()) { await box.click(); await expect(box).toHaveAttribute('aria-checked', 'true'); }
  await page.locator('[data-action="popiaContinue"]').click();
  await expect(page.locator('[data-screen-label^="A2 "]')).toHaveCount(0);
});
