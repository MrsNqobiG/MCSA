import { test, expect, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';
import AxeBuilder from '@axe-core/playwright';

/** F42 (N38): log-out says what goes from this phone, and waits for his yes. It never says he is out when he is not. */
test.use({ viewport: { width: 320, height: 700 }, serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const panel = (page: Page) => page.locator('[data-host-screen="delete-logout"]');
const settings = (page: Page) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
const signedIn = async (page: Page) => (await (await page.request.get('/api/me')).json()).signedIn;
const clean = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})))); // a colour half-way through its fade is not what he reads
  expect((await panel(page).getByRole('heading').boundingBox())!.x).toBeGreaterThanOrEqual(16); // off the screen's edge
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('[data-host-screen="delete-logout"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function join(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'lo_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}
async function write(page: Page, words: string) {
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill(words);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
}

test('it counts what is only here; Stay keeps it all; Log out takes it and ends his sign-in', async ({ page }) => {
  await join(page); await write(page, 'First synthetic line.'); await write(page, 'Second synthetic line.');
  await settings(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(panel(page)).toContainText('You have 2 journal entries on this phone and nowhere else. Logging out deletes them for good.');
  await expect(panel(page).getByRole('heading')).toBeFocused();
  await expect(page.locator('.help-badge')).toBeVisible();
  await clean(page);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await clean(page);
  await page.getByRole('button', { name: 'Stay' }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator('[data-action="logOut"]')).toBeFocused();
  await page.goto('/journal'); await expect(page.locator('main')).toContainText('Second synthetic line.');
  expect(await signedIn(page)).toBe(true);
  await settings(page);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await signedIn(page)).toBe(false);
  await page.goto('/journal'); await expect(page.locator('main')).not.toContainText('synthetic line');
});

test('something not sent yet is counted', async ({ page }) => {
  await join(page); await settings(page);
  await page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue()));
  await page.goto('/?screen=privacy'); await page.locator('[data-action="c.toggle"]').nth(2).click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  await settings(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(panel(page)).toContainText("1 thing is still waiting on this phone. Logging out deletes it.");
  await expect(panel(page)).not.toContainText('nowhere else');
});

test('MCSA does not answer: the phone is cleared, he is told he is not out, and it ends when the app is next opened', async ({ page }) => {
  await join(page); await write(page, 'A synthetic line.'); await settings(page);
  await page.route('**/api/auth/signout', (r) => r.abort());
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect(panel(page).getByRole('heading', { name: 'This phone is cleared' })).toBeFocused();
  await expect(panel(page)).toContainText('your sign-in here has not ended yet');
  await clean(page);
  expect(await signedIn(page)).toBe(true);
  await page.unroute('**/api/auth/signout');
  const order: string[] = [];
  page.on('request', (r) => { const p = new URL(r.url()).pathname; if (p === '/api/me' || p === '/api/auth/signout') order.push(p); });
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/')]);
  expect(order.slice(0, 2)).toEqual(['/api/auth/signout', '/api/me']); // before anything asks who is here
  expect(await signedIn(page)).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
});

test('a log-out still owed never ends a newer sign-in, and ends an old one from any page', async ({ page }) => {
  await join(page); await page.evaluate(() => { localStorage.setItem('mcsa.out.v1', 'o'); document.cookie = 'mcsa_named=0123456789abcdef; path=/; secure'; });
  await settings(page); expect(await signedIn(page)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
  await page.context().clearCookies({ name: 'mcsa_named' });
  await page.evaluate(() => localStorage.setItem('mcsa.out.v1', 'o'));
  await page.goto('/settings/devices');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
  expect(await signedIn(page)).toBe(false);
});

/** the sign-out is on its way until `go()` */
const slow = async (page: Page) => { let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.continue().catch(() => {}); }); return () => go(); };

test('HELP while it is under way: the numbers stay until he leaves them, then the log-out finishes; Stay is not offered when it is too late', async ({ page }) => {
  await join(page); await write(page, 'A synthetic line.'); await settings(page);
  const go = await slow(page);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect(page.locator('[data-action="logOutNow"]')).toHaveText('One moment…');
  await expect(page.getByRole('button', { name: 'Stay' })).toHaveCount(0);
  await page.locator('.help-badge').click();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/auth/signout'));
  go(); await answered; await page.waitForTimeout(1500);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBe('w');
  await page.goto('/journal'); // he closed the app instead: the next page finishes it
  await page.waitForURL((u) => u.pathname === '/');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
  await page.goto('/journal'); await expect(page.locator('main')).not.toContainText('synthetic line');
});

test('signal comes back on an open page: he is signed out, never back in', async ({ page }) => {
  await join(page); await settings(page);
  await page.route('**/api/auth/signout', (r) => r.abort());
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.getByRole('link', { name: 'Close' }).click();
  await page.waitForURL((u) => u.pathname === '/'); await page.waitForLoadState('networkidle');
  let asked = 0; page.on('request', (r) => { if (r.url().endsWith('/api/me')) asked++; });
  await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(800);
  expect(asked).toBe(0); // still owed: the app does not even ask who is here
  await page.unroute('**/api/auth/signout');
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect.poll(() => signedIn(page)).toBe(false);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
});

test('signing in and recovering end the debt, keep the new sign-in, and lose nothing he typed', async ({ page }) => {
  const h = 'lr_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const codes = await page.evaluate(async (x) => (await (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).json()).recoveryCodes, h) as string[];
  const owed = () => page.evaluate(() => localStorage.setItem('mcsa.out.v1', 'o'));
  await owed(); await page.goto('/recover');
  await page.getByLabel('Handle').fill(h); await page.waitForTimeout(500);
  await expect(page.getByLabel('Handle')).toHaveValue(h);
  await page.locator('input[name="code"]').fill(codes[0]!);
  await page.locator('input[name="passphrase"]').fill('another horse battery');
  await page.locator('form[action="?/recover"] button').click();
  await expect(page.locator('[data-remaining]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
  await page.goto('/settings/devices'); await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await owed(); await page.goto('/signin');
  await page.getByLabel('Handle').fill(h); await page.locator('input[name="passphrase"]').fill('another horse battery');
  await page.locator('form button').first().click(); await page.waitForURL((u) => u.pathname !== '/signin');
  await page.goto('/settings/devices'); await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
});

for (const answered of [true, false]) test(`he asks for a person on HELP during a log-out, ${answered ? 'and the sign-out went through: he is told it did not go' : 'and nothing answers: the log-out stops and his request is kept'}`, async ({ page }) => {
  await join(page); await write(page, 'A synthetic line.');
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await settings(page); await page.waitForLoadState('networkidle');
  await page.route('**/api/crisis/tickets', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await (answered ? r.continue() : r.abort()).catch(() => {}); });
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.locator('.help-badge').click(); if (answered) await saysNoSignal(page); // so it is certain that nothing of it went
  await page.locator('[data-action="x.notSafe"], [data-action="notSafe"]').or(page.getByRole('button', { name: /not safe/i })).first().click();
  await expect(page.locator('.phone')).toContainText(answered ? /not sent yet/i : /not sent yet|Sending|Asking|tell yet/i); // a try still on its way at the sign-out is rightly "we can't tell"
  go();
  if (answered) await expect(page.locator('.phone')).toContainText(/signed out/i);
  await page.waitForTimeout(800);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
  if (answered) { await page.waitForURL((u) => u.pathname === '/' && !u.search); return; }
  await expect(page.getByText('Your request for a person is not finished, so nothing was deleted.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('mcsa.out.v1'))).toBeNull();
  await page.goto('/journal'); await expect(page.locator('main')).toContainText('A synthetic line.');
});

test('a new sign-in ends the old debt to the server, but the phone is still cleared as he was told', async ({ page }) => {
  await join(page); await page.evaluate(() => { localStorage.setItem('mcsa.old.scrap', 'his'); localStorage.setItem('mcsa.out.v1', 'ow'); document.cookie = 'mcsa_named=0123456789abcdef; path=/; secure'; });
  await settings(page);
  await expect.poll(() => page.evaluate(() => [localStorage.getItem('mcsa.out.v1'), localStorage.getItem('mcsa.old.scrap')])).toEqual([null, null]);
  expect(await signedIn(page)).toBe(true);
});

test('the panel can not be fetched and nothing answers: he is still asked, and still told', async ({ page }) => {
  await join(page); await settings(page); await page.waitForLoadState('networkidle');
  await page.route('**/*.js', (r) => r.abort()); await page.route('**/api/auth/signout', (r) => r.abort());
  page.once('dialog', (d) => { expect(d.message()).toContain('deletes them for good'); void d.accept(); });
  await page.locator('[data-action="logOut"]').click();
  await expect(page.getByText("This phone is cleared, but MCSA didn't answer")).toBeVisible();
});

// F131 (the supervisor's review of PR 5): a log-out or an account deletion clears every man's journal and goals on a shared phone.
// Both panels said so before he confirmed. F135 (operator, 25 Dec): a log-out now clears only the leaving man's records, so only
// "Delete your data", which still clears the whole phone, says it. A man alone on his phone is not told about anybody else.
test('on a phone two men have used, "Delete your data" says the other man\'s journal and goals go too; log-out does not, because they stay', async ({ page, context }) => {
  await join(page); await write(page, 'The first man\'s synthetic line.');
  await settings(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(panel(page)).toContainText('Logging out deletes');
  await expect(panel(page).locator('[data-others]')).toHaveCount(0);
  await context.clearCookies(); // his sign-in ends without a log-out, and his journal stays on the phone
  await join(page); await write(page, 'The second man\'s synthetic line.');
  await settings(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(panel(page).locator('[data-others]')).toHaveCount(0); // F135: his log-out no longer touches the other man's records, so it says nothing about him
  await expect(panel(page)).toContainText('Everything else MCSA kept on this phone for you goes too');
  await clean(page);
  await page.goto('/?screen=privacy');
  await page.locator('[data-action="deleteData"]').click();
  await expect(page.locator('[data-host-screen="delete-confirm"] [data-others]')).toContainText('Another man has signed in on this phone too.');
  await page.evaluate(() => Promise.all(document.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => {})))); // a colour half-way through its fade is not the colour he reads
  expect((await new AxeBuilder({ page }).include('[data-host-screen="delete-confirm"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('F206: a delete that is still waiting when the page leaves is not forgotten: the next open finishes it', async ({ page, context }) => {
  await join(page);
  // another tab holds his messages store and does not let go, as a slow phone would
  const other = await context.newPage(); await other.goto('/help');
  await other.evaluate(() => new Promise<void>((done, no) => {
    const r = indexedDB.open('mcsa-messages', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); };
    r.onerror = () => no(r.error); r.onsuccess = () => { (globalThis as { held?: IDBDatabase }).held = r.result; done(); };
  }));
  const listed = () => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'mcsa-messages')), owed = () => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
  await settings(page);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await signedIn(page)).toBe(false);
  await page.waitForTimeout(3500); // the page that opened waits its own 3 s too
  expect([await listed(), await owed()]).toEqual([true, 'w']); // still there, and still written down
  await page.reload(); // he opens the app again: it is still waiting
  await page.waitForTimeout(3500); expect(await owed()).toBe('w');
  await other.close(); // now it can finish, with the page still open
  await expect.poll(owed).toBeNull(); expect(await listed()).toBe(false);
});
