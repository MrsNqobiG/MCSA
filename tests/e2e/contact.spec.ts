import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openGate } from './gate';
import { signInAsSyntheticAdmin } from './targets';

/** F38 (ST-27): he writes to the team, a lost answer loses no words, an admin answers, and he reads it in the app. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('he writes, it is sent once, an admin answers it, he reads the answer and deletes it', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const words = 'The map froze ' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'cu_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/settings/about');
  await page.getByRole('link', { name: 'Contact us' }).click();
  await expect(page.getByRole('heading', { name: 'What you sent' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Nothing yet.');
  await clean(page);
  const box = page.getByRole('textbox', { name: 'Tell us what happened' }), go = page.getByRole('button', { name: 'Send', exact: true });
  await go.click();
  await expect(page.getByRole('alert')).toHaveText('Pick what it is about first.');
  await page.getByRole('radio', { name: 'A person' }).check();
  await expect(page.locator('main')).toContainText('use Report on his post or his page');
  await page.getByRole('radio', { name: "Something's broken" }).check();
  await box.fill('I want to end it all');
  await expect(page.getByRole('complementary', { name: 'Help is available' })).toBeVisible();
  await box.fill(words);
  // the note arrives but the answer is lost: his words stay, and sending again counts once
  await page.route('**/api/contact', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch(); await r.abort(); });
  await go.click();
  await expect(page.getByText('Not sent yet. It is kept on this phone and goes when there is signal.')).toBeFocused();
  await expect(box).toHaveValue('');
  const mine = page.locator('main li');
  await expect(mine).toHaveCount(1); // the server has it, so the phone stops keeping it: never shown twice
  await page.unroute('**/api/contact');
  await expect(mine).toContainText('Waiting for a person.');

  const ad = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  expect((await page.goto('/admin/contact'))?.status()).toBe(403);
  test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — the staff half DID NOT RUN');
  await ad.goto('/admin');
  await ad.getByRole('link', { name: /Messages to the team/ }).click();
  const li = ad.locator('li', { hasText: words });
  await expect(li).toBeVisible(); // the page the link opens is up before it is checked
  await clean(ad);
  await li.getByRole('textbox').fill('Thanks. It is fixed.\nTell us if it comes back.');
  await li.getByRole('button', { name: 'Send answer' }).click();
  await expect(ad.getByRole('status')).toHaveText('Sent. He sees it in the app.');
  await expect(li).toHaveCount(0);

  await page.goto('/settings/contact');
  await expect(mine).toContainText('Thanks. It is fixed.');
  await clean(page);
  await mine.getByRole('button', { name: /^Delete/ }).click();
  await mine.getByRole('button', { name: /^Yes, delete it for good/ }).click();
  await expect(page.locator('main')).toContainText('Nothing yet.');
  await page.reload();
  await expect(page.locator('main')).toContainText('Nothing yet.');

  // it landed, he saw no answer at all, and he takes it back: the server has none of it
  await page.route('**/api/contact', async (r) => { if (r.request().method() === 'POST') await r.fetch(); await r.abort(); });
  await page.getByRole('radio', { name: "Something's broken" }).check();
  await box.fill('I want to end it all'); await go.click();
  await expect(page.getByRole('complementary', { name: 'Help is available' })).toContainText('Those words sound heavy. A real person is one tap away.');
  await expect(mine).toHaveCount(1);
  await page.getByRole('button', { name: /^Take back/ }).click();
  await expect(page.getByText('If it had already reached us, it is deleted as soon as there is an answer.')).toBeVisible();
  await expect(mine).toHaveCount(0);
  await page.unroute('**/api/contact');
  await page.goto('/settings/about');
  const left = () => page.evaluate(async () => (await (await fetch('/api/contact')).json()).notes.length);
  await expect.poll(left).toBe(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull();
  expect(await left()).toBe(0);

  // a page left open by, or a note that waited for, another man is refused
  const status = (method: string, body: object) => page.evaluate(async ([m, b]) => (await fetch('/api/contact', { method: m as string, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [method, body] as const);
  const ref = '3f0a1b6e-5c1d-4d7e-9a53-0d4c8f1b2a11';
  expect(await status('POST', { ref, topic: 'idea', words: 'x', as: 'somebody_else' })).toBe(409);
  expect(await status('DELETE', { ref, as: 'somebody_else' })).toBe(409);
  // five may wait for an answer; the sixth stays on the phone, says so, and goes from this page when there is room
  for (let i = 0; i < 5; i++) expect(await status('POST', { ref: ref.slice(0, -1) + (i + 2), topic: 'idea', words: 'note ' + i })).toBe(200);
  await page.goto('/settings/contact');
  await page.getByRole('radio', { name: 'An idea' }).check(); await box.fill('the sixth'); await go.click();
  await expect(page.getByText('Five of yours are waiting for an answer.')).toBeVisible();
  await expect(mine).toHaveCount(6);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull(); // no other page keeps asking
  await mine.filter({ hasText: 'note 0' }).getByRole('button').click(); await mine.filter({ hasText: 'note 0' }).getByRole('button').click();
  await expect(mine).toHaveCount(5);
  await page.reload();
  await expect.poll(left).toBe(5);
  await expect(mine.filter({ hasText: 'the sixth' })).toContainText('Waiting for a person.');
});

test('only an admin reads the desk: a member and a moderator are refused', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const { default: pg } = await import('pg');
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const h = 'cu_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  await page.evaluate(async (x) => fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) }), h);
  for (const role of ['member', 'moderator']) {
    await sql.query('UPDATE operational.accounts SET role = $2 WHERE handle = $1', [h, role]);
    expect((await page.goto('/admin/contact'))?.status(), role).toBe(403);
  }
  await sql.end();
});

test('signed out he is asked to sign in, and a failed load says so and can be tried again', async ({ page }) => {
  await page.goto('/settings/contact');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await clean(page);
  await page.route('**/api/contact', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'error');
  await clean(page);
  await page.unroute('**/api/contact');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
});

test('with no signal the page opens, what he writes waits encrypted, can be taken back, and goes by itself once', async ({ page: probe, browser, browserName }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const gate = await openGate(), chromium = browserName === 'chromium';
  const ctx = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 700 } }), page = await ctx.newPage();
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'cu_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/messages');
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'A21');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => !!(await caches.match('/settings/contact')))).toBe(true);
  gate.cut(); if (chromium) await ctx.setOffline(true);
  await page.goto('/settings/contact');
  await expect(page.locator('main')).toContainText("We can't show what you sent before without signal.");
  await clean(page);
  const say = async (words: string) => {
    await page.getByRole('radio', { name: 'An idea' }).check();
    await page.getByRole('textbox', { name: 'Tell us what happened' }).fill(words);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.locator('main li').filter({ hasText: words })).toContainText('Not sent yet');
  };
  await say('Keep this one'); await say('Not this one');
  await page.getByRole('button', { name: /^Take back/ }).nth(1).click();
  await expect(page.getByText('Taken back. It was not sent.')).toBeVisible(); // the first one got no answer, so this one was never tried
  await expect(page.locator('main li')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('main li')).toContainText('Keep this one');
  const raw = await page.evaluate(() => new Promise<string>((ok, no) => { const o = indexedDB.open('mcsa-messages'); o.onupgradeneeded = () => o.transaction?.abort(); /* never make an empty store ourselves (F81) */ o.onerror = () => no(new Error('the app has not made this store')); o.onsuccess = () => { const db = o.result, q = db.transaction('entries').objectStore('entries').getAll(); q.onsuccess = () => { ok(q.result.map((r: { ct: Uint8Array }) => new TextDecoder().decode(r.ct)).join('|') + '#' + q.result.length); db.close(); }; }; }));
  expect(raw).toMatch(/#[1-9]/); expect(raw).not.toContain('Keep this one');
  gate.restore(); if (chromium) await ctx.setOffline(false);
  // from any page, without opening this one
  await page.goto('/settings/about');
  await expect.poll(() => page.evaluate(async () => (await (await fetch('/api/contact')).json()).notes?.map((n: { words: string }) => n.words))).toEqual(['Keep this one']);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull();
  await ctx.close(); await gate.close(); void probe;
});

for (const can of [true, false]) test(`L942: a note of his that does not open, and our server ${can ? 'can' : 'can not'} take a new one: he is ${can ? '' : 'not '}asked to write it again`, async ({ page }) => {
  await page.route('**/api/contact', (r) => r.fulfill({ json: { ok: true, me: 'synthetic', canWrite: can, notes: [{ lost: true, forGood: false }, { lost: true, forGood: true }].map((n, i) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, ref: `00000000-0000-4000-8000-00000000001${i}`, topic: 'other', at: '2026-12-20T08:00:00.000Z', words: 'SYNTH', answer: null, answeredAt: null, ...n })) } }));
  await page.goto('/settings/contact'); await expect(page.locator('main li')).toHaveCount(2); const again = page.getByText(/write it again/), later = page.getByText("We can't take a new one now either. Please try later.");
  await expect(again).toHaveCount(can ? 2 : 0); await expect(later).toHaveCount(can ? 0 : 2);
});
