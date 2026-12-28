import { test, expect, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';

/**
 * L315 — found while designing O4 (advisor trace, 21 Nov). With no signal he turns Crisis features ON (the consent move is
 * kept on the phone) and taps "I'm not safe": the phone now believes the switch is on, so his help request is kept with
 * consented:true. When the app next opens with signal, the queue sends the help request FIRST (the canonical order,
 * crisis → consent → check-in) — before the server knows his consent. The server answers 403 consent_required, the
 * flush took that as a definite refusal and DELETED his request. Nobody was told; it never reached the on-call team.
 * Written before the fix (it failed: "his kept request reached the team"). The order stays (help first); now the request
 * is asked once more after the consent move is sent, and reaches the team as HIS (consented, queuedBy him).
 */
test.use({ serviceWorkers: 'block' });
const SWITCH = '[data-action="c.toggle"]';
const CRISIS_FEATURES = 1;
const TICKET = '/api/crisis/tickets';

async function join(page: Page): Promise<string> {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  const handle = 'ko_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
  expect(status).toBe(200);
  return handle;
}
const keptCount = (page: Page) => page.evaluate(async () => {
  if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
  return new Promise<number>((resolve) => {
    const r = indexedDB.open('mcsa-queue');
    r.onsuccess = () => { try { const g = r.result.transaction('items').objectStore('items').count(); g.onsuccess = () => { resolve(g.result); r.result.close(); }; } catch { resolve(0); } };
    r.onerror = () => resolve(0);
  });
});

test('Crisis features turned on with no signal, then "I\'m not safe": when signal returns the request reaches the team as his, not deleted', async ({ page, context }) => {
  const handle = await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  // no signal for his writes
  await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
  await page.route('**' + TICKET, (r) => r.abort('internetdisconnected'));
  await saysNoSignal(page);
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click();
  await expect(page.locator('body')).toContainText('Saved on this phone, not sent yet');
  // the designed "no connection" panel (G1) covers the screen until he answers it; one tap clears it
  const panel = page.locator('[data-host-screen="queued"] button').first();
  if (await panel.isVisible()) await panel.click();
  // same page (no reload, so the phone still believes the switch is on): Back to Home, HELP, then "I'm not safe right now"
  await page.locator('[data-action="back"]:visible').first().click();
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone, not sent yet');
  expect(await keptCount(page)).toBe(2); // the consent move and the help request
  await page.close(); // the in-app attempts die with the page: only the kept copies are left

  const p2 = await context.newPage();
  const answers: { status: number; reason?: string; consented?: boolean; queuedBy?: string }[] = [];
  p2.on('response', async (r) => {
    if (new URL(r.url()).pathname !== TICKET || r.request().method() !== 'POST') return;
    const sent = r.request().postDataJSON() ?? {};
    if (!('queuedBy' in sent)) return; // only the queue's own sends
    const body = await r.json().catch(() => ({}));
    answers.push({ status: r.status(), reason: body.reason, consented: sent.consented, queuedBy: sent.queuedBy });
  });
  await Promise.all([p2.waitForResponse((r) => r.url().endsWith('/api/me')), p2.goto('/?screen=home')]);
  await expect.poll(() => answers.length, { timeout: 20_000, message: 'his kept request was asked twice' }).toBe(2);
  // the L315 path: first refused for the consent not yet sent, then accepted once the consent landed — one ticket, his
  expect(answers.map((a) => a.status)).toEqual([403, 200]);
  expect(answers[0].reason).toBe('consent_required');
  expect(answers[1].consented).toBe(true);
  expect(String(answers[1].queuedBy).toLowerCase()).toBe(handle.toLowerCase());
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0);
});

// L948: the clock is put back while both wait. Nobody can say if his yes came before or after his own "no", so it does not count, and the switch is off.
// He is told so, and his request goes at once without his name. It is never dropped with the yes it leaned on.
test('his yes cannot be placed in time, so it is not taken: he is told, and "I\'m not safe" still reaches the team, without his name', async ({ page, context }) => {
  await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  const say = () => { const done = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST'); return Promise.all([done, page.locator(SWITCH).nth(CRISIS_FEATURES).click()]); };
  await say(); await say(); // yes, and then his own no
  await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
  await page.route('**' + TICKET, (r) => r.abort('internetdisconnected'));
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click();
  await expect.poll(() => keptCount(page)).toBe(1);
  const panel = page.locator('[data-host-screen="queued"] button').first();
  if (await panel.isVisible()) await panel.click();
  await page.locator('[data-action="back"]:visible').first().click();
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect.poll(() => keptCount(page)).toBe(2);
  await page.close();

  const p2 = await context.newPage(), answers: [number, boolean][] = [];
  await p2.clock.setFixedTime(Date.now() - 86_400_000);
  p2.on('response', (r) => { if (new URL(r.url()).pathname === TICKET && r.request().method() === 'POST') answers.push([r.status(), Boolean((r.request().postDataJSON() ?? {}).notHim)]); });
  await Promise.all([p2.waitForResponse((r) => r.url().endsWith('/api/me')), p2.goto('/?screen=home')]);
  await expect.poll(() => answers, { timeout: 20_000 }).toEqual([[403, false], [403, false], [200, true]]);
  await expect(p2.locator('body')).toContainText('A yes you gave on this phone was not taken, so that choice is still off.');
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0);
});
