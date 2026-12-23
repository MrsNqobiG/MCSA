import { test, expect } from '@playwright/test';
import { createECDH, randomBytes } from 'node:crypto';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** SG4 — the staff alerts page. The browser's push service is a stand-in: no alert leaves this machine. */
const subscription = () => { const e = createECDH('prime256v1'); e.generateKeys(); return { endpoint: `https://fcm.googleapis.com/fcm/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }; };

test('an expert turns alerts on by tapping, tests the phone, and removes it; permission is never asked before the tap', async ({ page }) => {
  await page.addInitScript((s) => {
    const w = window as unknown as Record<string, unknown>;
    w.asked = 0;
    const N = { requestPermission: async () => { w.asked = (w.asked as number) + 1; return 'granted'; }, permission: 'default' };
    Object.defineProperty(window, 'Notification', { value: N, configurable: true });
    Object.defineProperty(window, 'PushManager', { value: function () {}, configurable: true });
    const reg = { pushManager: { getSubscription: async () => null, subscribe: async (o: unknown) => { w.options = o; return s; } } };
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => reg, ready: Promise.resolve(reg), getRegistrations: async () => [], addEventListener() {} }, configurable: true });
  }, subscription());
  expect(await signInAsSyntheticExpert(page)).toBeTruthy();
  await page.goto('/expert');
  await expect(page.getByText('No phone of yours will be alerted.')).toBeVisible();
  await page.getByRole('link', { name: 'Alerts on my phone' }).click();
  await expect(page.getByText('No phone of yours is set up.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);

  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Turn on alerts on this phone' }).click()]);
  await expect(page.getByRole('status').filter({ hasText: 'Added.' })).toBeVisible();
  await expect(page.getByText('Not tested yet.')).toBeVisible();

  await submitForm(page, page.getByRole('button', { name: /^Send a test/ }));
  await expect(page.getByText('sent. The phone has not said it was shown.')).toBeVisible(); // never claims more than it knows
  await submitForm(page, page.getByRole('button', { name: /^Remove/ }));
  await expect(page.getByText('No phone of yours is set up.')).toBeVisible();
});

test('blocked notifications are said plainly, and nothing is added', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', { value: { requestPermission: async () => 'denied' }, configurable: true });
    Object.defineProperty(window, 'PushManager', { value: function () {}, configurable: true });
    if (!('serviceWorker' in navigator)) Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true });
  });
  expect(await signInAsSyntheticExpert(page)).toBeTruthy();
  await page.goto('/expert/alerts');
  await page.getByRole('button', { name: 'Turn on alerts on this phone' }).click();
  await expect(page.locator('#say')).toContainText('Notifications are blocked');
  await expect(page.getByText('No phone of yours is set up.')).toBeVisible();
});

test('signed out, the page is refused', async ({ request }) => {
  expect((await request.get('/expert/alerts')).status()).toBe(403);
});
