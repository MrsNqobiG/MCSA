import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
import RETRY from '../../config/crisis-retry.v0.json' with { type: 'json' };
import { submitForm } from './targets';

/**
 * "I'm not safe right now" on a phone that remembers a sign-in, while MCSA can't say who is signed in (the fifteenth review). He is asked at once,
 * because his switch can't be known. If the answer comes within 30 seconds (config/crisis-retry.v0.json) that press goes by itself; later the
 * question stays until he answers. Before this the question went away by itself and nobody was told.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ page }) => { test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const TICKET = '/api/crisis/tickets', STATUS = '[data-host="ticket-status"]', ASK = '[data-host="ask-now"]', NOTICE = '[data-host-screen="queued"]', PASS = 'correct horse battery';
/** a check that was under way when signal came back is followed by one ten seconds later */
const LATE = { timeout: 15_000 };
const DONE = 'Sent to the on-call team, without your name. They cannot reply to you in the app', HIS = 'Sent to the on-call team.';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const settled = (page: Page, go: () => Promise<unknown>) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), go()]);
const hint = (page: Page) => page.evaluate(() => new Promise<boolean>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onupgradeneeded = () => r.transaction?.abort(); r.onerror = () => ok(false); r.onsuccess = () => { try { const g = r.result.transaction('keys').objectStore('keys').get('hint'); g.onsuccess = () => { r.result.close(); ok(Boolean(g.result)); }; } catch { r.result.close(); ok(false); } }; }));
const join = async (page: Page, crisis = true) => {
  const handle = 'pc_' + Math.random().toString(36).slice(2, 10); await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] })).toBe(200);
  await settled(page, () => page.goto('/?screen=home')); await expect.poll(() => hint(page), { timeout: 10_000 }).toBe(true); return handle;
};
const tickets = (page: Page) => { const bodies: Record<string, unknown>[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) bodies.push(r.postDataJSON()); }); return bodies; };
const back = (page: Page, ms: number) => settled(page, () => page.clock.runFor(ms));
/** signal is back: MCSA is asked at once */
const online = (page: Page) => settled(page, () => page.evaluate(() => dispatchEvent(new Event('online'))));
/** he is asked, and MCSA has not said who he is */
const asked = async (page: Page, { crisis = true, out = false, line = 'busy' }: { crisis?: boolean; out?: boolean; line?: 'busy' | 'none' } = {}) => {
  await page.clock.install(); const handle = await join(page, crisis); if (out) await post(page, '/api/auth/signout', {});
  await page.route('**/api/me', (r) => (line === 'busy' ? r.fulfill({ status: 503, json: { ok: false } }) : r.abort('internetdisconnected')));
  await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); const bodies = tickets(page); await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(ASK)).toContainText('Send this to the on-call team?'); expect(bodies, 'nothing before that').toEqual([]); return { handle, bodies };
};

for (const line of ['busy', 'none'] as const) for (const out of [false, true]) test(`the answer comes at once (${line === 'busy' ? 'MCSA was busy' : 'there was no signal'}), and he is ${out ? 'signed out: it goes without his name' : 'signed in with Crisis features on: it goes as his'}`, async ({ page }) => {
  const { bodies } = await asked(page, { out, line }); await page.unroute('**/api/me'); await back(page, 11_000);
  await expect(page.locator(STATUS)).toContainText(out ? DONE : HIS); await expect(page.locator(ASK)).toHaveCount(0); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies[0].notHim === true).toBe(out);
});
for (const out of [false, true]) test(`the answer comes later than that, and he is ${out ? 'signed out' : 'signed in'}: nothing goes, the question stays, and his Yes sends it`, async ({ page }) => {
  const { bodies } = await asked(page, { out }); await page.clock.runFor(31_000); await expect(page.locator(ASK)).toBeVisible(); await page.unroute('**/api/me'); await online(page);
  await expect(page.locator(ASK)).toContainText(out ? 'It goes without your name' : 'They will see that it came from you'); await page.clock.runFor(5000); expect(bodies, 'never by itself').toEqual([]); await expect(page.locator(ASK)).toBeVisible();
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText(out ? DONE : HIS); expect(bodies).toHaveLength(1);
});
test('signed in with Crisis features off: the question stays, and nothing goes without his Yes', async ({ page }) => {
  const { bodies } = await asked(page, { crisis: false }); await page.unroute('**/api/me'); await back(page, 11_000); await page.clock.runFor(5000);
  await expect(page.locator(ASK)).toContainText('They will see that it came from you'); expect(bodies).toEqual([]); await page.locator('[data-action="askNowNo"]').click(); await expect(page.locator(ASK)).toHaveCount(0); await page.clock.runFor(40_000); expect(bodies, 'he said no').toEqual([]);
});
test('he said "No, just the numbers" before the answer came: nothing goes', async ({ page }) => {
  const { bodies } = await asked(page); await page.locator('[data-action="askNowNo"]').click(); await page.unroute('**/api/me'); await back(page, 11_000); await page.clock.runFor(5000); expect(bodies).toEqual([]); await expect(page.locator(ASK)).toHaveCount(0);
});
/** another man signs up on the same phone, with Crisis features on */
const other = async (page: Page) => { const handle = 'pc_' + Math.random().toString(36).slice(2, 10); expect(await post(page, '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200); return handle; };
for (const later of [false, true]) test(`another man has signed in meanwhile (${later ? 'much later' : 'at once'}): he is not asked about that press, reads nothing of it, and it does not go as his`, async ({ page }) => {
  const { bodies } = await asked(page); if (later) await page.clock.runFor(31_000); await other(page); await page.unroute('**/api/me'); await online(page);
  await expect(page.locator(ASK)).toHaveCount(0); await expect(page.locator(STATUS)).toHaveText(''); await page.clock.runFor(5000); await page.waitForTimeout(500); expect(bodies).toEqual([]); await expect(page.locator(ASK)).toHaveCount(0);
});
for (const later of [false, true]) test(`the phone knew nobody when he pressed, and somebody is signed in now (${later ? 'much later' : 'at once'}): asked, not told that he pressed, and nothing goes by itself`, async ({ page }) => {
  await page.clock.install(); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); const bodies = tickets(page); await settled(page, () => page.goto('/?screen=crisis')); await expect(page.locator('html[data-ready]')).toBeAttached();
  await settled(page, () => page.locator('[data-action="crisisNotSafe"]').click()); await expect(page.locator(STATUS)).toContainText("we can't check who is signed in"); if (later) await page.clock.runFor(31_000);
  const handle = await other(page); await page.unroute('**/api/me'); await online(page); await expect(page.locator(ASK)).toContainText('They will see that it came from you'); await expect(page.locator(ASK)).not.toContainText(/You pressed|Now we can/); await expect(page.locator(STATUS)).toHaveText('');
  await page.clock.runFor(5000); await page.waitForTimeout(500); expect(bodies, 'never by itself').toEqual([]); await expect(page.locator('[data-action="askNowNotHim"]')).toContainText(handle); await page.locator('[data-action="askNowNotHim"]').click(); await expect.poll(() => bodies.length).toBe(1); expect(bodies[0].notHim).toBe(true);
});
/** He was asked and said Yes with no answer from anywhere, all its tries are spent, `wait` minutes have gone, and he presses again: he is asked once more */
/** the phone can keep nothing that waits to go */
const keepsNothing = (page: Page) => page.addInitScript(() => { for (const m of ['add', 'put'] as const) { const real = IDBObjectStore.prototype[m]; IDBObjectStore.prototype[m] = function (this: IDBObjectStore, ...a: [unknown]) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a); } as never; } });
/** the phone loses its note that somebody was signed in here */
const forgets = (page: Page) => page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('keys', 'readwrite'); t.objectStore('keys').delete('hint'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
const spent = async (page: Page, wait = 0, lost = false) => {
  await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); const { bodies, handle } = await asked(page, { line: 'none' }); await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => bodies.length).toBeGreaterThan(0);
  // every try has gone, however slow this machine is: while one is still to come, a second press is heard by it and nothing is asked
  for (let i = 0; i < 38 || (bodies.length < RETRY.attemptsAtSeconds.length && i < 400); i++) { await page.clock.runFor(10_000); await page.waitForTimeout(25); } expect(bodies.length).toBeGreaterThanOrEqual(RETRY.attemptsAtSeconds.length); await page.waitForTimeout(200); if (wait) { await page.clock.runFor(wait * 60_000); await page.waitForTimeout(200); }
  if (lost) await forgets(page);
  // the clock above runs on faster than the phone's store can answer, and the app gives that one second: so once more at its real pace, or it forgets that somebody was signed in here
  await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(1000);
  await page.locator('[data-action="back"]:visible').first().click(); await page.locator('[data-action="crisisNotSafe"]').click(); if (lost) await expect(page.locator(STATUS)).toContainText("Not sent: we can't check who is signed in"); else await expect(page.locator(ASK)).toContainText('Send this to the on-call team?'); const n = bodies.length;
  return { handle, first: bodies[0].clientRef, bodies, since: () => bodies.slice(n), answer: async (late = false) => { if (late) { await page.clock.runFor(31_000); await page.waitForTimeout(100); } await page.unroute('**' + TICKET); await page.unroute('**/api/me'); await online(page); } };
};
test('an earlier request of his is still unsent and he presses again: the same request goes, with both times, and never a second one', async ({ page }) => {
  const s = await spent(page); await s.answer(); await expect(page.locator(STATUS)).toContainText(HIS); await expect(page.locator(ASK)).toHaveCount(0); await page.waitForTimeout(500);
  expect([...new Set(s.bodies.map((b) => b.clientRef))]).toEqual([s.first]); expect(s.since().some((b) => typeof b.pressedSeconds === 'number')).toBe(true);
});
test('an earlier request of an hour ago is unsent, he presses again and the answer comes much later: that press is not sent by itself', async ({ page }) => {
  const s = await spent(page, 60); await s.answer(true); await expect.poll(() => s.since().length, LATE).toBeGreaterThan(0); await page.waitForTimeout(500); expect([...new Set(s.bodies.map((b) => b.clientRef))]).toEqual([s.first]); await expect(page.locator(ASK)).toContainText('They will see that it came from you');
});
for (const [how, wait, full] of [['moments ago', 0, false], ['of an hour ago', 60, false], ['that the phone could not keep', 60, true]] as const) test(`an earlier request ${how} is unsent, he presses again, and another man is signed in now: the team hears of that press on the earlier one, nothing goes under that name, and he is asked nothing`, async ({ page }) => {
  if (full) await keepsNothing(page);
  const s = await spent(page, wait); await other(page); await s.answer(); await expect.poll(() => s.since().some((b) => b.clientRef === s.first && b.notHim === true && typeof b.pressedSeconds === 'number' && Number(b.pressedSeconds) < 60), LATE).toBe(true); await expect(page.locator(ASK)).toHaveCount(0); await page.clock.runFor(5000); await page.waitForTimeout(700); expect(s.since().filter((b) => !b.notHim && !b.queuedBy)).toEqual([]); expect([...new Set(s.bodies.map((b) => b.clientRef))]).toEqual([s.first]);
});
/** the team answers the earlier request first, and only then MCSA says who is here */
const teamFirst = async (page: Page) => {
  let say = () => {}; const held = new Promise<void>((ok) => { say = ok; }); await page.unroute('**/api/me'); await page.route('**/api/me', async (r) => { await held; await r.fallback(); }); await page.unroute('**' + TICKET);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith(TICKET) && r.ok()), page.evaluate(() => dispatchEvent(new Event('online')))]); await page.waitForTimeout(300); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), say()]);
};
test('the team answers his earlier request a moment before MCSA says that another man is here: his second press still reaches the team, on that request, and nobody is asked', async ({ page }) => {
  await keepsNothing(page); const s = await spent(page, 60); await other(page); await teamFirst(page);
  await expect.poll(() => s.since().filter((b) => b.clientRef === s.first && b.notHim === true && Number(b.pressedSeconds) < 60).length, LATE).toBe(1); await expect(page.locator(ASK)).toHaveCount(0); await expect(page.locator(STATUS)).toHaveText(''); expect([...new Set(s.bodies.map((b) => b.clientRef))]).toEqual([s.first]);
});
test('"Sent" comes for his earlier request while his second press waits for "who is here": that press is not lost behind it, and goes as a request of its own', async ({ page }) => {
  await keepsNothing(page); const s = await spent(page, 60, true); await teamFirst(page);
  await expect.poll(() => s.since().filter((b) => b.clientRef !== s.first).length, LATE).toBeGreaterThan(0); const own = s.since().filter((b) => b.clientRef !== s.first); expect(new Set(own.map((b) => b.clientRef)).size).toBe(1); expect(own[0].notHim).toBeUndefined(); await expect(page.locator(STATUS)).toContainText(HIS); await expect(page.locator(ASK)).toHaveCount(0);
});
for (const wait of [0, 60]) test(`another man is signed in now, and the first man's request (${wait} minutes old) goes on by itself: he reads nothing of it; he presses, and that is his own request, under his own name`, async ({ page }) => {
  await keepsNothing(page); const s = await spent(page, wait); await other(page); await s.answer(); await expect.poll(() => s.since().some((b) => b.clientRef === s.first && b.notHim === true), LATE).toBe(true);
  await expect(page.locator(STATUS)).toHaveText(''); await expect(page.locator('[data-host="ticket-whose"]')).toHaveCount(0); const n = s.bodies.length; await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(STATUS)).toContainText(HIS);
  const his = s.bodies.slice(n).filter((b) => b.clientRef !== s.first); expect(his).toHaveLength(1); expect(his[0].notHim).toBeUndefined(); expect(s.bodies.slice(n).filter((b) => b.clientRef === s.first && !b.notHim)).toEqual([]);
});
test('MCSA keeps failing and he presses again and again: each press is checked at once and the last one has three timed checks after it, never an endless row', async ({ page }) => {
  await page.clock.install(); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); let checks = 0; page.on('response', (r) => { if (r.url().endsWith('/api/me')) checks++; });
  const on = async () => { for (let i = 0; i < 30; i++) { await page.clock.runFor(10_000); await page.waitForTimeout(40); } }, press = async () => { await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText("we can't check who is signed in"); await page.waitForTimeout(150); await page.locator('[data-action="back"]:visible').first().click(); };
  await settled(page, () => page.goto('/?screen=crisis')); await expect(page.locator('html[data-ready]')).toBeAttached(); await on(); expect(checks, 'the start, and three').toBe(4);
  for (const times of [1, 4]) { const was = checks; for (let i = 0; i < times; i++) await press(); const now = checks; expect(now - was).toBe(times); await on(); const more = checks - now; expect(more, `after ${times}`).toBeGreaterThanOrEqual(3); expect(more, 'the three, and the one that was already on its way').toBeLessThanOrEqual(times > 1 ? 4 : 3); }
});
for (const late of [false, true]) test(`an earlier request of an hour ago is unsent, he presses again, and his sign-in has ended: that press is ${late ? 'asked about' : 'sent at once'}, never dropped`, async ({ page }) => {
  const s = await spent(page, 60); await post(page, '/api/auth/signout', {}); await s.answer(late); await expect.poll(() => s.since().length, LATE).toBeGreaterThan(0);
  if (late) { await expect(page.locator(ASK)).toContainText('It goes without your name'); expect([...new Set(s.since().map((b) => b.clientRef))]).toEqual([s.first]); await page.locator('[data-action="askNowYes"]').click(); }
  await expect.poll(() => s.since().some((b) => b.clientRef !== s.first && b.notHim === true && Number(b.attemptedSeconds) < 40), LATE).toBe(true); await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator(ASK)).toHaveCount(0);
});
test('"Sent" stands under the numbers from an earlier press, and he presses again while MCSA is busy: once it turns out that nobody is signed in the question is still there', async ({ page }) => {
  const { bodies } = await asked(page); await page.unroute('**/api/me'); await back(page, 11_000); await expect(page.locator(STATUS)).toContainText(HIS); expect(bodies).toHaveLength(1);
  await post(page, '/api/auth/signout', {}); await page.route('**' + TICKET, (r) => r.fulfill({ status: 401, json: { ok: false, reason: 'signed_out' } })); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } }));
  await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(ASK)).toBeVisible(); await page.clock.runFor(31_000); await page.unroute('**' + TICKET); await page.unroute('**/api/me'); await online(page); await expect(page.locator(ASK)).toContainText('It goes without your name');
});
test('signed in with Crisis features on, on a phone that names him and kept no hint: the check that his press makes answers, and it goes as his, unasked', async ({ page }) => {
  await join(page); await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; })); let down = true;
  await page.route('**/api/me', (r) => (down ? r.fulfill({ status: 503, json: { ok: false } }) : r.fallback())); const bodies = tickets(page); await settled(page, () => page.goto('/?screen=crisis')); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.waitForTimeout(1700); down = false;
  await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(HIS); await expect(page.locator(ASK)).toHaveCount(0); expect(bodies).toHaveLength(1); expect(bodies[0].notHim).toBeUndefined();
});
test('the phone forgets that somebody was signed in here, or its store fails, while he is asked: the next check fails too, and the question is still there; his Yes sends it', async ({ page }) => {
  const { bodies } = await asked(page); await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('keys', 'readwrite'); t.objectStore('keys').delete('hint'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await back(page, 11_000); await page.clock.runFor(2000); await page.locator('[data-action="back"]:visible').first().click(); await page.locator('[data-action="goHelp"]:visible').first().click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(ASK)).toBeVisible(); expect(bodies).toEqual([]);
  await page.unroute('**/api/me'); await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => bodies.length).toBe(1); await expect(page.locator(STATUS)).toContainText(HIS);
});
for (const by of [1, -1]) test(`the phone's clock is ${by > 0 ? 'an hour on (it slept)' : 'put back an hour'} between his press and the answer: that is not "a moment ago", so he is asked and nothing goes by itself`, async ({ page }) => {
  const { bodies } = await asked(page); await page.clock.setSystemTime(Date.now() + by * 3_600_000); await page.unroute('**/api/me'); await online(page); await expect(page.locator(ASK)).toContainText('They will see that it came from you'); await page.clock.runFor(3000); expect(bodies).toEqual([]); await expect(page.locator(ASK)).toBeVisible();
});
test("his earlier request is a moment from going when signal is back: the monitor is not told that it is stuck while it is on its way", async ({ page }) => {
  const stuck: unknown[] = []; await page.route('**/api/telemetry/net', (r) => r.abort('internetdisconnected')); const s = await spent(page); await post(page, '/api/auth/signout', {}); await page.unroute('**/api/telemetry/net'); page.on('request', (r) => { if (r.url().endsWith('/api/telemetry/net') && r.postDataJSON()?.event === 'help_queue_stuck') stuck.push(1); });
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.unroute('**' + TICKET); await page.route('**' + TICKET, async (r) => { await held; await r.fallback(); }); await page.unroute('**/api/me'); await online(page); await expect.poll(() => s.since().length, LATE).toBe(1);
  await page.waitForTimeout(1500); expect(stuck, 'it has not failed').toEqual([]); go(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team'); await page.waitForTimeout(700); expect(stuck).toEqual([]);
});
test('a screen reader hears what becomes of his press: both places are there, empty, before it, and the same ones hold the words after it', async ({ page }) => {
  await page.clock.install(); await join(page); const places = [STATUS, '[data-host="older-request"]']; await settled(page, () => page.goto('/?screen=help')); await expect(page.locator('html[data-ready]')).toBeAttached();
  for (const p of places) { await expect(page.locator(p)).toHaveAttribute('role', 'status'); await expect(page.locator(p)).toBeEmpty(); } const same = await page.locator(STATUS).elementHandle();
  await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator(STATUS)).toContainText(HIS); expect(await page.evaluate(([el, s]) => el === document.querySelector(s as string), [same, STATUS] as const)).toBe(true); expect(await same!.innerText()).toContain(HIS);
});
/** the phone's own store takes `ms` to say whether somebody was signed in here */
const slowHint = (page: Page, ms: number) => page.addInitScript((ms) => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = (function (this: IDBFactory, ...a: Parameters<typeof indexedDB.open>) { // on the prototype: WebKit can lose what is put on `indexedDB` itself
  const req = open.apply(this, a); let handler: ((e: Event) => void) | null = null; Object.defineProperty(req, 'onsuccess', { configurable: true, set: (h) => { handler = h; }, get: () => handler }); req.addEventListener('success', (e) => { const w = (window as unknown as { __ms?: number }).__ms ?? ms; if (w) setTimeout(() => handler?.call(req, e), w); else handler?.call(req, e); }); return req;
}) as typeof indexedDB.open; }, ms);
test('his phone is slow to say that somebody was signed in here: he reads that nothing went, and is asked as soon as it says so; his Yes sends it', async ({ page }) => {
  const handle = await join(page); await slowHint(page, 4000); let down = true; await page.route('**/api/me', (r) => (down ? r.fulfill({ status: 503, json: { ok: false } }) : r.fallback())); const bodies = tickets(page);
  await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(STATUS)).toContainText("Not sent: we can't check who is signed in"); await expect(page.locator(ASK)).toHaveCount(0);
  await expect(page.locator(ASK)).toContainText('Send this to the on-call team?', { timeout: 12_000 }); await expect(page.locator(STATUS)).toHaveText(''); expect(bodies, 'never by itself').toEqual([]); down = false;
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText(HIS, { timeout: 40_000 }); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies.every((b) => b.notHim === undefined)).toBe(true); expect(handle).toBeTruthy();
});
test('his phone says only after half a minute that somebody was signed in here: his press is too old for "send this?", and the line that nothing went stays', async ({ page }) => {
  await page.clock.install(); await join(page); await slowHint(page, 600_000); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); const bodies = tickets(page); await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.clock.runFor(3000);
  await page.locator('[data-action="crisisNotSafe"]').click(); await page.clock.runFor(3000); await expect(page.locator(STATUS)).toContainText("Not sent: we can't check who is signed in"); await page.clock.runFor(33_000); await page.evaluate(() => { (window as unknown as { __ms: number }).__ms = 0; });
  await online(page); await page.waitForTimeout(700); await page.clock.runFor(2000); await expect(page.locator('[data-host="help-not-safe"] button'), 'the phone has said so now').toBeVisible(); await expect(page.locator(ASK)).toHaveCount(0); await expect(page.locator(STATUS)).toContainText("Not sent: we can't check who is signed in"); expect(bodies).toEqual([]);
});
test('he has logged out in another tab, and this one could not check who is here: his press goes at once, without his name', async ({ page, context }) => {
  await join(page); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.waitForTimeout(1700);
  const tab = await context.newPage(); await settled(tab, () => tab.goto('/?screen=settings')); await tab.locator('[data-action="logOut"]').click(); await tab.locator('[data-action="logOutNow"]').click(); await tab.waitForURL((u) => u.pathname === '/' && !u.search);
  const bodies = tickets(page); await page.bringToFront(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator(ASK)).toHaveCount(0); expect(bodies.every((b) => b.notHim === true)).toBe(true);
});
test('MCSA takes long to say who is here: he reads that nothing has gone yet; then it goes, and that line goes', async ({ page }) => {
  await join(page); let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; }); await page.route('**/api/me', async (r) => { await held; await r.fallback(); });
  await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(STATUS)).toContainText('Nothing has been sent yet. We are checking who is signed in on this phone.');
  await page.setViewportSize({ width: 320, height: 640 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  let_go(); await expect(page.locator(STATUS)).toContainText(HIS, { timeout: 20_000 }); await expect(page.locator(STATUS)).not.toContainText(/Nothing has been sent yet|Saved on this phone/);
});
/** he signs in in another tab of the same phone */
const signsIn = async (page: Page, handle: string) => { const tab = await page.context().newPage(); await tab.goto('/signin'); await tab.fill('input[name="handle"]', handle); await tab.fill('input[name="passphrase"]', PASS); await submitForm(tab, tab.locator('form button')); await tab.waitForURL(/screen=home/); await tab.close(); };
test('he was asked while nobody was signed in, and signs in before he answers: he is still asked, as the man he is', async ({ page }) => {
  const { handle, bodies } = await asked(page, { out: true }); await page.clock.runFor(31_000); await page.unroute('**/api/me'); await online(page); await expect(page.locator(ASK)).toContainText('Nobody is signed in on this phone now.');
  await signsIn(page, handle); await page.bringToFront(); await settled(page, () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))));
  await expect(page.locator(ASK)).toContainText('They will see that it came from you'); await expect(page.locator(ASK)).not.toContainText('Nobody is signed in'); expect(bodies).toEqual([]);
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText(HIS); expect(bodies).toHaveLength(1);
});
test("he signs in again on the same page and his kept request goes: \"you're signed out\" goes with it", async ({ page }) => {
  const handle = await join(page); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(/not sent yet|We can't tell yet/, { timeout: 20_000 });
  await post(page, '/api/auth/signout', {}); await page.goto('/?screen=home'); await page.unroute('**' + TICKET); await page.waitForTimeout(1500);
  await signsIn(page, handle); await page.bringToFront(); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('online')); });
  await expect(page.locator(NOTICE)).toContainText('has reached the on-call team', { timeout: 20_000 }); await expect(page.locator(NOTICE)).not.toContainText(/signed out|Sign in/);
});
test('"you\'re signed out, something is saved" is on the screen of an open page, he signs in again, and MCSA asks for his yes first: that line goes, on HELP and in the notice', async ({ page }) => {
  for (const screen of ['home', 'help']) {
    const place = screen === 'home' ? page.locator(NOTICE) : page.locator('[data-host="older-request"]'); const handle = await join(page); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(/not sent yet|We can't tell yet/, { timeout: 20_000 });
    await settled(page, () => page.goto(`/?screen=${screen}`)); await page.waitForTimeout(800); await post(page, '/api/auth/signout', {}); await page.unroute('**' + TICKET); await page.evaluate(() => dispatchEvent(new Event('online'))); await expect(place).toContainText("You're signed out. Something is saved on this phone", { timeout: 20_000 });
    await signsIn(page, handle); expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: false })).toBe(200); const refused = page.waitForResponse((r) => r.url().endsWith(TICKET) && r.status() === 403, { timeout: 20_000 });
    await page.bringToFront(); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('online')); }); await refused; await expect(page.locator('body')).not.toContainText("You're signed out");
    await post(page, '/api/auth/signout', {}); await page.goto('/help'); await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; }));
  }
});
test('gate 19, 6: every timed check failed, and he comes back to the app later: MCSA is asked once more, and the question he was left with is put right', async ({ page }) => {
  const { bodies } = await asked(page, { out: true }); for (const s of [11_000, 31_000, 91_000]) await page.clock.runFor(s); await page.unroute('**/api/me');
  await settled(page, () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))); await expect(page.locator(ASK)).toContainText('It goes without your name'); expect(bodies, 'never by itself').toEqual([]);
});
