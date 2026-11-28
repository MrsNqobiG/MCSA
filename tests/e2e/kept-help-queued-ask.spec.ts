import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { NUMBERS } from './lines';

/**
 * Q1 / L324 (supervisor finding, 28 Nov; operator 28 Nov: "Take him to help"). With Crisis features ON he taps "I'm not
 * safe" with no signal: his request is kept on the phone. Before signal returns, the switch goes OFF on the server (he
 * turned it off on another phone). When the app next opens, the queue sends the kept request; the server answers 403
 * consent_required. That answer was taken as final and the request was DELETED with nothing said. Now, as in the app
 * (L133), he is taken to the help screen: the numbers first, then the question under them. Yes sends it as his.
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const SHOT = process.env.MCSA_SHOTS ?? 'C:\\Users\\nqobi\\Projects\\mcsa-shots';

const keptCount = (page: Page) => page.evaluate(async () => {
  if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
  return new Promise<number>((resolve) => {
    const r = indexedDB.open('mcsa-queue');
    r.onsuccess = () => { try { const g = r.result.transaction('items').objectStore('items').count(); g.onsuccess = () => { resolve(g.result); r.result.close(); }; } catch { resolve(0); } };
    r.onerror = () => resolve(0);
  });
});

test('his kept help request refused for consent at the flush: he is taken to help, numbers first, and asked — never a silent delete', async ({ page, context }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'qa_' + Math.random().toString(36).slice(2, 10);
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(status).toBe(200); // Crisis features ON

  // no signal for the help request: it is kept on the phone
  await page.route('**' + TICKET, (r) => r.abort('internetdisconnected'));
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone, not sent yet');
  expect(await keptCount(page)).toBe(1);
  // the switch goes OFF on the server (another phone); this phone still believes it is on
  const off = await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status);
  expect(off).toBe(200);
  await page.close(); // the in-app attempts die with the page: only the kept copy is left

  const p2 = await context.newPage();
  await p2.setViewportSize({ width: 375, height: 812 });
  await p2.emulateMedia({ colorScheme: 'light' });
  const refused = p2.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && 'queuedBy' in (r.request().postDataJSON() ?? {}));
  await p2.goto('/?screen=home');
  const res = await refused;
  expect(res.status()).toBe(403);
  expect((await res.json()).reason).toBe('consent_required');

  // taken to help: the numbers first, the question under them
  const ask = p2.locator('[data-host="ask-now"]');
  await expect(ask).toBeVisible();
  await expect(p2.locator(NUMBERS).first()).toBeVisible();
  const [numY, askY] = await Promise.all([p2.locator(NUMBERS).first().boundingBox(), ask.boundingBox()]);
  expect(numY!.y).toBeLessThan(askY!.y);
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0); // the refused copy is gone: the question replaces it
  if (fs.existsSync(SHOT)) { // the operator's live board: the question as he sees it, under the numbers (the app scrolls inside its own frame)
    await ask.scrollIntoViewIfNeeded();
    await p2.screenshot({ path: `${SHOT}\\L324-help-ask-after.png` });
  }

  // Yes: this one request goes as his
  const sent = p2.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.request().postDataJSON()?.askedNow === true);
  await ask.locator('[data-action="askNowYes"]').click();
  expect((await sent).status()).toBe(200);
  await expect(p2.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team');
});
