import { test, expect, type Page } from '@playwright/test';
import { submitForm } from './targets';

/** F37: a session ends by itself and another man signs in on the same phone. Neither sees what the other wrote for himself. */
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const name = () => 'sp_' + Math.random().toString(36).slice(2, 10);
const join = async (page: Page, handle: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
};
const signIn = async (page: Page, handle: string) => {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form button'));
};
/** F42: until the clearing is crossed off, every page sends him to the app first, so the log-out is not over when only the address has changed */
const loggedOut = (page: Page) => page.waitForFunction(() => location.pathname === '/' && !location.search && !localStorage.getItem('mcsa.out.v1'));
const signOutClean = async (page: Page) => {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await loggedOut(page);
};
const whose = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}') as { now: number; men: string[] });
const home = async (page: Page, men: number, now: number) => { await page.goto('/?screen=home'); await expect.poll(async () => { const w = await whose(page); return [w.men.length, w.now]; }).toEqual([men, now]); };
const write = async (page: Page, words: string) => {
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill(words);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
};

test('the next man starts with an empty journal; the first finds his own again; his log-out clears only his', async ({ page }) => {
  test.setTimeout(90_000);
  const a = name(), b = name();
  await write(page, 'Written before anyone signed in');
  await join(page, a); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  await page.context().clearCookies(); // his session ended by itself; he never logged out

  await join(page, b); await home(page, 2, 1);
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await write(page, 'Words of the second man');
  await expect(page.locator('main')).toContainText('Words of the second man');
  await expect(page.locator('main')).not.toContainText('Words of the first man');
  await expect(page.locator('main')).not.toContainText('Written before anyone signed in');
  expect(JSON.stringify(await whose(page))).not.toContain(a);

  await page.context().clearCookies();
  await page.goto('/signin');
  await page.fill('input[name="handle"]', a);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form button'));
  await home(page, 2, 0);
  await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Words of the first man');
  await expect(page.locator('main')).toContainText('Written before anyone signed in');
  await expect(page.locator('main')).not.toContainText('Words of the second man');

  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await loggedOut(page);
  // F135 (operator, 25 Dec): his log-out clears his own records, and the other man's stay his
  await expect.poll(() => page.evaluate(async () => ((await indexedDB.databases()) ?? []).map((d) => d.name).filter((n) => n?.startsWith('mcsa-journal')))).toEqual(['mcsa-journal~1']);
  expect(JSON.stringify(await whose(page))).not.toContain(a);
  await page.goto('/journal'); // nobody is signed in: neither man's words are shown
  await expect(page.locator('main')).not.toContainText('Words of the');
  await signIn(page, b); await home(page, 2, 1);
  await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Words of the second man');
  await expect(page.locator('main')).not.toContainText('Words of the first man');
  await signOutClean(page);
  await signIn(page, a); await home(page, 1, 0); // the first man is back on a phone nobody keeps anything on now
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await expect(page.locator('main')).not.toContainText('Words of the');
  await expect(page.locator('main')).not.toContainText('Written before anyone signed in');
});

// F135: the phone was too slow to delete his records before he was told he is out (log-out stops waiting after 3 s).
// They are then deleted before anything in that place is opened again, whoever opens it.
test('records a log-out could not delete in time are deleted before the next man can be given them', async ({ page }) => {
  test.setTimeout(90_000);
  const a = name(), b = name(), c = name();
  await join(page, a); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  await page.context().clearCookies();
  await join(page, b); await home(page, 2, 1);
  await write(page, 'Words of the second man');
  // what a log-out leaves when the delete did not finish: his place is nobody's, marked as still to be cleared, his records still there
  await page.context().clearCookies();
  await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1')!); w.men[1] = ''; w.gone = [1]; localStorage.setItem('mcsa.whose.v1', JSON.stringify(w)); });
  await join(page, c); await home(page, 2, 1); // the new man is given the place that was left
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await expect(page.locator('main')).not.toContainText('Words of the second man');
  await write(page, 'Words of the third man');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.whose.v1')!).gone)).toEqual([]);
});

test('the first man asked to delete everything and the reply was lost; when the next man signs in, only the first man\'s journal goes', async ({ page }) => {
  test.setTimeout(90_000);
  const a = name(), b = name(), ref = 'r'.repeat(24) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  await join(page, a); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  expect(await page.evaluate(async (r) => (await fetch('/api/me/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: 'DELETE', ref: r, passphrase: 'correct horse battery' }) })).status, ref)).toBe(200);
  await page.context().clearCookies();
  await join(page, b); await home(page, 2, 1);
  await write(page, 'Words of the second man');
  await page.evaluate((v) => localStorage.setItem('mcsa.leaving.v1', v), `${ref} ${a}`);
  await page.goto('/?screen=home');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.leaving.v1'))).toBeNull();
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n?.startsWith('mcsa-journal')))).toEqual(['mcsa-journal~1']);
  await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Words of the second man');
});

test('a journal page left open by the first man never writes into the next man\'s: it starts again as his', async ({ page }) => {
  test.setTimeout(90_000);
  const a = name(), b = name();
  await join(page, a); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  const old = await page.context().newPage();
  await old.goto('/journal');
  await expect(old.locator('main')).toContainText('Words of the first man');
  await page.context().clearCookies();
  await join(page, b); await home(page, 2, 1);
  await expect(old.getByLabel('Write what you want')).toBeEnabled();
  await expect(old.locator('main')).not.toContainText('Words of the first man');
  await write(page, 'Words of the second man');
  await page.reload();
  await expect(page.locator('main')).toContainText('Words of the second man');
});

test('a man who signs in and goes straight to his journal, never opening Home, does not see the last man\'s', async ({ page }) => {
  test.setTimeout(90_000);
  const a = name(), b = name();
  await join(page, b); await page.context().clearCookies();
  await join(page, a); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  await page.context().clearCookies();
  await page.goto('/help');
  // the same step every way of signing in ends with; the page it leads to is not opened
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h + 'x', passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, b)).toBe(200);
  await page.request.get('/signin/next', { maxRedirects: 0 });
  await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Nothing written yet'); // the store has been read
  await expect.poll(async () => (await whose(page)).now).toBe(1);
  await expect(page.locator('main')).not.toContainText('Words of the first man');
  expect((await page.context().cookies()).map((c) => c.name)).not.toContain('mcsa_named');
});

test('a sixth man takes the place of the one who has been away longest, not of the one who signed in first', async ({ page }) => {
  test.setTimeout(90_000);
  await join(page, name()); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  await page.evaluate(() => {
    const w = JSON.parse(localStorage.getItem('mcsa.whose.v1')!), t = Date.now();
    localStorage.setItem('mcsa.whose.v1', JSON.stringify({ now: 0, men: [...w.men, 'b', 'c', 'd', 'e'], used: [t, t - 1000, t - 9000, t - 2000, t - 3000] }));
  });
  await page.context().clearCookies();
  await join(page, name()); await home(page, 5, 2);
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toContain('mcsa-journal');
});

test('the Delete page of the last man, still open, never deletes the next man\'s account', async ({ page }) => {
  const a = name(), b = name();
  await join(page, a); await page.context().clearCookies(); await join(page, b);
  const r = await page.evaluate(async (h) => { const x = await fetch('/api/me/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: 'DELETE', ref: 'q'.repeat(32), as: h }) }); return [x.status, (await x.json()).reason]; }, a);
  expect(r).toEqual([409, 'other_man']);
  expect(await page.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn)).toBe(true);
});

// F135 (found reading the change again): when the WHOLE phone is cleared and a delete does not finish, no list says whose the
// leftovers are. They must still go before the next man's first page, as they did before log-out kept the other men's records.
test('leftovers of a whole-phone clear that did not finish are never the next man\'s', async ({ page }) => {
  test.setTimeout(90_000);
  await join(page, name()); await home(page, 1, 0);
  await write(page, 'Words of the first man');
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear()); // the lists and the marker are gone; his store is still on the phone
  await join(page, name()); await home(page, 1, 0);
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await write(page, 'Words of the next man');
  await expect(page.locator('main')).not.toContainText('Words of the first man');
});

// G94 (found by the supervisor's review of PR 108): the app's "who is here?" is slow, and he joins before it is answered. Its late
// "nobody" took this phone's marker away again: what he had kept under it could no longer be proved his.
for (const when of ['after he has joined', 'while his sign-up is still on its way'] as const) test(`the first "who is here?" says "nobody" ${when}: what he keeps from then on is still there`, async ({ page }) => {
  test.setTimeout(90_000);
  const mark = () => page.evaluate(() => localStorage.getItem('mcsa.journal.mark.v1')), hold = () => { let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); return { go, held }; };
  const me = hold(), up = hold(); let asked = 0, late = 0, joining = false;
  await page.route('**/api/me', async (r) => { if (joining) return r.continue(); asked++; const got = await r.fetch(); await me.held; await r.fulfill({ response: got }); late++; });
  await page.route('**/api/auth/signup', async (r) => { const got = await r.fetch(); if (when !== 'after he has joined') await up.held; await r.fulfill({ response: got }); });
  await page.goto('/');
  await expect.poll(() => asked).toBeGreaterThan(0);
  await page.locator('[data-action="goRole"]').click(); await page.locator('[data-action="goPopiaMember"]').click(); await page.locator('[data-action="on28.skip"]').click();
  for (let i = 0; i < 3; i++) await page.locator('[data-action="pc.toggle"]').nth(i).click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', name()); await page.fill('input[name="passphrase"]', 'correct horse battery');
  joining = true; const sent = page.waitForRequest('**/api/auth/signup');
  await page.locator('[data-host-screen="join"] button.primary').click(); await sent;
  const codes = page.locator('[data-host-screen="codes"] .codes li');
  if (when === 'after he has joined') await expect(codes).toHaveCount(5);
  const his = await mark(); expect(his).toBeTruthy();
  me.go(); await expect.poll(() => late).toBe(asked); await page.waitForTimeout(300); // the page has read it
  up.go(); await expect(codes).toHaveCount(5);
  expect(await mark()).toBe(his);
  await write(page, 'Kept just after I joined');
  await page.reload();
  await expect(page.locator('main')).toContainText('Kept just after I joined');
  await home(page, 1, 0); await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Kept just after I joined');
  expect(await mark()).toBe(his);
});
