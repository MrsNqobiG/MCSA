import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** G36: N14 edit profile, ST-22 shared phone, BM-06 downloads, MS-27 lock preview, ST-03 low battery — recovered from Gemini. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
const hasDb = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const send = (page: Page, url: string, data: unknown) =>
  page.evaluate(async ({ url, data }) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); return { status: r.status, body: await r.json() }; }, { url, data });
async function signUp(page: Page, handle: string) {
  await page.goto('/help');
  expect((await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
}
test.use({ viewport: { width: 320, height: 640 } });

test('N14: a room he turns off really leaves his profile for another man; a room about faith is never offered', async ({ page, browser }) => {
  test.skip(!(await hasDb(page)), 'NO DATABASE — this test DID NOT RUN');
  const me = name('ep_');
  await signUp(page, me);
  for (const roomId of ['father', 'faith']) expect((await send(page, '/api/rooms/join', { roomId })).status).toBe(200);
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await signUp(other, name('eo_'));
  const seen = async () => (await (await other.request.get('/api/members/' + me)).json()).rooms;
  expect(await seen()).toEqual(['father']);

  await page.goto('/?screen=profile');
  await page.locator('[data-edit-link]').click();
  await expect(page.locator('main')).toContainText(me);
  await expect(page.getByRole('switch')).toHaveCount(1);
  await shell(page, 'N14');
  const sw = page.getByRole('switch', { name: 'Fatherhood' });
  await expect(sw).toBeChecked();
  await sw.click();
  await expect(sw).not.toBeChecked();
  expect(await seen()).toEqual([]);
  await ctx.close();
});

test('N14 signed out: says so, offers no switch', async ({ page }) => {
  await page.goto('/profile/edit');
  await expect(page.locator('main')).toHaveAttribute('data-state', /signed_out|error/);
  await expect(page.getByRole('switch')).toHaveCount(0);
  await shell(page, 'N14');
});

test('ST-22: rows say what is true on this phone, and never that it is safe to share', async ({ page }) => {
  await page.goto('/?screen=settings');
  await page.locator('[data-shared-link]').click();
  await expect(page.locator('[data-row="sound"]')).toContainText('Off.');
  await expect(page.locator('[data-row="pin"]')).toContainText('Off. Anyone who opens MCSA on this phone sees what you see.'); // N4: the PIN works now
  await expect(page.locator('[data-row="unsent"]')).toContainText('the next person could still see them'); // F147
  await page.evaluate(() => localStorage.setItem('mcsa.sound.v1', 'on'));
  await page.reload();
  await expect(page.locator('[data-row="sound"]')).toContainText('On.');
  await expect(page.locator('main')).not.toContainText(/set up for sharing/i);
  await shell(page, 'ST-22');
});

// G38: the worker is what keeps pictures on a real phone; the WebKit projects block it unless a test opts in
test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('BM-06: shows the pictures really kept, and Remove takes only that kind', async ({ page }) => {
    await page.goto('/better-man/downloads');
    await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
    await page.evaluate(async () => {
      const c = await caches.open('mcsa-art-v1');
      await c.put('/avatars/test-face.png', new Response(new Uint8Array(3000)));
      await c.put('/look/test-photo.webp', new Response(new Uint8Array(4000)));
    });
    // leave and come back inside the app, so the page reads the store again
    await page.getByRole('link', { name: 'What works without signal' }).click();
    await expect(page.locator('main[data-screen-code="ON-03"]')).toBeVisible();
    await page.goBack();
    const faces = page.locator('[data-kind="faces"]'), photos = page.locator('[data-kind="photos"]');
    await expect(faces).not.toHaveAttribute('data-count', '0');
    const photosBefore = await photos.getAttribute('data-count');
    await shell(page, 'BM-06');
    await page.getByRole('button', { name: 'Remove avatar pictures' }).click();
    await expect(page.locator('.said')).toContainText('Avatar pictures removed.');
    await expect(faces).toHaveAttribute('data-count', '0');
    await expect(photos).toHaveAttribute('data-count', photosBefore!);
    expect(await page.evaluate(async () => Boolean(await caches.match('/avatars/test-face.png')))).toBe(false);
  });
});

test('MS-27: says nothing is sent unless he turned it on, and shows only the neutral line', async ({ page }) => {
  await page.goto('/messages/lock-preview');
  await expect(page.locator('main')).toContainText('MCSA sends nothing to your lock screen unless you turn it on.');
  await expect(page.locator('[data-lock-line]')).toHaveText('You have something waiting in MCSA.');
  await shell(page, 'MS-27');
});

test('ST-03: reads the real level, never switches by itself, and the switch is the app\'s own phone mode', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'getBattery', { configurable: true, value: async () => ({ level: 0.12, charging: false }) }));
  await page.goto('/settings/low-battery');
  await expect(page.getByRole('heading', { name: "Battery's low" })).toBeVisible();
  await expect(page.locator('main')).toContainText('Your battery is at 12%.');
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'best');
  await shell(page, 'ST-03');
  await page.locator('[data-action="st03.switch"]').click();
  await expect(page.locator('main')).toContainText('Battery saver is on.');
  await page.goto('/settings/phone-mode');
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'saver');
});
