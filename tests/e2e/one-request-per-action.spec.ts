import { test, expect, type Page } from '@playwright/test';

/**
 * O5 (operator, 21 Nov: "one request per action"): a help request or a check-in is ONE client call; the server fans out
 * (ticket, broadcast, audit, alert outbox) with its own retries (AD1 audit replay: tests/tier1/audit-failopen.test.ts;
 * the alert outbox's rounds: tests/tier1/alert-outbox.test.ts). With signal, one tap sends exactly one write, and nothing
 * else is written on his behalf from the phone. (A lost request is retried on its bounded schedule — crisis-retry.spec.ts.)
 */
test.use({ serviceWorkers: 'block' });

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'or_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(status).toBe(200);
}
/** Every write the page makes from now on (method and path). */
function writes(page: Page) {
  const list: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') list.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  return list;
}

test('"I\'m not safe": one tap, one request', async ({ page }) => {
  await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.waitForTimeout(800); // start-up reads and the queue's flush are done
  const w = writes(page);
  const answered = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/crisis/tickets');
  await page.locator('[data-action="crisisNotSafe"]').click();
  expect((await answered).status()).toBe(200);
  await page.waitForTimeout(2000);
  expect(w).toEqual(['POST /api/crisis/tickets']);
});

test('a check-in: one tap, one request', async ({ page }) => {
  await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.waitForTimeout(800);
  await page.locator('[data-action="openCheckin"]').click();
  const w = writes(page);
  const answered = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/checkin');
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.locator('[data-action="checkIn"]').click(); // "Okay", as privacy-checkin.spec.ts taps it
  expect((await answered).status()).toBe(200);
  await page.waitForTimeout(2000);
  expect(w).toEqual(['POST /api/checkin']);
});
