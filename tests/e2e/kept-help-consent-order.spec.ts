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
/** he refused nothing: his switch was off when it was sent. The operator's words (28 Nov, approved as written) */
const OLD_ONE = 'Your saved request for help was not sent: Crisis features is switched off.';
/** F338: a request that has not gone gets one more try before a log-out; then the log-out is his own choice */
const allTheSame = (p: Page) => p.getByRole('button', { name: 'Log out: my request will not be sent' }).click({ timeout: 20_000 });
const QUESTION = '[data-host="ask-now"]', OLDER = '[data-host="older-request"]';

// L948: the clock is put back, or far ahead, while both wait. Nobody can say if his yes came before or after his own "no", so it does not count. A request kept from
// before is never sent without his name (operator, 23 Dec). Where his yes is missing he is taken to the numbers, and asked there (operator, 28 Nov: "Take him to help"). It stays on the phone until he has answered.
for (const [clock, days] of [['put back', -1], ['far ahead', 400]] as const) test(`his yes is not taken, the clock was ${clock}: he is asked about his request, and his Yes sends that very one, as his`, async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, days);
  await expect(p.locator(QUESTION)).toContainText('Your saved request for help was not sent: Crisis features is switched off.', { timeout: 20_000 });
  await expect(p.locator('a[href^="tel:"]').first()).toBeVisible(); expect(await keptCount(p)).toBe(1);
  expect(answers.map(([s]) => s)).toEqual([403, 403]);
  await p.locator('[data-action="askNowYes"]').click();
  await expect(p.locator(OLDER)).toContainText('has reached the on-call team.'); await expect(p.locator('[data-host="ticket-status"]'), 'nothing was pressed now').toHaveText('');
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
/** gate 19 (5, 16, 19): the phone's store gives no answer while the app starts, and works a moment later. Signal is there all along, and nothing is pressed */
const slowStore = (p: Page) => p.addInitScript(() => { const open = indexedDB.open.bind(indexedDB), g = globalThis as unknown as { hold: IDBFactory }; g.hold = indexedDB; indexedDB.open = (n: string, v?: number) => (n.startsWith('mcsa-queue') && performance.now() < 6000 ? ({} as IDBOpenDBRequest) : v ? open(n, v) : open(n)); });
test('the phone\'s store did not answer when the app opened: his kept request is looked for again by itself, and he is asked about it', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await opened(context, -1, slowStore);
  await p.waitForTimeout(4000); expect(answers, 'nothing could be read yet').toEqual([]); await expect(p.locator('body')).not.toContainText(/saved request/i);
  await expect(p.locator(QUESTION)).toBeVisible({ timeout: 30_000 }); expect(await keptCount(p)).toBe(1); await p.locator('[data-action="askNowNo"]').click(); await expect.poll(() => keptCount(p)).toBe(0);
});
test('MCSA refuses the one kept from before for another reason: he is taken to the numbers and reads so in the operator\'s words (28 Nov), and it is gone from the phone', async ({ context, page }) => {
  await bothKept(page); const { p } = await opened(context, -1, (x) => x.route('**' + TICKET, (r) => r.fulfill({ status: 400, json: { ok: false, helpUrl: '/help' } })));
  await expect(p.locator('.phone[data-screen="help"]')).toBeVisible({ timeout: 20_000 }); await expect(p.locator('.phone')).toContainText('Your saved request for help was not sent. The numbers above work now.'); await expect(p.locator('.phone'), 'not because of a switch').not.toContainText('switched off'); await expect(p.locator('a[href^="tel:"]').first()).toBeVisible(); expect(await keptCount(p)).toBe(0);
});
/** the names of all that this phone holds of the one kept request, read with the phone's own key */
const copyKeys = (p: Page) => p.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), get = <T,>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); });
  const k = await get(db.transaction('keys').objectStore('keys').get('k')), [it] = await get(db.transaction('items').objectStore('items').getAll()); db.close(); if (!it) return [[], []]; // read while the copy was being swapped for the marked one
  const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); return [Object.keys(m).sort(), Object.keys(m.body).sort()];
});
test('he presses again, and then says that it is not him: the copy holds when, and what he answered, and nothing else', async ({ page }) => {
  await join(page); expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200); await page.goto('/?screen=crisis'); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); const press = async () => { await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText(/not sent yet|We can't tell yet/, { timeout: 20_000 }); };
  await expect(page.locator('html[data-ready]')).toBeAttached(); await page.waitForTimeout(1500); await press(); await page.locator('[data-action="back"]:visible').first().click(); await press();
  const base = ['clientRef', 'consented', 'hint', 'source', 'tappedAt']; await expect.poll(async () => (await copyKeys(page))[1]).toEqual([...base.slice(0, 3), 'nextRef', 'pressedAt', ...base.slice(3)]);
  await page.locator('[data-action="notHim"]').first().click(); await expect.poll(async () => (await copyKeys(page))[1]).toEqual(expect.arrayContaining(['notHim', 'pressedAt'])); await page.waitForTimeout(500); const held = (await copyKeys(page))[1]; expect(held).toContain('notHim'); for (const k of held) expect([...base, 'nextRef', 'pressedAt', 'notHim', 'answeredAt']).toContain(k);
});
test('he says yes and the signal goes at that moment: it stays on the phone with his yes in it, and goes at the next open without asking again', async ({ context, page }) => {
  await bothKept(page);
  const one = await opened(context, -1); await expect(one.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await one.p.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await one.p.locator('[data-action="askNowYes"]').click();
  await expect(one.p.locator(OLDER)).toContainText('We are still trying'); expect(await keptCount(one.p)).toBe(1);
  // all that this phone holds of it (docs/gate0/05-device-storage-policy.md lists it): none of his words, and nothing else
  expect(await copyKeys(one.p)).toEqual([['body', 'owner', 'path', 'queuedAt'], ['askedNow', 'clientRef', 'consented', 'hint', 'source', 'tappedAt', 'wordingVersion', 'yesAt']]); await one.p.close();
  const two = await opened(context, -1); await expect.poll(() => two.answers.map(([s, b]) => [s, b.askedNow]), { timeout: 20_000 }).toEqual([[200, true]]);
  await expect.poll(() => keptCount(two.p)).toBe(0); await expect(two.p.locator(QUESTION)).toHaveCount(0);
});
test('it is not his phone: "Yes, but I\'m not …" asks for a person now, without a name; what the other man left stays for him', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, -1); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await p.locator('[data-action="askNowNotHim"]').click(); await expect(p.locator('[data-host="ticket-status"]')).toContainText('without your name');
  expect(answers[2][1]).toMatchObject({ notHim: true, attemptedSeconds: 0 }); expect(answers[2][1].clientRef).not.toBe(answers[0][1].clientRef); expect(answers[2][1].askedNow).toBeFalsy();
  await expect.poll(() => keptCount(p)).toBe(1); await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(500); expect(answers, 'and the old one is not tried, nor asked about again now').toHaveLength(3); await expect(p.locator(QUESTION)).toHaveCount(0);
});

/** away from the numbers without answering, then "I'm not safe right now" on the page behind "Talk to someone" */
async function notSafeAgain(p: Page) {
  await p.locator('[data-action="back"]:visible').first().click(); const read = p.locator('[data-host-screen="queued"] button.primary'); if (await read.isVisible()) await read.click();
  await p.locator('[data-action="goComposer"]').click(); await p.locator('textarea').first().fill('I want to kill myself'); await p.locator('[data-action="goCrisis"]').click(); await p.locator('[data-action="crisisNotSafe"]').click();
}
// He is asked about the old one, does not answer, and later presses again by way of the crisis page: that is a new request for a person, made now
for (const [way, says] of [['askNowYes', 'Sent to the on-call team.'], ['askNowNotHim', 'without your name'], ['askNowNo', '']] as const) test(`a new press while an old one waits for his answer: ${way} is about the new one, and the old one stays for the next time`, async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, -1); await expect(p.locator(QUESTION)).toContainText(OLD_ONE, { timeout: 20_000 }); const old = answers[0][1].clientRef;
  await notSafeAgain(p); await expect(p.locator(QUESTION)).toBeVisible(); await expect(p.locator(QUESTION)).not.toContainText(OLD_ONE);
  await p.locator(`[data-action="${way}"]`).click();
  if (says) { await expect(p.locator('[data-host="ticket-status"]')).toContainText(says); expect(answers).toHaveLength(3); expect(answers[2]).toEqual([200, expect.objectContaining({ attemptedSeconds: 0 })]); expect(answers[2][1].clientRef).not.toBe(old); }
  await p.waitForTimeout(500); expect(await keptCount(p), 'the old one is not deleted').toBe(1); expect(answers.filter(([, b]) => b.clientRef === old), 'nor sent').toHaveLength(2);
  await p.close(); const two = await opened(context, -1); await expect(two.p.locator(QUESTION)).toContainText(OLD_ONE, { timeout: 20_000 });
});
test('he turns Crisis features on instead of answering: the old request goes as his, with no question left', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, -1); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); const old = answers[0][1].clientRef;
  await p.locator('[data-action="back"]:visible').first().click();
  const panel = p.locator('[data-host-screen="queued"] button').first(); if (await panel.isVisible()) await panel.click();
  await p.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await p.locator('[data-action="goSettings"]:visible').first().click(); await p.locator('[data-action="goPrivacy"]:visible').first().click();
  await p.locator(SWITCH).nth(CRISIS_FEATURES).click();
  await expect.poll(() => answers.filter(([s, b]) => s === 200 && b.clientRef === old).length, { timeout: 15_000 }).toBe(1); await expect.poll(() => keptCount(p)).toBe(0);
});
test('two old ones: he is asked about them one after the other, and each answer is about its own', async ({ context, page }) => {
  await bothKept(page);
  // a second one from the same visit's phone, put beside the first by the app itself
  const { p, answers } = await opened(context, -1); await expect(p.locator(QUESTION)).toContainText(OLD_ONE, { timeout: 20_000 }); const old = answers[0][1].clientRef;
  await p.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await saysNoSignal(p);
  await notSafeAgain(p); await p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => keptCount(p)).toBe(2); await p.close();
  const two = await opened(context, -1, (x) => x.route('**' + TICKET, async (r) => { const b = r.request().postDataJSON(); await (b.askedNow && !('yesSeconds' in b) ? r.fulfill({ status: 403, json: { ok: false, reason: 'consent_required' } }) : r.continue()); }));
  await expect(two.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); expect(await keptCount(two.p)).toBe(2);
  await two.p.locator('[data-action="askNowNo"]').click(); await expect.poll(() => keptCount(two.p)).toBe(1); await expect(two.p.locator(QUESTION)).toHaveCount(0);
  await two.p.evaluate(() => dispatchEvent(new Event('online'))); await expect(two.p.locator(QUESTION)).toBeVisible();
  await two.p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => two.answers.filter(([s]) => s === 200).length).toBe(1); await expect.poll(() => keptCount(two.p)).toBe(0);
  expect(new Set(two.answers.map(([, b]) => b.clientRef)).size).toBe(2); expect(two.answers.some(([, b]) => b.clientRef === old)).toBe(true);
});
test('his sign-in has ended by the time MCSA can be asked, moments after he pressed: that press goes by itself, without his name, and with no yes put on it', async ({ context, page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(500); await page.close();
  const p = await context.newPage(), sent: Sent[] = []; p.on('request', (r) => { if (new URL(r.url()).pathname === TICKET && r.method() === 'POST') sent.push(r.postDataJSON()); });
  await p.route('**/api/me', (r) => r.abort('internetdisconnected')); await saysNoSignal(p); await p.goto('/?screen=home');
  await p.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await p.locator('[data-host="help-not-safe"] button').click(); await expect(p.locator(QUESTION)).toContainText('They will see that it came from you');
  await context.clearCookies({ name: 'mcsa_session' }); await p.unroute('**/api/me'); await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); dispatchEvent(new Event('online')); });
  await expect(p.locator('[data-host="ticket-status"]')).toContainText('without your name', { timeout: 20_000 }); await expect(p.locator(QUESTION)).toHaveCount(0); expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ notHim: true }); expect(sent[0].askedNow).toBeFalsy(); // later than 30 seconds he is asked: press-while-checking.spec.ts
});
/** MCSA has not taken his yes for the switch, whatever the time was: the request alone is left, with its real age */
const yesNotCounted = (p: Page) => p.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.fulfill({ json: { ok: true, consents: { crisis_features: false } } }) : r.continue()));
test('he says yes to one from two days ago: it goes, and he reads that it has, and how old it was', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); await p.locator('[data-action="askNowYes"]').click();
  await expect(p.locator(OLDER)).toContainText('Your request for help from 2 days ago has reached the on-call team.'); await expect(p.locator('[data-host="help-not-safe"] button'), 'he can still ask for now').toBeVisible(); expect(answers.at(-1)).toEqual([200, expect.objectContaining({ queuedBy: expect.any(String), askedNow: true, wordingVersion: expect.stringMatching(/^[0-9a-f]{16}$/) })]);
});
test('his sign-in has ended when he says yes to an old one: it is never sent without his name, he reads that, and it stays for him', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); await context.clearCookies({ name: 'mcsa_session' });
  await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('goes only if you sign in here before anyone else does'); await expect(p.locator('body'), 'an earlier try may have arrived').not.toContainText('Not sent');
  await p.waitForTimeout(700); expect(await keptCount(p)).toBe(1); expect(answers.at(-1)![0]).toBe(401); expect(answers.some(([s]) => s === 200)).toBe(false);
  await p.locator('[data-action="back"]:visible').first().click(); await expect(p.locator('[data-host-screen="queued"]')).toContainText('goes only if you sign in here before anyone else does');
});
test('he presses for now while the one he said yes to is still being tried: two requests, and both arrive', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); const old = answers[0][1].clientRef; let down = true;
  await p.route('**' + TICKET, (r) => (down ? r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } }) : r.continue())); await p.locator('[data-action="askNowYes"]').click();
  await expect(p.locator(OLDER)).toContainText('We are still trying to send a request for a person from this phone.'); await expect(p.locator(OLDER)).toContainText('call a number now');
  await p.locator('[data-action="back"]:visible').first().click(); const panel = p.locator('[data-host-screen="queued"]'); await expect(panel).toContainText('We are still trying'); await expect(panel.locator('button')).toHaveText(['See the help numbers', 'Close']); await panel.locator('button.primary').click(); down = false;
  await p.locator('[data-host="help-not-safe"] button').click(); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.');
  await expect.poll(() => new Set(answers.filter(([s]) => s === 200).map(([, b]) => b.clientRef)).size, { timeout: 15_000 }).toBe(2); expect(answers.some(([s, b]) => s === 200 && b.clientRef === old && b.askedNow)).toBe(true);
  await expect.poll(() => keptCount(p)).toBe(0); await expect(p.locator(OLDER), 'each has its own line').toContainText('Your request for help from 2 days ago has reached the on-call team.');
});
test('asked about an old one, he can still press for now: the button is there beside the question', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toContainText(OLD_ONE, { timeout: 20_000 });
  await expect(p.locator(QUESTION)).toHaveAttribute('aria-describedby', 'ask-now-why'); await expect(p.locator(`${QUESTION} [role="alert"]`)).toContainText(OLD_ONE);
  await p.locator('[data-host="help-not-safe"] button').click(); await expect(p.locator(QUESTION)).not.toContainText(OLD_ONE); await expect(p.locator('[data-host="help-not-safe"]')).toHaveCount(0);
  await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.'); expect(answers.at(-1)![1]).toMatchObject({ attemptedSeconds: 0 }); expect(await keptCount(p)).toBe(1);
});
test('he turns Crisis features on, and the first try after it fails: this page tries again by itself, and he reads that it went', async ({ context, page }) => {
  await bothKept(page);
  const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); const old = answers[0][1].clientRef; await p.unroute('**/api/consent');
  await p.locator('[data-action="back"]:visible').first().click(); const panel = p.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button').first().click();
  await p.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await p.locator('[data-action="goSettings"]:visible').first().click(); await p.locator('[data-action="goPrivacy"]:visible').first().click();
  let n = 0; await p.route('**' + TICKET, (r) => (n++ ? r.continue() : r.fulfill({ status: 500, json: { ok: false, reason: 'error' } }))); await p.locator(SWITCH).nth(CRISIS_FEATURES).click();
  await expect(panel).toContainText("We are still trying to send a request for a person from this phone. Don't wait for it: call a number now."); await expect(panel.locator('h1'), 'a 500 may have come after it was stored, so never "not sent"').toHaveText('No answer yet'); await expect(panel.locator('button')).toHaveText(['See the help numbers', 'Close']);
  await expect(panel).toContainText('Your request for help from 2 days ago has reached the on-call team.', { timeout: 15_000 }); expect(answers.at(-1)).toEqual([200, expect.objectContaining({ clientRef: old, queuedBy: expect.any(String) })]); await expect.poll(() => keptCount(p)).toBe(0);
});
test('the phone keeps nothing, he is asked, and turns Crisis features on instead: the request he made here still goes, as his', async ({ page }) => {
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a as [unknown]); }; });
  await join(page); const sent: [number, Sent & { queuedBy?: string }][] = []; page.on('response', (r) => { if (new URL(r.url()).pathname === TICKET && r.request().method() === 'POST') sent.push([r.status(), r.request().postDataJSON()]); });
  const say = (granted: boolean) => page.evaluate(async (g) => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: g }) }); }, granted);
  await say(true); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await say(false);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(QUESTION)).toBeVisible(); expect(sent.map(([s]) => s)).toEqual([403]);
  await page.locator('[data-action="back"]:visible').first().click(); const panel = page.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button', { hasText: 'Close' }).click();
  await page.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await page.locator('[data-action="goSettings"]:visible').first().click(); await page.locator('[data-action="goPrivacy"]:visible').first().click();
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await expect.poll(() => sent.filter(([s]) => s === 200).length, { timeout: 15_000 }).toBe(1);
  expect(sent.at(-1)![1]).toMatchObject({ clientRef: sent[0][1].clientRef, queuedBy: expect.any(String) }); await expect(panel).toContainText('Your request for help'); await expect(panel).toContainText('has reached the on-call team.'); await expect(panel).not.toContainText('without your name');
});

/** the phone reads its queue, and can neither add to it nor change it */
const full = (p: Page) => p.addInitScript(() => { for (const m of ['add', 'put'] as const) { const real = IDBObjectStore.prototype[m]; IDBObjectStore.prototype[m] = function (this: IDBObjectStore, ...a: [unknown]) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a); } as never; } });
const asked = async (context: BrowserContext, before?: (p: Page) => Promise<unknown>) => { const o = await opened(context, 2, async (p) => { await yesNotCounted(p); await before?.(p); }); await expect(o.p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); return { ...o, old: o.answers[0][1].clientRef }; };
test('the phone is full, so his yes cannot be written into the kept copy: it goes with his yes all the same, once asked', async ({ context, page }) => {
  await bothKept(page); const { p, answers, old } = await asked(context, full); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('from 2 days ago has reached the on-call team.'); await expect(p.locator(QUESTION)).toHaveCount(0);
  expect(answers.filter(([s, b]) => s === 200 && b.clientRef === old && b.askedNow)).toHaveLength(1); expect(answers.filter(([, b]) => b.askedNow).every(([s]) => s === 200), 'never sent without the yes he gave').toBe(true);
});
test('another tab sends the old request he said yes to here: this page stops saying it is on its way, and says that it cannot tell', async ({ context, page }) => {
  await bothKept(page); const { p } = await asked(context); await p.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying');
  await expect.poll(() => keptCount(p)).toBe(1); const other = await opened(context, 2); await expect.poll(() => other.answers.some(([s]) => s === 200), { timeout: 20_000 }).toBe(true); await expect.poll(() => keptCount(p)).toBe(0);
  await expect(p.locator(OLDER)).toContainText("We can't tell if an earlier request for a person made on this phone was sent, and that one is not being tried any more. Please use a number now.", { timeout: 60_000 });
  await p.locator('[data-action="back"]:visible').first().click(); const panel = p.locator('[data-host-screen="queued"]'); await expect(panel.locator('h1')).toHaveText('Not sure'); await expect(panel).not.toContainText('still trying'); await expect(panel.locator('button.primary')).toHaveText('See the help numbers');
});
test('he logs out while an old request is still being tried: he is told before, and nothing of it goes after', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context, full); await p.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying');
  await p.route('**/api/auth/signout', (r) => r.abort()); // no answer: this page stays open, with the phone cleared
  await p.locator('[data-action="back"]:visible').first().click(); const panel = p.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button', { hasText: 'Close' }).click();
  await p.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await p.locator('[data-action="goSettings"]:visible').first().click(); await p.locator('[data-action="logOut"]:visible').first().click(); await expect(p.getByText('Your request for a person may not have gone yet. Please use a number now.')).toBeVisible();
  await p.locator('[data-action="logOutNow"]').click(); await allTheSame(p); await expect(p.getByRole('heading', { name: 'This phone is cleared' })).toBeVisible({ timeout: 20_000 }); const n = answers.length; await p.waitForTimeout(16_000); expect(answers).toHaveLength(n);
  await expect(p.getByText("We can't tell if an earlier request for a person made on this phone was sent, and that one is not being tried any more. Please use a number now.")).toBeVisible(); await expect(panel, 'one panel at a time').toHaveCount(0); await p.getByRole('button', { name: 'See the help numbers' }).click(); await expect(p.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(p.getByText('This phone is cleared')).toHaveCount(0);
  await p.locator('[data-action="back"]:visible').first().click(); await expect(p.getByRole('heading', { name: 'This phone is cleared' }), 'he is still signed in at MCSA, so that is said again after the numbers').toBeVisible();
});
test('he logs out in another tab: this page says that it stopped, and sends nothing more', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context); await p.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying');
  await p.evaluate(() => { localStorage.setItem('mcsa.left.mcsa-queue', '1'); dispatchEvent(new StorageEvent('storage', { key: 'mcsa.left.mcsa-queue', newValue: '1' })); });
  await expect(p.locator(OLDER)).toHaveText("You're logged out, so we stopped trying to send your earlier request for a person. Please use a number now."); await p.waitForTimeout(300); const n = answers.length; await p.waitForTimeout(16_000); expect(answers).toHaveLength(n);
});
test('his yes for the switch arrives by a round of the queue that began before he pressed: his new request still goes, by itself', async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]); let cut = true, go = () => {}, asks = 0; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/consent', async (r) => { if (r.request().method() !== 'POST') return r.continue(); if (cut) return r.abort('internetdisconnected'); asks++; await held; await r.continue(); });
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await expect.poll(() => keptCount(page)).toBe(1); const panel = page.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button').first().click();
  await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(4000); cut = false; // that try failed, with the one after it: the next is on a clock
  await expect.poll(() => asks, { timeout: 40_000, message: 'the timed try of the switch, with no "online" event' }).toBeGreaterThan(0);
  await page.locator('[data-action="back"]:visible').first().click(); await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(QUESTION)).toBeVisible(); go();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.', { timeout: 15_000 }); await expect(page.locator(QUESTION)).toHaveCount(0);
});

// The app stays open: his yes for the switch and his request both waited here, and signal comes back. The page's own try may be answered "not without your yes" before MCSA has that yes, or after.
for (const first of ['before', 'after'] as const) test(`the app stays open and signal comes back; "not without your yes" is heard ${first} his yes has gone: the request goes, and he is not left with a question`, async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  let cut = true, yesIn = () => {}; const yes = new Promise<void>((ok) => { yesIn = ok; }), status: number[] = [];
  await page.route('**/api/consent', async (r) => { if (r.request().method() !== 'POST') return r.continue(); if (cut) return r.abort('internetdisconnected'); if (first === 'before') await new Promise((ok) => setTimeout(ok, 700)); const a = await r.fetch(); await r.fulfill({ response: a }); yesIn(); });
  await page.route('**' + TICKET, async (r) => { if (cut) return r.abort('internetdisconnected'); const a = await r.fetch(); if (!('queuedBy' in r.request().postDataJSON()) && first === 'after') { await yes; await new Promise((ok) => setTimeout(ok, 200)); } status.push(a.status()); await r.fulfill({ response: a }).catch(() => {}); });
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await expect.poll(() => keptCount(page)).toBe(1); const panel = page.locator('[data-host-screen="queued"] button').first(); if (await panel.isVisible()) await panel.click();
  await page.locator('[data-action="back"]:visible').first().click(); await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect.poll(() => keptCount(page)).toBe(2);
  cut = false; await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.', { timeout: 15_000 }); await page.waitForTimeout(700); await expect(page.locator(QUESTION)).toHaveCount(0); expect(status).toContain(403); await expect.poll(() => keptCount(page)).toBe(0);
});
test('he has left the numbers when MCSA says it needs his yes: he is taken back to them, and asked there', async ({ page }) => {
  await join(page); const say = (granted: boolean) => page.evaluate(async (g) => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: g }) }); }, granted);
  await say(true); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await say(false);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**' + TICKET, async (r) => { await held; await r.continue(); });
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await page.locator('[data-action="back"]:visible').first().click(); await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  go(); await expect(page.locator(QUESTION)).toContainText('Send this to the on-call team?'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

// ---- the ninth review ----
test('MCSA refuses his request for want of a yes while that yes is on its way: it goes, and he is not asked', async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/consent', async (r) => { if (r.request().method() === 'POST') await held; await r.continue(); });
  const seen: number[] = []; page.on('response', (r) => { if (r.url().endsWith(TICKET) && r.request().method() === 'POST') seen.push(r.status()); });
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await page.locator('[data-action="back"]:visible').first().click(); await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await page.locator('[data-host="help-not-safe"] button').click(); await expect.poll(() => seen).toEqual([403]); go();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team.', { timeout: 15_000 }); await expect(page.locator(QUESTION)).toHaveCount(0); expect(seen.filter((s) => s === 200)).toHaveLength(1); await expect.poll(() => keptCount(page)).toBe(0);
});
test('the queue hears "not without your yes" to an old one just after MCSA took that yes: it goes all the same, once', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); await p.close();
  // opened again on the page with the switches: the ticket's refusal is held until his direct yes has been taken
  const q = await context.newPage(), old = answers[0][1].clientRef, sent: [number, string][] = []; await q.clock.setFixedTime(Date.now() + 2 * 86_400_000);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); let first = true;
  await q.route('**' + TICKET, async (r) => { if (!first) return r.continue(); first = false; const res = await r.fetch(); await held; await r.fulfill({ response: res }); });
  q.on('response', (r) => { if (r.url().endsWith(TICKET) && r.request().method() === 'POST') sent.push([r.status(), r.request().postDataJSON().clientRef]); });
  await Promise.all([q.waitForRequest((r) => r.url().endsWith(TICKET) && r.method() === 'POST'), q.goto('/?screen=privacy')]);
  await Promise.all([q.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST'), q.locator(SWITCH).nth(CRISIS_FEATURES).click()]); await q.waitForTimeout(300); go();
  await expect.poll(() => sent.filter(([s]) => s === 200), { timeout: 20_000 }).toEqual([[200, old]]); await q.waitForTimeout(500); await expect(q.locator(QUESTION)).toHaveCount(0); await expect.poll(() => keptCount(q)).toBe(0);
});
test('the phone\'s store opens but cannot be read any more: what he says yes to is sent from the page', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await opened(context, 2, yesNotCounted); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); const old = answers[0][1].clientRef;
  await p.evaluate(() => { const no = () => { throw new DOMException('broken', 'UnknownError'); }; IDBObjectStore.prototype.getAll = no as never; IDBObjectStore.prototype.get = no as never; IDBObjectStore.prototype.openCursor = no as never; });
  await p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => answers.filter(([s, b]) => s === 200 && b.clientRef === old && b.askedNow).length, { timeout: 20_000 }).toBeGreaterThan(0);
  await expect(p.locator(OLDER)).toContainText('has reached the on-call team.');
});
test('"No" about an old one says that it deletes it, and it does', async ({ context, page }) => {
  await bothKept(page); const { p } = await opened(context, 2, yesNotCounted); const no = p.locator('[data-action="askNowNo"]');
  await expect(no).toHaveText('No, delete it. Just the numbers', { timeout: 20_000 }); await p.locator('[data-host="help-not-safe"] button').click(); await expect(no, 'about a press of now nothing is deleted').toHaveText('No, just the numbers'); expect(await keptCount(p)).toBe(1);
});
test('two old ones reach MCSA: he reads of both, and another notice of that visit does not take their place', async ({ context, page }) => {
  await bothKept(page); const { p } = await opened(context, -1); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await p.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await saysNoSignal(p); await notSafeAgain(p); await p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => keptCount(p)).toBe(2); await p.close();
  let n = 0; const two = await opened(context, 2, (x) => x.route('**' + TICKET, (r) => r.fulfill({ json: { ok: true, notice: `Your request for help from ${++n + 1} days ago has reached the on-call team.` } })));
  const panel = two.p.locator('[data-host-screen="queued"]'); await expect(panel).toContainText('from 2 days ago', { timeout: 20_000 }); await expect(panel).toContainText('from 3 days ago'); await expect(panel.locator('h1')).toHaveText('Sent');
  await panel.locator('button.primary').click(); await two.p.locator('[data-action="back"]:visible').first().click(); await expect(panel, 'read once').toHaveCount(0);
});
test('he logs out while an old request that only this page holds is still tried, and MCSA answers the log-out: the numbers, and that it stopped', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context, full); await p.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying');
  await p.locator('[data-action="back"]:visible').first().click(); const panel = p.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button', { hasText: 'Close' }).click();
  await p.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await p.locator('[data-action="goSettings"]:visible').first().click(); await p.locator('[data-action="logOut"]:visible').first().click(); await p.locator('[data-action="logOutNow"]').click(); await allTheSame(p);
  await expect(p.locator(OLDER)).toHaveText("You're logged out, so we stopped trying to send your earlier request for a person. Please use a number now.", { timeout: 20_000 }); await expect(p.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(p.getByText('Log out of this phone?'), 'no panel in front of the numbers').toHaveCount(0);
  const n = answers.length; await p.locator('[data-action="back"]:visible').first().click(); await p.waitForURL((u) => u.pathname === '/' && !u.search); await p.waitForTimeout(6000); expect(answers).toHaveLength(n);
});
/** the phone can keep nothing new; he is asked about the request he makes here, leaves HELP, and is on the page with the switches */
async function heldHere(page: Page) {
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a as [unknown]); }; });
  await join(page); const say = (granted: boolean) => page.evaluate(async (g) => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: g }) }); }, granted);
  await say(true); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await say(false);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(QUESTION)).toBeVisible();
}
const toSettings = async (page: Page) => { await page.locator('[data-action="back"]:visible').first().click(); const panel = page.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button', { hasText: /^(Close|Sharp)$/ }).click(); await page.locator('[data-action="tb.go"]', { hasText: /you|profile|me/i }).first().click(); await page.locator('[data-action="goSettings"]:visible').first().click(); };
test('only this page holds his request, and his sign-in ends before it went: he reads that it is gone, with the way to the numbers', async ({ context, page }) => {
  await heldHere(page); await page.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await toSettings(page); await page.locator('[data-action="goPrivacy"]:visible').first().click();
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); const panel = page.locator('[data-host-screen="queued"]'); await expect(panel).toContainText('We are still trying'); await context.clearCookies({ name: 'mcsa_session' }); await page.unroute('**' + TICKET);
  await expect(panel).toContainText("We can't tell if something from this phone was sent, and it is not being tried any more. If you need help, call a number now.", { timeout: 30_000 }); await expect(panel).not.toContainText('goes only if you sign in here'); await expect(panel).not.toContainText('saved on this phone'); await expect(panel.locator('button.primary')).toHaveText('See the help numbers');
});
test('the phone cannot keep his request and it has not gone: he is told so before he logs out', async ({ page }) => {
  await heldHere(page); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('not kept on this phone', { timeout: 20_000 });
  await toSettings(page); await page.locator('[data-action="logOut"]:visible').first().click(); await expect(page.getByText('Your request for a person may not have gone yet. Please use a number now.')).toBeVisible();
  await page.route('**/api/auth/signout', (r) => r.abort()); await page.locator('[data-action="logOutNow"]').click(); await allTheSame(page); await expect(page.getByRole('heading', { name: 'This phone is cleared' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-host-screen="delete-logout"]')).toContainText("We can't tell if an earlier request for a person made on this phone was sent, and that one is not being tried any more. Please use a number now."); await expect(page.locator('[data-host-screen="delete-logout"]')).not.toContainText('saved on this phone');
});
test('MCSA answers a yes that waited, after he has turned the switch off again: it stays off', async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]); let cut = true, go = () => {}; const held = new Promise<void>((ok) => { go = ok; }), said: [boolean, boolean][] = [];
  await page.route('**/api/consent', async (r) => { if (r.request().method() !== 'POST') return r.continue(); const b = r.request().postDataJSON(), waited = 'queuedSeconds' in b; if (cut) return r.abort('internetdisconnected'); const a = await r.fetch(); said.push([b.granted, waited]); if (waited) await held; await r.fulfill({ response: a }).catch(() => {}); });
  const box = page.locator(SWITCH).nth(CRISIS_FEATURES); await box.click(); await expect.poll(() => keptCount(page)).toBe(1); const panel = page.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button').first().click();
  cut = false; await page.evaluate(() => dispatchEvent(new Event('online'))); await expect.poll(() => said, { timeout: 20_000 }).toEqual([[true, true]]);
  await box.click(); await expect.poll(() => said.length).toBe(2); expect(said[1]).toEqual([false, false]); await expect(box).toHaveAttribute('aria-checked', 'false'); go(); await page.waitForTimeout(1000); await expect(box).toHaveAttribute('aria-checked', 'false');
});
test('a slow phone works out which words he says yes to while he reads them, so the record can name them', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context, (x) => x.addInitScript(() => { const real = crypto.subtle.digest.bind(crypto.subtle); crypto.subtle.digest = (async (...a: Parameters<typeof real>) => { await new Promise((ok) => setTimeout(ok, 1000)); return real(...a); }) as never; }));
  await p.waitForTimeout(1500); await p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => answers.filter(([s]) => s === 200).length).toBe(1); expect(answers.at(-1)![1]).toMatchObject({ askedNow: true, wordingVersion: expect.stringMatching(/^[0-9a-f]{16}$/) });
});

const GONE = "We can't tell if an earlier request for a person made on this phone was sent, and that one is not being tried any more. Please use a number now.";
test('he is asked about an old request, and it leaves the phone meanwhile: the question goes, nothing is sent, and he reads that nobody can tell whether it went', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context), before = answers.length; await p.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('items', 'readwrite'); t.objectStore('items').clear(); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await expect(p.locator(OLDER)).toHaveText(GONE); await expect(p.locator(QUESTION)).toHaveCount(0); expect(answers).toHaveLength(before);
});
test('the same, and he presses "No, delete it" first: he reads that it may have been sent', async ({ context, page }) => {
  await bothKept(page); const { p } = await asked(context); await p.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('items', 'readwrite'); t.objectStore('items').clear(); t.oncomplete = () => { r.result.close(); document.querySelector<HTMLElement>('[data-action="askNowNo"]')!.click(); ok(); }; }; }));
  await expect(p.locator(OLDER)).toHaveText(GONE); // pressed the moment it went: on a busy machine the page's own next look came first and took the question away
});
test('"No, delete it" with the request still here: it goes, and he reads that it did', async ({ context, page }) => {
  await bothKept(page); const { p } = await asked(context); await p.locator('[data-action="askNowNo"]').click(); await expect.poll(() => keptCount(p)).toBe(0); await expect(p.locator(OLDER)).toHaveText("That earlier request is deleted from this phone. We won't send it."); await p.locator('[data-action="back"]:visible').first().click(); await expect(p.locator('[data-host="help-not-safe"]')).toHaveCount(0); await expect(p.getByText('That request is deleted from this phone.'), 'said once, on the numbers only').toHaveCount(0);
});
test('he is asked about an old request and logs out in another tab: the question no longer promises his name, nor that something is kept', async ({ context, page }) => {
  await bothKept(page); const { p, answers } = await asked(context); const ask = p.locator(QUESTION); await expect(ask).toContainText(OLD_ONE); const n = answers.length;
  await p.evaluate(() => { localStorage.setItem('mcsa.left.mcsa-queue', '1'); dispatchEvent(new StorageEvent('storage', { key: 'mcsa.left.mcsa-queue', newValue: '1' })); });
  await expect(ask).toContainText('Nobody is signed in on this phone now.'); await expect(ask).toContainText('without your name'); await expect(ask).not.toContainText(/still on this phone|came from you|delete it/); expect(answers).toHaveLength(n);
});
test('after he has said yes the phone\'s store no longer opens: this page sends the request itself', async ({ context, page }) => {
  await bothKept(page); const { p, answers, old } = await asked(context); await p.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying');
  await p.waitForTimeout(500); await p.evaluate(() => { IDBFactory.prototype.open = () => { throw new Error('no store'); }; }); await p.unroute('**' + TICKET); await p.evaluate(() => dispatchEvent(new Event('online')));
  await expect(p.locator(OLDER)).toContainText('has reached the on-call team.', { timeout: 20_000 }); expect(answers.at(-1)).toEqual([200, expect.objectContaining({ clientRef: old, askedNow: true })]);
});
test('the request he made here was answered "not without your yes", he turned the switch on, and his sign-in ended before it went: he is told, never left with nothing', async ({ context, page }) => {
  await join(page); const say = (granted: boolean) => page.evaluate(async (g) => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: g }) }); }, granted);
  await say(true); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await say(false);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(QUESTION)).toBeVisible();
  await page.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await toSettings(page); await page.locator('[data-action="goPrivacy"]:visible').first().click(); await page.locator(SWITCH).nth(CRISIS_FEATURES).click();
  const panel = page.locator('[data-host-screen="queued"]'); await expect(panel).toContainText('We are still trying'); await context.clearCookies({ name: 'mcsa_session' }); await page.unroute('**' + TICKET); await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(panel).toContainText("You're signed out. Something is saved on this phone", { timeout: 30_000 }); await expect(panel).not.toContainText('still trying'); expect(await keptCount(page)).toBe(1);
});
test('he is deciding about his feelings consent when MCSA says it needs his yes for the kept request: the numbers and the question stand in front, and nothing of that consent changes', async ({ context, page }) => {
  await bothKept(page); const p = await context.newPage(); await p.clock.setFixedTime(Date.now() + 2 * 86_400_000); let cut = true; await yesNotCounted(p); await p.route('**' + TICKET, (r) => (cut ? r.abort('internetdisconnected') : r.fallback())); const moves: string[] = []; p.on('request', (r) => { if (r.url().endsWith('/api/consent') && r.method() === 'POST') moves.push(r.postData() ?? ''); });
  await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=privacy')]); const panel = p.locator('[data-host-screen="queued"]'); await p.waitForTimeout(1500); if (await panel.isVisible()) await panel.locator('button', { hasText: 'Close' }).click();
  await p.locator('[data-action="feelings.withdraw"]').click(); const sheet = p.locator('[data-host-screen="feelings-withdraw"]'); await expect(sheet).toBeVisible();
  cut = false; await p.evaluate(() => dispatchEvent(new Event('online'))); await expect(p.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); await expect(sheet).toHaveCount(0); await expect(p.locator('a[href^="tel:"]').first()).toBeInViewport(); expect(moves.filter((m) => m.includes('feelings'))).toEqual([]);
});
test('he pressed before the app was ready, while an older request waits too, and turns Crisis features on: the older one goes, and he is still asked about tonight\'s', async ({ context, page }) => {
  await bothKept(page); const p = await context.newPage(); await p.clock.setFixedTime(Date.now() + 2 * 86_400_000); let on = false; await p.route('**/api/consent', (r) => (r.request().method() !== 'POST' || on ? r.continue() : r.fulfill({ json: { ok: true, consents: { crisis_features: false } } })));
  const early = /\/\?screen=crisis$/; await p.route(early, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?import\((?:(?!<\/script>)[\s\S])*<\/script>/, '') }); }); // the page before the app's code runs
  await p.goto('/?screen=crisis'); await p.getByRole('button', { name: "I'm not safe right now" }).click(); await p.waitForURL((u) => u.pathname === '/help'); await p.unroute(early);
  const answers: [number, Sent][] = []; p.on('response', (r) => { if (new URL(r.url()).pathname === TICKET && r.request().method() === 'POST') answers.push([r.status(), r.request().postDataJSON() ?? {}]); });
  await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/')]); await expect(p.locator(QUESTION)).toContainText('That press has not been sent', { timeout: 20_000 }); await expect.poll(() => answers.length, { timeout: 20_000 }).toBeGreaterThan(1);
  await toSettings(p); await p.locator('[data-action="goPrivacy"]:visible').first().click(); on = true; await p.locator(SWITCH).nth(CRISIS_FEATURES).click();
  await expect.poll(() => answers.filter(([s]) => s === 200).length, { timeout: 20_000 }).toBe(1); await expect.poll(() => keptCount(p)).toBe(0);
  const panel = p.locator('[data-host-screen="queued"]'); if (await panel.isVisible()) await panel.locator('button', { hasText: /help/i }).click(); else { await p.locator('[data-action="back"]:visible').first().click(); await p.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); }
  await expect(p.locator(QUESTION), 'the press of tonight has not gone, and is still asked about').toContainText('That press has not been sent');
});

/** the phone's store as it fails: it never answers again, or does not open */
const storeHangs = (p: Page) => p.evaluate(() => { IDBFactory.prototype.open = (() => new EventTarget()) as never; });
const crisisOn = async (page: Page, screen: string) => { await join(page); await page.evaluate(async () => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) }); }); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(`/?screen=${screen}`)]); };
const toHelp = (page: Page) => page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(), STATUS = '[data-host="ticket-status"]', NOT_SAFE = '[data-host="help-not-safe"] button';
test('the phone\'s store never answers: "I\'m not safe" goes all the same, within seconds', async ({ page }) => {
  await crisisOn(page, 'home'); await toHelp(page); await expect(page.locator(NOT_SAFE)).toBeVisible(); await page.waitForTimeout(500); await storeHangs(page); const t0 = Date.now();
  const sent = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith(TICKET)); await page.locator(NOT_SAFE).click(); await sent; expect(Date.now() - t0).toBeLessThan(5000); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
});
test('his request is kept, this page\'s own tries are spent, and then the store breaks: the next round sends it from the page', async ({ page }) => {
  await page.clock.install(); await crisisOn(page, 'home'); const answers: number[] = [], tries: string[] = []; page.on('response', (r) => { if (r.url().endsWith(TICKET)) answers.push(r.status()); }); page.on('request', (r) => { if (r.url().endsWith(TICKET)) tries.push(r.method()); }); // a try whose limit passes in one jump of the clock has no answer
  await page.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })); await toHelp(page); await page.locator(NOT_SAFE).click(); await expect.poll(() => keptCount(page)).toBe(1);
  for (let i = 0; i < 50; i++) { await page.clock.runFor(15_000); await page.waitForTimeout(60); } expect(tries.length, 'its six tries').toBeGreaterThanOrEqual(6); const n = tries.length; await page.clock.runFor(60_000); await page.waitForTimeout(300); expect(tries.length, 'spent').toBe(n);
  await page.evaluate(() => { IDBFactory.prototype.open = () => { throw new Error('no store'); }; }); await page.unroute('**' + TICKET); await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 20_000 }); expect(answers.filter((s) => s === 200)).toHaveLength(1);
});
test('"No, delete it", and the phone can\'t delete it: he reads so, this page never sends it, and it goes once the phone can', async ({ context, page }) => {
  await bothKept(page); const { p, answers, old } = await asked(context), before = answers.length;
  await p.evaluate(() => { const real = IDBObjectStore.prototype.delete, w = window as unknown as { mend: () => void }; IDBObjectStore.prototype.delete = () => { throw new Error('broken'); }; w.mend = () => { IDBObjectStore.prototype.delete = real; }; });
  await p.locator('[data-action="askNowNo"]').click(); await expect(p.locator(OLDER)).toHaveText("We couldn't delete that earlier request for a person from this phone yet. We won't send it, and we'll try again to delete it. Please use a number now.");
  await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(1500); expect(answers.slice(before).filter(([, b]) => b.clientRef === old), 'he said no').toEqual([]); expect(await keptCount(p)).toBe(1);
  await p.evaluate(() => { (window as unknown as { mend: () => void }).mend(); dispatchEvent(new Event('online')); }); await expect.poll(() => keptCount(p), { timeout: 20_000 }).toBe(0); await expect(p.locator(OLDER), 'true no longer').toHaveText("That earlier request is deleted from this phone. We won't send it."); expect(answers.slice(before).filter(([, b]) => b.clientRef === old)).toEqual([]);
});
test('"No, delete it", the phone can\'t delete it, and he closes the app: opened again, it is not sent, and it is deleted', async ({ context, page }) => {
  await bothKept(page); const { p, old } = await asked(context); await p.evaluate(() => { IDBObjectStore.prototype.delete = () => { throw new Error('broken'); }; }); await p.locator('[data-action="askNowNo"]').click(); await expect(p.locator(OLDER)).toContainText("We won't send it, and we'll try again to delete it."); await p.close();
  const next = await context.newPage(), refs: unknown[] = []; next.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) refs.push(r.postDataJSON().clientRef); });
  await Promise.all([next.waitForResponse((r) => r.url().endsWith('/api/me')), next.goto('/?screen=home')]); await expect.poll(() => keptCount(next), { timeout: 20_000 }).toBe(0); await next.waitForTimeout(800); expect(refs, 'he said no').not.toContain(old);
});
test('the phone takes his request and then loses it before it is really kept: he is not told that it is saved, and it goes once when signal is back', async ({ page, context }) => {
  await crisisOn(page, 'home'); await toHelp(page); await expect(page.locator(NOT_SAFE)).toBeVisible(); await page.waitForTimeout(500);
  await page.evaluate(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { const r = real.apply(this, a as [unknown]); if (this.name === 'items') r.addEventListener('success', () => this.transaction.abort()); return r; }; });
  const answers: number[] = []; page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith(TICKET)) answers.push(r.status()); });
  await context.setOffline(true); await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText('not kept on this phone', { timeout: 20_000 }); await expect(page.locator(STATUS)).not.toContainText('Saved'); expect(await keptCount(page)).toBe(0);
  await context.setOffline(false); /* the browser's own 'online' event: a second one would send it twice at once */ await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 20_000 }); await page.waitForTimeout(500); expect(answers).toEqual([200]);
});
test('an older request, he says yes, and the phone\'s store never answers from then on: it goes all the same, within 12 seconds', async ({ context, page }) => {
  await bothKept(page); const { p, answers, old } = await asked(context); await storeHangs(p); const t0 = Date.now(); await p.locator('[data-action="askNowYes"]').click();
  await expect.poll(() => answers.filter(([s, b]) => s === 200 && b.clientRef === old && b.askedNow).length, { timeout: 20_000 }).toBe(1); expect(Date.now() - t0).toBeLessThan(12_000); await expect(p.locator(OLDER)).toContainText('has reached the on-call team.');
});
test('"No" about a request that the phone never kept and MCSA has not taken: nothing is said, because nothing is left', async ({ page }) => {
  await heldHere(page); await page.locator('[data-action="askNowNo"]').click(); await expect(page.locator(QUESTION)).toHaveCount(0); await page.waitForTimeout(1000); await expect(page.locator(OLDER)).toHaveText(''); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});
test('the phone\'s store never answers: what he chooses under Privacy still reaches MCSA', async ({ page }) => {
  await join(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]); await page.waitForTimeout(500); await storeHangs(page); const box = page.locator(SWITCH).nth(CRISIS_FEATURES), t0 = Date.now();
  const said = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST'); await box.click(); expect((await said).status()).toBe(200); expect(Date.now() - t0).toBeLessThan(6000); await expect(box).toHaveAttribute('aria-checked', 'true');
});
test('the team has his request with a name on it that he said is not his, and he logs out: he reads that they have it, never that nobody can tell', async ({ page }) => {
  await crisisOn(page, 'home'); await toHelp(page); await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  await page.route('**' + TICKET, (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'with_team', helpUrl: '/help' } })); await page.locator('[data-action="notHim"]').click(); await expect(page.locator(STATUS)).toContainText('may still be on it');
  await toSettings(page); await page.locator('[data-action="logOut"]:visible').first().click(); await page.route('**/api/auth/signout', (r) => r.abort()); await page.locator('[data-action="logOutNow"]').click(); await expect(page.getByRole('heading', { name: 'This phone is cleared' })).toBeVisible({ timeout: 20_000 });
  const panel = page.locator('[data-host-screen="delete-logout"]'); await expect(panel).toContainText('The on-call team has your request. The name of the person who was signed in here may still be on it. Please use a number now.'); await expect(panel).not.toContainText('number above'); await expect(panel).toContainText('This is a demo: nothing here reaches a professional.'); await expect(panel).not.toContainText("We can't tell if a request");
});
test('"No, delete it", and the phone can\'t delete it: the page of what waits here names it, says that it will not go, and gives the numbers', async ({ context, page }) => {
  await bothKept(page); const broken = () => { IDBObjectStore.prototype.delete = () => { throw new Error('broken'); }; }, { p } = await asked(context); await p.evaluate(broken);
  await p.locator('[data-action="askNowNo"]').click(); await expect(p.locator(OLDER)).toContainText("We couldn't delete that earlier request"); const list = await context.newPage(); await list.addInitScript(broken); await list.goto('/settings/waiting');
  const row = list.locator('main li').filter({ hasText: 'A request for a person that you said no to' }); await expect(row).toHaveCount(1); await expect(row).toContainText("We won't send it."); await expect(row).toContainText('Waiting to be deleted'); await expect(row.getByRole('link', { name: 'See the help numbers' })).toHaveAttribute('href', '/help');
  expect(await keptCount(list)).toBe(1); await list.close();
});
test('he said no to an old request and it is deleted, then he presses again: he does not read "We won\'t send it" above the new one', async ({ context, page }) => {
  await bothKept(page); const { p } = await asked(context); await p.locator('[data-action="askNowNo"]').click(); await expect(p.locator(OLDER)).toHaveText("That earlier request is deleted from this phone. We won't send it.");
  await p.locator(NOT_SAFE).click(); await expect(p.locator(OLDER)).toHaveText('');
});
test('he turned Crisis features off with no signal and the app was closed: opened again, "I\'m not safe" asks him and sends nothing by itself', async ({ context, page }) => {
  await crisisOn(page, 'privacy'); await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.fallback())); await saysNoSignal(page);
  await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await expect.poll(() => keptCount(page)).toBe(1); await page.close();
  const p = await context.newPage(), sent: Sent[] = []; p.on('request', (r) => { if (r.url().endsWith(TICKET) && r.method() === 'POST') sent.push(r.postDataJSON()); }); await p.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 503, json: { ok: false } }) : r.fallback()));
  await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=home')]); await p.waitForTimeout(400); await toHelp(p); await p.locator(NOT_SAFE).click(); await expect(p.locator(QUESTION)).toBeVisible(); await p.waitForTimeout(700); expect(sent, 'his no stands, whatever MCSA has').toEqual([]);
});
test('"No, delete it", the phone can neither delete it nor write his no down: he reads that it may still go, never that we will hold it back', async ({ context, page }) => {
  await bothKept(page); const { p } = await asked(context);
  await p.evaluate(() => { IDBObjectStore.prototype.delete = () => { throw new Error('broken'); }; const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mcsa.help.no.v1') throw new Error('full'); real.call(this, k, v); }; });
  await p.locator('[data-action="askNowNo"]').click(); await expect(p.locator(OLDER)).toHaveText("We couldn't delete that earlier request for a person from this phone. This page won't send it, but it may still go the next time MCSA is opened here. Please use a number now.");
});
test('only this page holds an older request, and MCSA wants his yes: the question stays, and he never reads that it is gone', async ({ context, page }) => {
  await bothKept(page); const { p, old } = await asked(context, full); let no = false; await p.route('**' + TICKET, (r) => (no ? r.fulfill({ status: 403, json: { ok: false, reason: 'consent_required', helpUrl: '/help' } }) : r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } })));
  await p.locator('[data-action="askNowYes"]').click(); await expect(p.locator(OLDER)).toContainText('We are still trying'); await p.waitForTimeout(500);
  await p.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('items', 'readwrite'); t.objectStore('items').clear(); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  const refused = p.waitForResponse((r) => r.url().endsWith(TICKET) && r.status() === 403, { timeout: 20_000 }); no = true; await p.evaluate(() => dispatchEvent(new Event('online'))); await refused; await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(800);
  await expect(p.locator(QUESTION)).toBeVisible(); expect(await p.locator('body').innerText()).not.toContain(GONE); expect(old).toBeTruthy();
});
test('with no signal he presses and then turns Crisis features off: when signal is back the request does not go as his; he is asked, and his Yes sends that one', async ({ page }) => {
  const answers: [number, Sent][] = []; page.on('response', (r) => { if (new URL(r.url()).pathname === TICKET && r.request().method() === 'POST') answers.push([r.status(), r.request().postDataJSON() ?? {}]); });
  await crisisOn(page, 'home'); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.fallback())); await saysNoSignal(page);
  await toHelp(page); await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet'); await toSettings(page); await page.locator('[data-action="goPrivacy"]:visible').first().click(); await page.locator(SWITCH).nth(CRISIS_FEATURES).click(); await expect.poll(() => keptCount(page)).toBe(2);
  await page.unroute('**' + TICKET); await page.unroute('**/api/consent'); await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true }); dispatchEvent(new Event('online')); });
  await expect(page.locator(QUESTION)).toBeVisible({ timeout: 20_000 }); expect(answers.filter(([s]) => s === 200), 'never as his after his no').toEqual([]); expect(answers[0]).toEqual([403, expect.objectContaining({ saidNo: true })]);
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 20_000 }); expect(answers.filter(([s]) => s === 200)).toHaveLength(1);
});
test('no signal, he asked for a person and logs out: he reads that it was not sent, never that nobody can tell', async ({ page }) => {
  await crisisOn(page, 'home'); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.route('**/api/auth/signout', (r) => r.abort('internetdisconnected')); await saysNoSignal(page);
  await toHelp(page); await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet'); await toSettings(page); await page.locator('[data-action="logOut"]:visible').first().click(); await page.locator('[data-action="logOutNow"]').click();
  const panel = page.locator('[data-host-screen="delete-logout"]'); await expect(panel).toContainText('Not sent: the request for a person made on this phone did not reach the on-call team, and logging out took it off. Please use a number now.', { timeout: 20_000 }); await expect(panel).not.toContainText("We can't tell");
});
test('two older requests end before he has read of the first: he said no to one that may still go, and the other is gone; he reads both', async ({ context, page }) => {
  await bothKept(page); const { p } = await opened(context, -1); await expect(p.locator(QUESTION)).toContainText(OLD_ONE, { timeout: 20_000 }); await p.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await saysNoSignal(p); await notSafeAgain(p); await p.locator('[data-action="askNowYes"]').click(); await expect.poll(() => keptCount(p)).toBe(2); await p.close();
  const two = await opened(context, -1, (x) => x.route('**' + TICKET, (r) => r.fulfill({ status: 403, json: { ok: false, reason: 'consent_required' } }))), q = two.p; await expect(q.locator(QUESTION)).toBeVisible({ timeout: 20_000 });
  await q.evaluate(() => { let first: string | undefined; const gone = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function (k) { first ??= String(k); if (String(k) === first) throw new Error('broken'); return gone.call(this, k); }; const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mcsa.help.no.v1') throw new Error('full'); real.call(this, k, v); }; });
  await q.locator('[data-action="askNowNo"]').click(); await expect(q.locator(OLDER)).toContainText('it may still go the next time MCSA is opened here'); await q.evaluate(() => dispatchEvent(new Event('online')));
  await expect(q.locator(QUESTION), 'the one behind it is not held back').toBeVisible(); await q.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('items', 'readwrite'); t.objectStore('items').clear(); t.oncomplete = () => { r.result.close(); ok(); }; }; })); await q.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(q.locator(OLDER)).toContainText(GONE); await expect(q.locator(OLDER), 'the first is not lost').toContainText('it may still go the next time MCSA is opened here');
});
