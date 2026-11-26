import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

test.use({ serviceWorkers: 'block' }); // the holds below reach the page's own requests

/**
 * L634 (A5; operator 22 Nov, "Fine do it"): a Struggling pick on a post, made with no signal, is KEPT on the phone and,
 * on the next open with signal, reaches the server still marked as the composer's (origin 'composer'), so the on-call
 * expert can be told where it came from ("See"). The help card comes first and never waits on the save.
 * Needs a database: skips loudly elsewhere.
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

test('a Struggling post with no signal: help first, the check-in is kept, and the queued copy still says it came from the composer', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'cf_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);

  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=composer')]);
  await page.locator('textarea').first().fill('Hard week, majita');
  await page.locator('[data-action="r.pick"]').first().click();
  await page.locator('[data-action="f.pick"]', { hasText: 'Struggling' }).click();

  // no signal for the check-in: the phone must keep it
  let blocked = 0;
  await page.route('**/api/checkin', (r) => { blocked++; return r.abort(); });
  await page.locator('[data-action="share"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // the numbers first, never waiting on the save
  await expect.poll(() => blocked).toBeGreaterThan(0);
  // L637 (gate): wait for the WRITE, not the interception: the phone's queue really holds it before signal comes back
  await expect.poll(() => page.evaluate(async () => {
    if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
    return await new Promise<number>((resolve) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result;
      if (!db.objectStoreNames.contains('items')) { db.close(); resolve(0); return; }
      const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { resolve(c.result); db.close(); }; }; });
  }), { timeout: 10_000 }).toBeGreaterThan(0);

  // signal back: the next open sends the kept copy, and it still carries origin 'composer'
  await page.unroute('**/api/checkin');
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/checkin') && r.method() === 'POST');
  await page.goto('/');
  const body = (await sent).postDataJSON() as { moodId: string; origin?: string };
  expect(body.moodId).toBe('heavy');
  expect(body.origin).toBe('composer');
});

test('L645: a feeling kept offline and refused when it is finally sent: Home is not left "checked in", and he is told', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'cr_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=composer')]);
  await page.locator('textarea').first().fill('Steady week');
  await page.locator('[data-action="r.pick"]').first().click();
  await page.locator('[data-action="f.pick"]', { hasText: 'Okay' }).click();
  await page.route('**/api/checkin', (r) => r.abort()); // no signal: kept on the phone
  await page.locator('[data-action="share"]').click();
  await expect.poll(() => page.evaluate(async () => {
    if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
    return await new Promise<number>((resolve) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result;
      if (!db.objectStoreNames.contains('items')) { db.close(); resolve(0); return; }
      const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { resolve(c.result); db.close(); }; }; });
  }), { timeout: 10_000 }).toBeGreaterThan(0);
  // meanwhile his permission to keep how he feels is withdrawn (only possible through the API today)
  expect((await call(page, '/api/consent', { purpose: 'special_info_feelings', granted: false })).status).toBeLessThan(300);
  await page.unroute('**/api/checkin');
  const refused = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 403);
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); // signal back: the kept copy is sent
  await refused;
  await expect(page.locator('[data-host-screen="feeling-not-saved"]')).toBeVisible();
  await expect(page.locator('[data-host-screen="feeling-not-saved"]')).toContainText('not saved');
});
