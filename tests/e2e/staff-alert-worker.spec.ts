import { test, expect } from '@playwright/test';
import { rows, join, sub } from './reminder-phone';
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

/** F392: a man's own reminder, in the same worker. */
test('it shows the neutral line whatever it is sent, and a log-out makes the server forget this phone', async ({ page, context, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN');
  const s = sub(), me = await join(page, baseURL!), there = context.waitForEvent('serviceworker'); await page.goto('/settings/reminders');
  expect((await page.request.post('/api/reminders', { headers: { origin: baseURL! }, data: { do: 'add', subscription: s, at: '18:00', from: '22:00', to: '07:00' } })).status()).toBe(200); expect(await rows(me)).toHaveLength(1);
  const sw = await there; await page.evaluate(() => navigator.serviceWorker.ready.then(() => { if (!navigator.serviceWorker.controller) return new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })); }));
  await sw.evaluate((endpoint) => {
    const w = self as unknown as { shown: unknown[]; let: boolean; registration: object; PushEvent: new (t: string, o: object) => Event; dispatchEvent(e: Event): boolean }; w.shown = []; w.let = false;
    Object.defineProperty(w.registration, 'showNotification', { value: async (t: string, o: { body: string; tag: string; requireInteraction?: boolean }) => { w.shown.push([t, o.body, o.tag, !!o.requireInteraction]); }, configurable: true });
    Object.defineProperty(w.registration, 'pushManager', { value: { getSubscription: async () => ({ endpoint, unsubscribe: async () => { w.let = true; return true; } }) }, configurable: true });
    w.dispatchEvent(new w.PushEvent('push', { data: JSON.stringify({ k: 'mine', b: 'made up: a name and a room' }) }));
  }, s.endpoint);
  await expect.poll(() => sw.evaluate(() => (self as unknown as { shown: unknown[] }).shown)).toEqual([['MCSA', 'You have something waiting in MCSA.', 'mcsa-mine', false]]);
  await page.evaluate(() => fetch('/api/auth/signout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
  await expect.poll(() => rows(me)).toEqual([]); await expect.poll(() => sw.evaluate(() => (self as unknown as { let: boolean }).let)).toBe(true);
});
