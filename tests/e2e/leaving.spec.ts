import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/** F34 (N36, N104): he leaves, sees what he gave if he wants to, answers without his name, and can still come back and keep his account. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
let sql: pg.Client;
test.beforeAll(async () => { if (process.env.PG_URL_OWNER) { sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect(); } });
test.afterAll(async () => { await sql?.end(); });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return r.status; }, [url, body] as const);

test('he deletes his account, says goodbye, comes back in time and keeps it', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const me = 'lv_' + Math.random().toString(36).slice(2, 10), words = 'More talks at night ' + me.slice(3, 9);
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  expect(await post(page, '/api/posts', { roomId: 'father', body: 'One thing I gave' })).toBe(200);
  await page.goto('/settings/keep-account');
  await expect(page.locator('main')).toContainText('Your account is not set to be deleted.');

  await page.goto('/?screen=privacy');
  await expect(page.locator('.app-notice')).toHaveCount(0);
  await page.locator('[data-action="deleteData"]').click();
  await expect(page.locator('[data-host-screen="delete-confirm"]')).toContainText('What is only on this phone, like your journal, goals and safety plan, goes now for good.');
  await expect(page.locator('[data-host-screen="delete-confirm"]')).not.toContainText('Sessions men have booked'); // L963: a member's bookings stay
  await page.locator('[data-host-screen="delete-confirm"] input[name="passphrase"]').fill('correct horse battery'); // SG3
  await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.locator('[data-host-screen="delete-done"]').getByRole('link', { name: 'Go on' }).click();
  await expect(page.getByRole('heading', { name: 'Goodbye' })).toBeVisible();
  await expect(page).toHaveURL(/\/goodbye$/); // nothing of his stays in the address
  await expect(page.locator('main')).not.toContainText('1 post you shared'); // only if he asks
  expect((await page.context().cookies()).map((c) => c.name)).not.toContain('mcsa_bye'); // taken out as the page opened
  await clean(page);
  await page.getByRole('button', { name: 'See what you gave' }).click();
  await expect(page.getByRole('list', { name: 'What you gave' })).toHaveText(/1 day you showed up\s*1 post you shared$/);
  await expect(page.getByRole('list', { name: 'What you gave' })).toBeFocused();
  // heavy words: help is offered, and he can still send
  const box = page.getByRole('textbox', { name: 'Anything we could do better?' });
  await box.fill('I want to end it all');
  await expect(page.getByRole('complementary', { name: 'Help is available' })).toContainText('You can still send them');
  await box.fill(words);
  await page.route('**/api/goodbye', (r) => r.abort());
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('main')).toContainText('Your words are still here.');
  await expect(box).toHaveValue(words);
  await page.unroute('**/api/goodbye');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Thank you. We have it, without your name.')).toBeFocused();
  await clean(page);
  expect(asked.some((u) => /\d-\d+-\d/.test(u) || u.includes('#'))).toBe(false); // his counts never travel in an address
  const row = JSON.stringify((await sql.query('SELECT * FROM operational.goodbye_answers WHERE body = $1', [words])).rows);
  expect(row).toContain(words); expect(row).not.toContain(me);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain(words);

  // an admin reads it, without a name, and removes it; a member can't
  expect((await page.goto('/admin/goodbyes'))?.status()).toBe(403);
  const ad = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  if (await signInAsSyntheticAdmin(ad)) {
    await ad.goto('/admin/goodbyes');
    const li = ad.locator('li', { hasText: words });
    await expect(li).toBeVisible(); await expect(ad.locator('main')).not.toContainText(me); await clean(ad);
    await li.getByRole('button', { name: /Remove/ }).click();
    await expect(ad.getByRole('status')).toHaveText('Removed for good.');
    await expect(li).toHaveCount(0);
  }

  // he changes his mind
  await page.goto('/signin');
  await page.fill('input[name="handle"]', me);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form button'));
  await expect(page).toHaveURL(/\/settings\/keep-account$/); // told at sign-in, whatever his role
  await page.goto('/?screen=privacy');
  await expect(page.locator('[data-leaving]')).toContainText('Your account is set to be deleted');
  await expect(page.locator('[data-action="deleteData"]')).toHaveCount(0);
  await page.goto('/?screen=home');
  const bar = page.locator('[data-notice="leaving"]');
  await expect(bar).toContainText('Your account is set to be deleted. You can still keep it.');
  await clean(page);
  await bar.getByRole('link', { name: 'Keep my account' }).click();
  const day = new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });
  await expect(page.locator('main')).toContainText(`It will be deleted after ${day}.`);
  await clean(page);
  await page.route('**/api/me/delete', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'Keep my account' }).click();
  await expect(page.getByRole('alert')).toContainText("we can't say if that was saved");
  await page.unroute('**/api/me/delete');
  await page.getByRole('button', { name: 'Keep my account' }).click();
  await expect(page.getByRole('heading', { name: 'Your account stays' })).toBeFocused();
  await expect(page.locator('main')).toContainText('What was only on your phone, like your journal and goals, went when you asked to delete.');
  expect((await sql.query('SELECT deletion_requested_at FROM operational.accounts WHERE handle = $1', [me])).rows[0].deletion_requested_at).toBeNull();
  await page.getByRole('link', { name: 'Back to the app' }).click();
  await expect(page).toHaveURL(/screen=home/); await page.waitForLoadState('networkidle');
  await expect(page.locator('.app-notice')).toHaveCount(0);
});

test('a deletion past its day says it can go at any time; one that has already gone says so', async ({ page }) => {
  await page.route('**/api/me/delete', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { ok: false, reason: 'too_late' } }) : r.fulfill({ json: { ok: true, deletesOn: '2026-12-01 08:00:00+00', overdue: true } })));
  await page.goto('/settings/keep-account');
  await expect(page.locator('main')).toContainText('It was due on 1 December 2026 and can go at any time now.');
  await page.getByRole('button', { name: 'Keep my account' }).click();
  await expect(page.getByRole('heading', { name: 'Your account is gone' })).toBeFocused();
  await clean(page);
});

test('a slow database never holds up the deletion he asked for: a moderator who comes back is told first', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const me = 'ls_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  const lock = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await lock.connect();
  try {
    await lock.query('BEGIN'); await lock.query('LOCK TABLE operational.goodbye_answers IN ACCESS EXCLUSIVE MODE');
    const started = Date.now();
    const r = await page.evaluate(async () => (await fetch('/api/me/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: 'DELETE', passphrase: 'correct horse battery' }) })).json());
    expect(r).toMatchObject({ ok: true });
    expect((await page.context().cookies()).map((c) => c.name)).not.toContain('mcsa_bye');
    expect(Date.now() - started).toBeLessThan(4000);
  } finally { await lock.query('ROLLBACK').catch(() => {}); await lock.end(); }
  const at = async () => (await sql.query('SELECT deletion_requested_at FROM operational.accounts WHERE handle = $1', [me])).rows[0].deletion_requested_at;
  expect(await at()).not.toBeNull();
  await sql.query(`UPDATE operational.accounts SET role = 'moderator' WHERE handle = $1`, [me]);
  await page.goto('/signin');
  await page.fill('input[name="handle"]', me);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form button'));
  await page.waitForURL((u) => u.pathname !== '/signin');
  await page.goto('/signin/next');
  await expect(page).toHaveURL(/\/(settings\/keep-account|mfa)/); // a second factor may come first; then this page
});

test('Goodbye opened by its address, and keep-account signed out: no question, no made-up numbers, a way to sign in', async ({ page }) => {
  await page.goto('/goodbye');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'plain');
  await expect(page.locator('textarea')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'See what you gave' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open the help numbers' })).toBeVisible();
  await clean(page);
  await page.goto('/settings/keep-account');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await clean(page);
  expect(await post(page, '/api/goodbye', { ticket: 'x'.repeat(32), words: 'hello' })).toBe(409);
});

test('L963: a professional is told first that his sessions are called off, then they are, and the man reads it without a reason', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'lp_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy();

    await e.goto('/?screen=privacy'); await e.locator('[data-action="deleteData"]').click();
    const box = e.locator('[data-host-screen="delete-confirm"]');
    await expect(box).toContainText('Sessions men have booked or asked for with you are called off now, and the men are told. Keeping your account later won\'t bring them back.'); await clean(e);
    const open = async () => (await sql.query(`SELECT status FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id WHERE a.handle = $1`, [man])).rows[0].status;
    expect(await open()).toBe('requested'); // nothing before he confirms
    await box.locator('input[name="passphrase"]').fill('correct horse battery'); await box.locator('button.primary').click();
    await expect(e.locator('[data-host-screen="delete-done"]')).toBeVisible(); expect(await open()).toBe('declined');
    const m = await mc.newPage(); await m.goto('/?screen=notifs');
    await expect(m.locator('body')).toContainText(expert || '-'); await expect(m.locator('body')).not.toContainText(/account is being deleted|deleted (his|their) account/i);
  } finally { await ec.close(); await mc.close(); }
});
