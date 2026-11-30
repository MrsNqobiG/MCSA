import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { NUMBERS } from './lines';
import pg from 'pg';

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

/** Signed up with Crisis features ON; "I'm not safe" with no signal keeps the request; then the switch goes OFF on the
 * server (another phone) while this phone still believes it is on. Returns the time of his tap. */
async function keptWithSwitchOff(page: Page): Promise<number> { return (await keptWithSwitchOffH(page)).tappedAt; }
async function keptWithSwitchOffH(page: Page): Promise<{ tappedAt: number; handle: string }> {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'qa_' + Math.random().toString(36).slice(2, 10);
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(status).toBe(200); // Crisis features ON
  await page.route('**' + TICKET, (r) => r.abort('internetdisconnected'));
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  const tappedAt = Date.now();
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone, not sent yet');
  expect(await keptCount(page)).toBe(1);
  const off = await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status);
  expect(off).toBe(200);
  await page.close(); // the in-app attempts die with the page: only the kept copy is left
  return { tappedAt, handle };
}
/** Every help-request POST the page makes, with what it sent. */
function ticketPosts(page: Page) {
  const posts: { body: Record<string, unknown>; status: number }[] = [];
  page.on('response', (r) => {
    if (new URL(r.url()).pathname !== TICKET || r.request().method() !== 'POST') return;
    posts.push({ body: r.request().postDataJSON() ?? {}, status: r.status() });
  });
  return posts;
}
const NOT_SENT_ASK = 'Your saved request for help was not sent: Crisis features is switched off.';

test('his kept help request refused for consent at the flush: taken to help, numbers first, told it was not sent, asked; the copy stays until he answers, even across a closed page', async ({ page, context }) => {
  test.setTimeout(180_000);
  const tappedAt = await keptWithSwitchOff(page);

  const p2 = await context.newPage();
  await p2.setViewportSize({ width: 375, height: 812 });
  await p2.emulateMedia({ colorScheme: 'light' });
  const posts2 = ticketPosts(p2);
  await p2.goto('/?screen=home');
  await expect.poll(() => posts2.length, { timeout: 20_000 }).toBeGreaterThan(0);
  expect(posts2[0].status).toBe(403);

  // taken to help: the numbers first, then the line saying it was not sent, then the question
  const ask = p2.locator('[data-host="ask-now"]');
  await expect(ask).toBeVisible();
  await expect(p2.locator('[data-host="ticket-status"]')).toContainText(NOT_SENT_ASK);
  const [numY, askY] = await Promise.all([p2.locator(NUMBERS).first().boundingBox(), ask.boundingBox()]);
  expect(numY!.y).toBeLessThan(askY!.y);
  // the copy is NOT deleted before he answers: a page that dies now loses nothing
  await p2.waitForTimeout(1500);
  expect(await keptCount(p2)).toBe(1);
  if (fs.existsSync(SHOT)) { // the operator's live board: the question as he sees it, under the numbers
    await ask.scrollIntoViewIfNeeded();
    await p2.screenshot({ path: `${SHOT}\L324-help-ask-after.png` });
  }
  await p2.close(); // he locks the phone; the page is discarded before he answers

  // the next open: asked again, and the waiting copy is never sent again on its own
  const p3 = await context.newPage();
  const posts3 = ticketPosts(p3);
  await p3.goto('/?screen=home');
  await expect(p3.locator('[data-host="ask-now"]')).toBeVisible({ timeout: 20_000 });
  expect(posts3.filter((x) => 'queuedBy' in x.body)).toHaveLength(0);
  expect(await keptCount(p3)).toBe(1);

  // Yes: this one request goes as his, and says how long he has waited since his first tap
  const sent = p3.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.request().postDataJSON()?.askedNow === true);
  // at least 5 s since his first tap, on any machine (a fast one answered in 2 s: the old ">= 3" then failed, 29 Nov), so
  // a wait counted from the Yes (about 0) can never pass for the wait since the tap
  await p3.waitForTimeout(Math.max(0, 5000 - (Date.now() - tappedAt)));
  const before = Math.floor((Date.now() - tappedAt) / 1000);
  await p3.locator('[data-action="askNowYes"]').click();
  const res = await sent;
  expect(res.status()).toBe(200);
  const after = Math.ceil((Date.now() - tappedAt) / 1000);
  const said = Number(res.request().postDataJSON().attemptedSeconds);
  expect(said, 'his wait since the first tap reaches the on-call person').toBeGreaterThanOrEqual(before - 2);
  expect(said).toBeLessThanOrEqual(after + 2);
  await expect(p3.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team');
  await expect.poll(() => keptCount(p3), { timeout: 10_000 }).toBe(0);
});

test('No to the question: nothing is sent, the waiting copy goes, the line still says it was not sent, and he is not asked again', async ({ page, context }) => {
  test.setTimeout(120_000);
  await keptWithSwitchOff(page);
  const p2 = await context.newPage();
  const posts = ticketPosts(p2);
  await p2.goto('/?screen=home');
  await expect(p2.locator('[data-host="ask-now"]')).toBeVisible({ timeout: 20_000 });
  await p2.locator('[data-action="askNowNo"]').click();
  await expect(p2.locator('[data-host="ask-now"]')).toHaveCount(0);
  await expect(p2.locator('[data-host="ticket-status"]')).toContainText(NOT_SENT_ASK);
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0);
  expect(posts.filter((x) => x.body.askedNow === true)).toHaveLength(0);
  await p2.close();
  const p3 = await context.newPage();
  const me = p3.waitForResponse((r) => r.url().endsWith('/api/me')); // listening BEFORE the open (Firefox answered first, 29 Nov)
  await p3.goto('/?screen=home');
  await me;
  await p3.waitForTimeout(3000);
  await expect(p3.locator('[data-host="ask-now"]')).toHaveCount(0);
});


/**
 * L324 gate (30 Nov). Three behaviours the first gate found wrong or unproven, through the real app and server:
 *  1. his single-use consent is stamped when he said YES, never at his first tap (a POPIA record must be true);
 *  2. if the server says his switch is ON again by the next open, he is not asked and the kept copy goes as an ordinary
 *     request, and his switch on the phone is not overwritten;
 *  3. a kept request refused for another reason shows the operator-approved line (b), never a blank line.
 */
const owner = () => new pg.Client({ connectionString: process.env.PG_URL_OWNER });

test('his Yes is stamped when he said it, not at his first tap (POPIA consent record)', async ({ page, context }) => {
  test.setTimeout(180_000);
  expect(process.env.PG_URL_OWNER, 'the consent record can be read (scripts/dev/e2e.sh or CI)').toBeTruthy();
  const { tappedAt, handle } = await keptWithSwitchOffH(page);
  const p2 = await context.newPage();
  await p2.goto('/?screen=home');
  await expect(p2.locator('[data-host="ask-now"]')).toBeVisible({ timeout: 20_000 });
  await p2.waitForTimeout(Math.max(0, 6000 - (Date.now() - tappedAt))); // a clear gap between the first tap and the Yes
  const yesAt = Date.now();
  const sent = p2.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.request().postDataJSON()?.askedNow === true);
  await p2.locator('[data-action="askNowYes"]').click();
  const res = await sent;
  expect(res.status()).toBe(200);
  expect(Number(res.request().postDataJSON().answeredSeconds), 'answered seconds are counted from the Yes').toBeLessThan(5);
  const db = owner(); await db.connect();
  try {
    const row = (await db.query(`SELECT r.captured_at FROM operational.consent_records r JOIN operational.accounts a ON a.id = r.account_id WHERE a.handle = $1 AND r.purpose = 'crisis_request_once'`, [handle])).rows[0];
    expect(row, 'the single-use consent was recorded').toBeTruthy();
    expect(new Date(row.captured_at).getTime(), 'not before he said Yes').toBeGreaterThanOrEqual(yesAt - 2000);
  } finally { await db.end(); }
});

test('switch back ON by the next open: not asked, the kept copy goes as an ordinary request, the switch stays on', async ({ page, context }) => {
  test.setTimeout(180_000);
  await keptWithSwitchOff(page);
  const p2 = await context.newPage();
  await p2.goto('/?screen=home');
  await expect(p2.locator('[data-host="ask-now"]')).toBeVisible({ timeout: 20_000 });
  await p2.close(); // he leaves without answering: the copy waits
  // he turns Crisis features back on (another phone, or the privacy centre)
  const p3 = await context.newPage();
  await p3.goto('/help');
  expect(await p3.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  const posts = ticketPosts(p3);
  await p3.goto('/?screen=home');
  await expect.poll(() => posts.filter((x) => 'queuedBy' in x.body).length, { timeout: 20_000 }).toBeGreaterThan(0);
  const q = posts.filter((x) => 'queuedBy' in x.body)[0];
  expect([q.status, q.body.askedNow]).toEqual([200, undefined]);
  await expect.poll(() => keptCount(p3), { timeout: 10_000 }).toBe(0);
  await expect(p3.locator('[data-host="ask-now"]')).toHaveCount(0);
  expect(await p3.evaluate(async () => (await (await fetch('/api/me')).json()).consents?.crisis_features ?? null)).toBe(true); // askNow, the only thing that overwrites the phone's switch, never ran (not asked, above)
});

test("a kept request refused for another reason: the operator's line (b), never a blank line", async ({ page, context }) => {
  test.setTimeout(180_000);
  await keptWithSwitchOff(page);
  const p2 = await context.newPage();
  await p2.route('**' + TICKET, (r) => r.request().method() === 'POST' ? r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ ok: false, helpUrl: '/help' }) }) : r.continue());
  await p2.goto('/?screen=help');
  await expect(p2.locator('[data-host="ticket-status"]')).toContainText('Your saved request for help was not sent. The numbers above work now.', { timeout: 20_000 });
  await expect(p2.locator('[data-host="ask-now"]')).toHaveCount(0);
  await expect(p2.locator(NUMBERS).first()).toBeVisible();
});
