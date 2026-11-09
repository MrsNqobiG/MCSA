import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * Light gate L141-148 blocker (MockupApp.svelte:111; help-request.js:44): an answer from a PROXY in front of the app (the
 * demo link's gate or Cloudflare: a 429, 404 or 413 page, or an HTML 403) counted as our server's answer, so the help
 * request kept on his phone was DELETED and never reached the on-call team. Only our own app may settle it
 * (src/lib/server-answer.js). The worker is off: these are the page's own requests.
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';
const PROXY_PAGE = { contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>Too many requests</title><p>Slow down.</p>' };

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'kp_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
const keptCount = (page: Page) => page.evaluate(async () => new Promise<number>((resolve) => {
  const r = indexedDB.open('mcsa-queue');
  r.onsuccess = () => { try { const g = r.result.transaction('items').objectStore('items').count(); g.onsuccess = () => { resolve(g.result); r.result.close(); }; } catch { resolve(0); } };
  r.onerror = () => resolve(0);
}));

for (const status of [429, 404, 413, 403]) {
  test(`a ${status} page from a proxy: the kept help request stays on the phone and reaches the team once our server answers`, async ({ page, context }) => {
    await joinWithCrisisConsent(page);
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
    await context.setOffline(true);
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
    expect(await keptCount(page)).toBeGreaterThan(0);
    // signal returns, but only the proxy answers
    let fromQueue = 0;
    let answeredQueue!: () => void;
    const queueAnswered = new Promise<void>((r) => { answeredQueue = r; });
    await page.route('**' + TICKET, async (route) => {
      const fromTheQueue = 'queuedBy' in (route.request().postDataJSON() ?? {}); // only the queue's flush sends queuedBy
      await route.fulfill({ status, ...PROXY_PAGE });
      if (fromTheQueue) { fromQueue++; answeredQueue(); }
    });
    await context.setOffline(false);
    await queueAnswered; // the QUEUE's own send got the proxy page (step 4 review: not only the in-app attempt)
    expect(fromQueue).toBeGreaterThan(0);
    await page.waitForTimeout(500); // the flush has acted on that answer
    expect(await keptCount(page), 'a proxy page is not our answer: the request is still kept').toBeGreaterThan(0);
    await expect(page.locator(STATUS).filter({ hasText: 'Sent to the on-call team' })).toHaveCount(0);
    // the proxy steps aside; next open with signal, the kept copy goes and our server takes it
    await page.unroute('**' + TICKET);
    const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
    await page.goto('/?screen=home');
    await landed;
    await expect.poll(() => keptCount(page), { timeout: 10_000 }).toBe(0);
  });
}

test('an HTML 403 from a proxy (not our refusal): the in-app attempts go on and the request lands', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.waitForTimeout(300);
  let n = 0;
  await page.route('**' + TICKET, (route) => (n++ === 0 ? route.fulfill({ status: 403, ...PROXY_PAGE }) : route.continue()));
  const answers: number[] = [];
  page.on('response', (r) => { if (new URL(r.url()).pathname === TICKET) answers.push(r.status()); });
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  for (let i = 0; i < 90 && !answers.includes(200); i++) { await page.clock.runFor(1_000); await page.waitForTimeout(25); }
  expect(answers[0]).toBe(403);
  expect(answers, 'a later attempt reached our server').toContain(200);
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
});
