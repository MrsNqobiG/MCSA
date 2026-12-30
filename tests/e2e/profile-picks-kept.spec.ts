import { test, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import { signedInNoted } from './signed-in-noted';

/** F128 (N14): picks he could not save are not lost. They stay on his phone, go by themselves when the signal is back, and are still there after he leaves. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  await page.goto('/?screen=home');
  const handle = 'pk_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  await page.goto('/?screen=home');
  await signedInNoted(page);
  return { ctx, page, handle };
}
const stored = async (handle: string) => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query('select p.shown_province as province, p.languages from operational.accounts a left join operational.profiles p on p.account_id = a.id where a.handle = $1', [handle])).rows[0]; } finally { await db.end(); }
};
test.beforeEach(async ({ request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('picks made with no signal stay on his phone, are still there after he leaves, and are saved when he taps Save', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/profile/edit');
  const form = a.page.locator('[data-part="details"]'), status = form.getByRole('status');
  await form.getByLabel('Province').selectOption('Limpopo');
  await form.getByLabel('Setswana').check();
  await a.page.route('**/api/profile/details', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toContainText('kept on this phone');
  expect((await stored(a.handle))?.province ?? null).toBeNull(); // nothing reached MCSA
  await a.page.unroute('**/api/profile/details');

  await a.page.goto('/?screen=home');
  await a.page.goto('/profile/edit');
  await expect(form.getByLabel('Province')).toHaveValue('Limpopo');
  await expect(form.getByLabel('Setswana')).toBeChecked();
  await expect(status).toContainText('still on this phone');
  await expect(status).toContainText('Not saved yet');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toHaveText('Saved. Other men see this now.');
  const row = await stored(a.handle);
  expect(row.province).toBe('Limpopo'); expect(row.languages).toEqual(['Setswana']);

  // saved: nothing is offered again
  await a.page.goto('/profile/edit');
  await expect(form.getByLabel('Province')).toHaveValue('Limpopo');
  await expect(status).toHaveText('');
  await a.ctx.close();
});

test('with the page still open, kept picks go by themselves when the signal is back', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/profile/edit');
  const form = a.page.locator('[data-part="details"]'), status = form.getByRole('status');
  await form.getByLabel('Province').selectOption('Gauteng');
  await a.page.route('**/api/profile/details', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toContainText('kept on this phone');
  await a.page.unroute('**/api/profile/details');
  await a.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(status).toHaveText('Saved. Other men see this now.');
  expect((await stored(a.handle)).province).toBe('Gauteng');
  await a.ctx.close();
});

// F142 (the supervisor's review of PR 83): the page says only what it does, and nothing goes without his tap
test('he clears his province with no signal: the page says it is not saved, and only his own tap sends it', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  expect((await send(a.page, 'POST', '/api/profile/details', { province: 'Gauteng', languages: [] })).status).toBe(200);
  await a.page.goto('/profile/edit');
  const form = a.page.locator('[data-part="details"]'), status = form.getByRole('status');
  await form.getByLabel('Province').selectOption('');
  let posts = 0;
  a.page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/profile/details')) posts++; });
  await a.page.route('**/api/profile/details', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toContainText('If you leave this page, they are not saved until you come back here and tap Save.');
  await expect(status).not.toContainText('go when the signal is back');
  await a.page.unroute('**/api/profile/details');
  await a.page.goto('/?screen=home'); await a.page.goto('/profile/edit');
  await expect(status).toContainText('Not saved yet: tap Save.');
  await expect(form.getByLabel('Province')).toHaveValue('');
  posts = 0;
  await a.page.evaluate(() => window.dispatchEvent(new Event('online'))); // the signal comes and goes: old picks never overwrite what he may have chosen on another phone
  await a.page.waitForTimeout(700);
  expect(posts).toBe(0); expect((await stored(a.handle)).province).toBe('Gauteng');
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toHaveText('Saved. Neither one shows on your profile.');
  expect((await stored(a.handle)).province ?? null).toBeNull();
  await a.ctx.close();
});

test('page still open: only the picks he tapped Save on go by themselves, never a change he has not saved', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/profile/edit');
  const form = a.page.locator('[data-part="details"]'), status = form.getByRole('status');
  await form.getByLabel('Province').selectOption('Gauteng');
  await a.page.route('**/api/profile/details', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(status).toContainText('tap Save');
  await form.getByLabel('Province').selectOption('Limpopo'); // he is still choosing
  await a.page.unroute('**/api/profile/details');
  await a.page.evaluate(() => window.dispatchEvent(new Event('online'))); await a.page.waitForTimeout(700);
  expect((await stored(a.handle))?.province ?? null).toBeNull();
  await a.ctx.close();
});

// Log out wipes them with the rest: they sit in mcsa-drafts, which tests/unit/box-drafts.test.ts holds on the PRIVATE_DBS list.
