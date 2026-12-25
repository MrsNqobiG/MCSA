import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** G28: N37 blocked list, MS-14 unblock, ST-25 area, PF-07 my pros — recovered from Gemini, on the real stores. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
const hasDb = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
/** Sign up a synthetic member in this page's own browser context. */
async function signUp(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
}
test.use({ viewport: { width: 320, height: 640 } });

test('signed out: N37, MS-14 and PF-07 say so, show no man and send nothing but reads', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  for (const [url, code] of [['/settings/blocked', 'N37'], ['/settings/blocked/unblock?handle=someone', 'MS-14'], ['/profile/pros', 'PF-07']] as const) {
    await page.goto(url);
    await expect(page.locator('main')).toHaveAttribute('data-state', /signed_out|error/);
    await expect(page.locator('main')).not.toContainText('someone');
    await shell(page, code);
  }
  expect(writes).toEqual([]);
});

test('N37 → MS-14: an unblock with no answer waits and says he stays blocked; a real one empties the list on the server too', async ({ page, browser }) => {
  test.skip(!(await hasDb(page)), 'NO DATABASE — this test DID NOT RUN');
  const other = name('bl_');
  const ctx = await browser.newContext();
  await signUp(await ctx.newPage(), other);
  await ctx.close();
  await signUp(page, name('me_'));
  expect(await page.evaluate(async (h) => (await fetch('/api/dm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ block: h, on: true }) })).status, other)).toBe(200);

  await page.goto('/?screen=privacy');
  await page.locator('[data-blocked-link]').click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.locator('main')).toContainText(other);
  await shell(page, 'N37');
  await page.getByRole('link', { name: `Unblock ${other}` }).click();
  await expect(page.getByRole('heading', { name: `Unblock ${other}?` })).toBeVisible();
  await shell(page, 'MS-14');

  await page.route('**/api/dm', (r) => r.fulfill({ status: 500, body: '{}' }));
  await page.locator('[data-action="ms14.unblock"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'waits');
  await expect(page.locator('main')).toContainText('Until then he stays blocked.');
  await shell(page, 'MS-14');
  await page.getByRole('link', { name: 'Back to Blocked list' }).click();
  await expect(page.locator('main')).toContainText('Unblock waiting to go'); // still refused
  await shell(page, 'N37');
  await page.unroute('**/api/dm');
  await page.reload();
  await expect(page.locator('main')).toContainText('Nobody blocked.');
  await page.goto(`/settings/blocked/unblock?handle=${other}`);
  await expect(page.locator('main')).toContainText("isn't on your blocked list");
});

test('ST-25: a saved province stays on the phone, Events shows it first, and Clear removes it; nothing is sent', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  await page.goto('/settings/area');
  await expect(page.locator('main')).toContainText('No area picked');
  await expect(async () => { // the first tap can land before the app has started
    await page.getByRole('button', { name: 'Gauteng' }).click();
    await expect(page.locator('[data-action="st25.save"]')).toBeEnabled({ timeout: 500 });
  }).toPass();
  await page.locator('[data-action="st25.save"]').click();
  await expect(page.getByRole('status')).toHaveText('Saved: Gauteng. Events show it first.');
  await shell(page, 'ST-25');
  await page.goto('/events');
  await expect(page.locator('main')).toContainText('Showing Gauteng first');
  await page.getByRole('link', { name: 'Pick your area' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-area', 'Gauteng');
  await page.locator('[data-action="st25.clear"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-area', '');
  await page.goto('/events');
  await expect(page.locator('main')).not.toContainText('because you picked it');
  expect(writes).toEqual([]);
});

test('PF-07: his real booking shows as coming up, and a professional is listed only once he has confirmed', async ({ page, browser }) => {
  test.skip(!(await hasDb(page)) || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const exCtx = await browser.newContext();
  const ex = await signInAsSyntheticExpert(await exCtx.newPage());
  await exCtx.close();
  await signUp(page, name('pf_'));
  await page.goto('/profile/pros');
  await expect(page.locator('main')).toContainText('No sessions yet. Help and booking live in Help.');
  const time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
  expect(await page.evaluate(async ({ ex, time }) => (await fetch('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expertHandle: ex, mode: 'Text', day: 'Wed', time }) })).status, { ex: ex as string, time })).toBe(200);
  await page.goto('/?screen=profile');
  await page.locator('[data-pros-link]').click();
  await expect(page.getByRole('list', { name: 'Coming up' })).toContainText(ex as string);
  await expect(page.locator('main')).not.toContainText('Professionals who confirmed with you');
  await expect(page.locator('main')).not.toContainText('Demo data'); // F95: Ask an expert is real, so nothing here says demo
  await shell(page, 'PF-07');
  await page.getByRole('link', { name: 'My questions' }).click();
  await expect(page.locator('main[data-screen-code="HP-23"] [data-empty="waiting"]')).toBeVisible(); // his real, empty list
});
