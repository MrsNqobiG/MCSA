import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

/** G98: "Sign in first" is said only to a man the server has said is signed out. While the answer is late his press waits for it;
 *  when the check failed the app asks once more; with still no answer it says so. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
test.beforeEach(() => { test.setTimeout(30_000); test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const signIn = (page: Page) => page.getByRole('heading', { name: 'Sign in first' });
const confirm = (page: Page) => page.locator('[data-host-screen="delete-confirm"]');
const del = (page: Page) => page.locator('[data-action="deleteData"]');
async function join(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'la_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}
/** /api/me fails until `back()`; counts how often it was asked */
async function noAnswer(page: Page) {
  let down = true, asked = 0;
  await page.route('**/api/me', (r) => { asked++; return down ? r.abort() : r.continue(); });
  return { back: () => { down = false; }, asked: () => asked };
}
/** /api/me is held back until the function it gives is called */
async function late(page: Page) {
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.continue().catch(() => {}); });
  return go;
}

test('the first check failed, and the signal is back: Delete asks for his passphrase, not to sign in', async ({ page }) => {
  await join(page); const me = await noAnswer(page);
  await page.goto('/?screen=privacy'); await expect.poll(me.asked).toBe(1); await page.waitForTimeout(400);
  me.back(); await del(page).click();
  await expect(confirm(page).locator('input[name="passphrase"]')).toBeVisible(); await expect(signIn(page)).toHaveCount(0);
});

test('still no answer: Delete says so, never "Sign in first", and works once there is one', async ({ page }) => {
  await join(page); const me = await noAnswer(page);
  await page.goto('/?screen=privacy'); await expect.poll(me.asked).toBe(1); await page.waitForTimeout(400);
  await del(page).click();
  await expect(page.getByText('Could not reach us. Try again — the help page still works.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Delete your data' })).toBeVisible(); await expect(signIn(page)).toHaveCount(0);
  expect(me.asked()).toBe(2); // once more, not a loop
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  me.back(); await page.locator('[data-host-screen] button.primary, [data-host-screen] button').first().click(); await del(page).click();
  await expect(confirm(page)).toBeVisible();
});

test('the answer is late: a message sent in a room waits for it, and goes once', async ({ page }) => {
  await join(page); const answer = await late(page); const sent: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('/api/posts') && r.method() === 'POST') sent.push(r.postDataJSON().body); });
  await page.goto('/?screen=room'); await page.waitForTimeout(500);
  const words = 'late answer ' + Math.random().toString(36).slice(2, 8);
  await page.getByPlaceholder('Say something, mfethu').fill(words); const send = page.locator('[data-action="sendRoomMsg"]');
  await send.click(); await page.waitForTimeout(200); await expect(signIn(page)).toHaveCount(0); await send.click(); await page.waitForTimeout(200);
  expect(sent).toEqual([]); answer();
  await expect.poll(() => sent).toEqual([words]); await page.waitForTimeout(500); expect(sent).toEqual([words]);
  await expect(signIn(page)).toHaveCount(0);
});

test('the answer is late: after a second he is told his press is waiting, and the line goes with the answer', async ({ page }) => {
  await join(page); const answer = await late(page); const line = page.locator('[data-host="sync-status"]');
  await page.goto('/?screen=privacy'); await page.waitForTimeout(500);
  await expect(line).toHaveText(''); await del(page).click();
  await expect(line).toHaveText('Waiting for an answer…'); await expect(line).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  answer(); await expect(confirm(page)).toBeVisible(); await expect(line).toHaveText('');
});

test('the answer is late and he presses two buttons: the last one counts', async ({ page }) => {
  await join(page); const answer = await late(page);
  await page.goto('/?screen=privacy'); await page.waitForTimeout(500);
  await del(page).click(); await page.locator('[data-action="downloadData"]').click(); await expect(signIn(page)).toHaveCount(0); answer();
  await expect(page).toHaveURL(/download-data/);
});

test('he moved on while the answer was late: nothing opens over the page he went to', async ({ page }) => {
  await join(page); const answer = await late(page);
  await page.goto('/?screen=privacy'); await page.waitForTimeout(500); await del(page).click();
  await page.locator('[data-action="back"]').first().click(); await expect(del(page)).toHaveCount(0);
  const known = page.waitForResponse((r) => r.url().endsWith('/api/me')); answer(); await known; await page.waitForTimeout(600);
  await expect(confirm(page)).toHaveCount(0); await expect(signIn(page)).toHaveCount(0);
});

test('really signed out: "Sign in first", at once', async ({ page }) => {
  await page.goto('/?screen=privacy'); await page.waitForLoadState('networkidle'); await del(page).click();
  await expect(signIn(page)).toBeVisible(); await expect(page.locator('[data-host-screen="delete-signin"] a[href="/signin"]')).toBeVisible();
});
