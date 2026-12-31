import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
import { submitForm } from './targets';

/**
 * "I'm not safe right now" on a phone that remembers a sign-in, while MCSA can't say who is signed in (the fifteenth review). He is asked at once,
 * because his switch can't be known. If the answer comes within 30 seconds (config/crisis-retry.v0.json) that press goes by itself; later the
 * question stays until he answers. Before this the question went away by itself and nobody was told.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ page }) => { test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const TICKET = '/api/crisis/tickets', STATUS = '[data-host="ticket-status"]', ASK = '[data-host="ask-now"]', NOTICE = '[data-host-screen="queued"]', PASS = 'correct horse battery';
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
  await page.goto('/?screen=crisis'); const bodies = tickets(page); await page.locator('[data-action="crisisNotSafe"]').click();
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
test('another man has signed in meanwhile: that press does not go as his', async ({ page }) => {
  const { bodies } = await asked(page), other = 'pc_' + Math.random().toString(36).slice(2, 10);
  expect(await post(page, '/api/auth/signup', { handle: other, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  await page.unroute('**/api/me'); await back(page, 11_000); await page.clock.runFor(5000); expect(bodies.filter((b) => !b.notHim)).toEqual([]);
});
test('he has logged out in another tab, and this one could not check who is here: his press goes at once, without his name', async ({ page, context }) => {
  await join(page); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.waitForTimeout(1700);
  const tab = await context.newPage(); await settled(tab, () => tab.goto('/?screen=settings')); await tab.locator('[data-action="logOut"]').click(); await tab.locator('[data-action="logOutNow"]').click(); await tab.waitForURL((u) => u.pathname === '/' && !u.search);
  const bodies = tickets(page); await page.bringToFront(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator(ASK)).toHaveCount(0); expect(bodies.every((b) => b.notHim === true)).toBe(true);
});
test('MCSA takes long to say who is here: he reads that nothing has gone yet; then it goes, and that line goes', async ({ page }) => {
  await join(page); let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; }); await page.route('**/api/me', async (r) => { await held; await r.fallback(); });
  await page.goto('/?screen=crisis'); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(STATUS)).toContainText('Nothing has been sent yet. We are checking who is signed in on this phone.');
  await page.setViewportSize({ width: 320, height: 640 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  let_go(); await expect(page.locator(STATUS)).toContainText(/Sent to the on-call team|Saved on this phone/, { timeout: 20_000 }); await expect(page.locator(STATUS)).not.toContainText('Nothing has been sent yet');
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
  const handle = await join(page); await page.route('**' + TICKET, (r) => r.abort('internetdisconnected')); await page.goto('/?screen=crisis'); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(STATUS)).toContainText(/not sent yet|We can't tell yet/, { timeout: 20_000 });
  await post(page, '/api/auth/signout', {}); await page.goto('/?screen=home'); await page.unroute('**' + TICKET); await page.waitForTimeout(1500);
  await signsIn(page, handle); await page.bringToFront(); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('online')); });
  await expect(page.locator(NOTICE)).toContainText('has reached the on-call team', { timeout: 20_000 }); await expect(page.locator(NOTICE)).not.toContainText(/signed out|Sign in/);
});
