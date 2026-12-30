import { test, expect, openFresh } from './signal';
import { appSaved } from './offline';

/**
 * L891 (G102): Notifications is fetched after Home. His first tap on the bell must bring it, on a slow phone and with no
 * signal, and while it comes, or if it never comes, Back and Help are there.
 */
test.use({ serviceWorkers: 'block' }); // L1125: a file the worker fetches is not seen by page.route, so nothing would be held back
const NOTIFS = '[data-screen-label="A26 Notifications"]';
const join = async (page: import('@playwright/test').Page) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'bl_' + Math.random().toString(36).slice(2, 10))).toBe(200);
};
const bell = (page: import('@playwright/test').Page) => page.locator('[data-action="goNotifs"]').first();

for (const [name, answer] of [['comes late', 'late'], ['does not come', 'never']] as const)
  test(`the notifications page ${name}: Back and Help are there${answer === 'late' ? ', then his notifications' : ', and he can try again'}`, async ({ page }) => {
    await join(page);
    let held = 0, open = false, come = () => {}; const comes = new Promise<void>((ok) => { come = ok; }); // held until the waiting page was seen, however slow the machine is
    await page.route('**/_app/immutable/**', async (r) => {
      const body = await (await r.fetch()).text();
      if (open || !body.includes('A26 Notifications')) return r.continue();
      held++;
      if (answer === 'never') return r.abort();
      await comes;
      return r.continue();
    });
    await page.goto('/?screen=home');
    await bell(page).click();
    const wait = page.locator('.wait');
    await expect(wait.getByRole('link', { name: 'Help' })).toBeVisible();
    await expect(wait.getByRole('button', { name: 'Back' })).toBeVisible();
    await expect.poll(() => held).toBeGreaterThan(0); // L895: the waiting page can show before the route above has read the file
    if (answer === 'never') { await expect(wait).toContainText('We could not get this page'); open = true; await wait.getByRole('button', { name: 'Try again' }).click(); }
    come();
    await expect(page.locator(NOTIFS)).toBeVisible();
  });

test.describe('with the offline worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('no signal: the bell opens Notifications, never opened before', async ({ context, signal }) => {
    const page = await context.newPage();
    await join(page);
    await page.goto('/?screen=home');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await appSaved(page); // G63: the card comes first, the app after it
    await signal.cut(page);
    await openFresh(page, '/?screen=home');
    await bell(page).click();
    await expect(page.locator(NOTIFS)).toBeVisible();
  });
});
