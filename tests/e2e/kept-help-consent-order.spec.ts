import { test, expect, type BrowserContext, type Page } from '@playwright/test';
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

/** kept on the phone with no signal: his yes to Crisis features, and his request for a person that leans on it. Before that he had said yes and then no */
async function bothKept(page: Page) {
  const handle = await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  const say = () => { const done = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST'); return Promise.all([done, page.locator(SWITCH).nth(CRISIS_FEATURES).click()]); };
  await say(); await say();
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
  return handle;
}
type Sent = { clientRef: string; notHim?: boolean; askedNow?: boolean; yesSeconds?: number; attemptedSeconds?: number; ageUnknown?: boolean };
/** the app is opened again, with the phone's clock moved by so many days */
async function opened(context: BrowserContext, days: number, before?: (p: Page) => Promise<unknown>) {
  const p = await context.newPage(), answers: [number, Sent][] = [];
  await p.clock.setFixedTime(Date.now() + days * 86_400_000); await before?.(p);
  p.on('response', (r) => { if (new URL(r.url()).pathname === TICKET && r.request().method() === 'POST') answers.push([r.status(), r.request().postDataJSON() ?? {}]); });
  await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=home')]);
  return { p, answers };
}
const QUESTION = '[data-host="ask-now"]';

// L948: the clock is put back, or far ahead, while both wait. Nobody can say if his yes came before or after his own "no", so it does not count. A request kept from
// before never goes by itself without his name (operator, 19 Oct): the numbers come up and he is asked. It stays on the phone until he has answered.
for (const [clock, days] of [['put back', -1], ['far ahead', 400]] as const) test(`his yes is not taken, the clock was ${clock}: he is asked about his request, and his Yes sends that very one, as his`, async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, days);
  await expect(p.locator(QUESTION)).toContainText('It is still on this phone and has not been sent.', { timeout: 20_000 });
  await expect(p.locator('a[href^="tel:"]').first()).toBeVisible(); expect(await keptCount(p)).toBe(1);
  expect(answers.map(([s]) => s)).toEqual([403, 403]);
  await p.locator('[data-action="askNowYes"]').click();
  await expect(p.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.');
  expect(answers[2][0]).toBe(200); expect(answers[2][1]).toMatchObject({ clientRef: answers[0][1].clientRef, askedNow: true, yesSeconds: 0 });
  await expect.poll(() => keptCount(p), { timeout: 10_000 }).toBe(0);
});
test('he is asked and closes the app without answering: it is still there, and he is asked again; "No" takes it off the phone', async ({ context, page }) => {
  await bothKept(page);
  const one = await opened(context, -1); await expect(one.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); await one.p.close();
  const two = await opened(context, -1); await expect(two.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); expect(await keptCount(two.p)).toBe(1);
  await two.p.locator('[data-action="askNowNo"]').click(); await expect.poll(() => keptCount(two.p)).toBe(0); await expect(two.p.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(two.answers.every(([s]) => s === 403)).toBe(true);
});
test('he says yes and the signal goes at that moment: it stays on the phone with his yes in it, and goes at the next open without asking again', async ({ context, page }) => {
  await bothKept(page);
  const one = await opened(context, -1); await expect(one.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await one.p.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await one.p.locator('[data-action="askNowYes"]').click();
  await expect(one.p.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone'); await one.p.close();
  const two = await opened(context, -1); await expect.poll(() => two.answers.map(([s, b]) => [s, b.askedNow]), { timeout: 20_000 }).toEqual([[200, true]]);
  await expect.poll(() => keptCount(two.p)).toBe(0); await expect(two.p.locator(QUESTION)).toHaveCount(0);
});
test('it is not his phone: "Yes, but I\'m not …" sends the same request without a name', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, -1); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await p.locator('[data-action="askNowNotHim"]').click(); await expect(p.locator('[data-host="ticket-status"]')).toContainText('without your name');
  expect(answers[2][1]).toMatchObject({ clientRef: answers[0][1].clientRef, notHim: true }); expect(answers[2][1].askedNow).toBeFalsy(); await expect.poll(() => keptCount(p)).toBe(0);
});
