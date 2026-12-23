import { test, expect } from '@playwright/test';
import { BASE } from './base';

/** SG4 — the phone's side: a real push event into the real worker (Chromium's own debugging call; no push service). */
test.use({ serviceWorkers: 'allow' });
test('a push shows the fixed line and says so; one it cannot read still shows a line', async ({ page, context }) => {
  const receipts: unknown[] = [];
  await context.route('**/api/alerts/receipt', async (r) => { receipts.push(r.request().postDataJSON()); await r.fulfill({ json: { ok: true } }); });
  const cdp = await context.newCDPSession(page);
  const ids: string[] = [];
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => { for (const r of e.registrations) ids.push(r.registrationId); });
  await cdp.send('ServiceWorker.enable');
  await page.goto('/help');
  await page.goto('/?screen=home');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => ids.length).toBeGreaterThan(0);
  // headless Chromium never grants notifications, so what the worker asks the phone to show is recorded instead
  const worker = context.serviceWorkers()[0];
  await worker.evaluate(() => {
    const w = self as unknown as { asked: unknown[]; registration: ServiceWorkerRegistration };
    w.asked = [];
    w.registration.showNotification = async (title, o) => { w.asked.push([title, o?.body]); };
  });
  const shown = () => worker.evaluate(() => (self as unknown as { asked: unknown[] }).asked);
  const send = (data: string) => cdp.send('ServiceWorker.deliverPushMessage', { origin: BASE, registrationId: ids[0], data });

  const t = '11111111-1111-4111-8111-111111111111';
  await send(JSON.stringify({ t, b: 'MCSA: someone is waiting for a person. Open the expert view.' }));
  await expect.poll(shown).toEqual([['MCSA', 'MCSA: someone is waiting for a person. Open the expert view.']]);
  await expect.poll(() => receipts).toEqual([{ t, what: 'shown' }]);
  await send('not json');
  await expect.poll(async () => (await shown())[1]).toEqual(['MCSA', 'You have something waiting in MCSA.']);
});
