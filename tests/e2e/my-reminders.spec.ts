import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { join, rows, sub } from './reminder-phone';
import { settled } from './settled';

/** F392 (MS-26, X-13, X-14, HP-27, N32): one neutral line on his own phone. The push service is a stand-in: nothing leaves this machine. */
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN'); });
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const phone = (page: Page, s: ReturnType<typeof sub>, answer: 'granted' | 'denied') => page.addInitScript(({ s, answer }) => {
  const w = window as unknown as { asked: number }; w.asked = 0; let held: unknown = JSON.parse(sessionStorage.getItem('sub') ?? 'null');
  Object.defineProperty(window, 'Notification', { value: { requestPermission: async () => { w.asked++; return answer; }, permission: 'default' }, configurable: true });
  Object.defineProperty(window, 'PushManager', { value: function () {}, configurable: true });
  const reg = { pushManager: { getSubscription: async () => held, subscribe: async () => { held = s; sessionStorage.setItem('sub', JSON.stringify(s)); return s; } } };
  Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg, getRegistrations: async () => [], addEventListener() {} }, configurable: true });
}, { s, answer });

test('he turns it on with his own tap, picks his time, tests it and stops it; each step is what the server holds', async ({ page, baseURL }) => {
  await phone(page, sub(), 'granted'); const me = await join(page, baseURL!); await page.goto('/settings/reminders'); const part = page.locator('main');
  await expect(part.getByRole('button', { name: 'Allow' })).toBeVisible(); expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
  const [yes, no] = await Promise.all([part.getByRole('button', { name: 'Allow' }).boundingBox(), part.getByRole('button', { name: 'Not now' }).boundingBox()]); expect(Math.abs(yes!.height - no!.height)).toBeLessThan(1); expect(Math.abs(yes!.width - no!.width)).toBeLessThan(12);
  await part.getByRole('button', { name: 'Not now' }).click(); await expect(part).toContainText('Nothing changed.'); expect(await rows(me)).toEqual([]);
  await part.getByRole('button', { name: 'Look at it again' }).click(); await part.getByLabel('Tell me at').selectOption('23:00'); await part.getByRole('button', { name: 'Allow' }).click();
  await expect(part.getByRole('alert')).toContainText('inside your quiet hours'); expect(await rows(me)).toEqual([]);
  await part.getByLabel('Tell me at').selectOption('19:30'); await part.getByRole('button', { name: 'Allow' }).click(); await expect(part).toContainText('Turned on for this phone.'); expect(await rows(me)).toEqual([{ gone_at: null, at_minute: 1170, quiet_from: 1320, quiet_to: 420 }]);
  for (const dark of ['light', 'dark']) { await page.evaluate((d) => document.documentElement.setAttribute('data-theme', d), dark); await clean(page); }
  await page.reload(); await expect(part).toContainText('On for this phone.'); await expect(part.getByLabel('Tell me at')).toHaveValue('19:30');
  await part.getByLabel('Quiet from').selectOption('21:00'); await expect(part).toContainText('Saved.'); expect((await rows(me))[0].quiet_from).toBe(1260);
  await part.getByRole('button', { name: 'Send a test' }).click(); await expect(part).toContainText('Test sent.');
  await part.getByRole('button', { name: 'Stop on this phone' }).click(); await expect(part).toContainText('Stopped.'); expect(await rows(me)).toEqual([]);
});
test('a phone that says no is told how to change it, and a server that does not answer is never called saved', async ({ page, baseURL }) => {
  await phone(page, sub(), 'denied'); const me = await join(page, baseURL!); await page.goto('/settings/reminders'); const part = page.locator('main');
  await part.getByRole('button', { name: 'Allow' }).click(); await expect(part.getByRole('alert')).toContainText("Your phone doesn't let MCSA show anything."); expect(await rows(me)).toEqual([]);
  await page.route('**/api/reminders', (r) => r.abort()); await page.reload(); await expect(part.getByRole('alert')).toContainText("We couldn't look that up."); await clean(page);
  await page.unroute('**/api/reminders'); await part.getByRole('button', { name: 'Try again' }).click(); await expect(part.getByRole('button', { name: 'Allow' })).toBeVisible();
});
test('the settings page leads there, and the lock-screen page says what is true', async ({ page, baseURL }) => {
  await join(page, baseURL!); await page.goto('/settings/notifications'); await page.getByRole('link', { name: 'Tell me on my phone' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tell me on my phone'); await clean(page);
  await page.goto('/messages/lock-preview'); await expect(page.locator('main')).toContainText('unless you turn it on'); await expect(page.locator('[data-lock-line]')).toHaveText('You have something waiting in MCSA.'); await clean(page);
});
test('F508, F517: no link on the page moves when his rooms arrive, so a press then never misses or turns a room off', async ({ page, baseURL }) => {
  await join(page, baseURL!); let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); let asked = 0;
  await page.route(/\/api\/rooms/, async (r) => { asked++; await held; await r.continue(); });
  await page.goto('/settings/notifications'); const links = page.locator('main a'), top = () => links.evaluateAll((all) => all.map((e) => `${e.textContent} ${Math.round(e.getBoundingClientRect().top + scrollY)}`));
  await expect.poll(() => asked).toBeGreaterThan(0); await page.evaluate(() => document.fonts.ready.then(() => null)); const before = await top(); expect(before.length).toBeGreaterThan(3);
  go(); await expect(page.locator('main[data-state="loading"]')).toHaveCount(0); await expect(page.locator('main')).toHaveAttribute('data-state', /./); expect((await top()).slice(0, before.length)).toEqual(before); await clean(page);
});
