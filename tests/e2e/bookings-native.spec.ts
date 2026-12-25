import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';
import pg from 'pg';

/**
 * N29 /bookings, HP-26 /bookings/confirmation, HP-28 /bookings/change on the real /api/bookings (reviewed from
 * Gemini batch 02). Signed out: an honest line, help first. With the database: a member's real booking shows on
 * N29, opens on HP-26, and is really cancelled from HP-28 (confirmed by the API). axe + 320 px on each page.
 */
async function shell(page: Page, code: string, used = false) { // used: he has already moved on this page, so Tab does not start at the top
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  if (!used) await page.keyboard.press('Tab');
  if (!used) await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

test('N29 signed out says so and sends nothing but the read', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/bookings');
  await expect(page.locator('main[data-screen-code="N29"]')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('main')).toContainText('Help never needs an account');
  await shell(page, 'N29');
  expect(writes).toEqual([]);
});

test('N29 → HP-26 → HP-28: a real booking is listed, opened and cancelled', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const exCtx = await browser.newContext();
  const expertHandle = await signInAsSyntheticExpert(await exCtx.newPage());
  await exCtx.close();
  expect(expertHandle).toBeTruthy();

  await page.setViewportSize({ width: 320, height: 640 });
  const member = 'bn_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Math.floor(Math.random() * 6)];
  const time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
  const made = await page.evaluate(async ({ h, ex, day, time }) => {
    const su = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    const bk = await fetch('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expertHandle: ex, mode: 'Text', day, time }) });
    return { su: su.status, bk: bk.status, body: await bk.json() };
  }, { h: member, ex: expertHandle as string, day, time });
  expect(made.su).toBe(200);
  expect(made.bk, JSON.stringify(made.body)).toBe(200);

  await page.goto('/bookings');
  await expect(page.locator('main[data-screen-code="N29"]')).toHaveAttribute('data-state', 'ok');
  await expect(page.locator('main')).toContainText(expertHandle as string);
  await shell(page, 'N29');

  await page.locator(`a[href="/bookings/confirmation?id=${made.body.id}"]`).click();
  await expect(page.locator('main[data-screen-code="HP-26"]')).toHaveAttribute('data-booking-status', 'requested');
  await shell(page, 'HP-26');

  await page.locator(`a[href="/bookings/change?id=${made.body.id}"]`).first().click();
  await shell(page, 'HP-28');
  await page.locator('main').getByRole('button', { name: 'Cancel session' }).click();
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel session' }).click();
  expect((await sent).status()).toBe(200);
  await expect(page.locator('main')).toContainText('Cancelled. No penalty.');

  const mine = await (await page.request.get('/api/bookings')).json();
  expect(mine.bookings.find((b: { id: string }) => b.id === made.body.id)?.status).toBe('cancelled');
});

/** a real booking with the synthetic professional; `confirmed` through his own API */
async function booked(page: Page, ex: Page, expertHandle: string, confirm: boolean) {
  const member = 'bf_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, member)).toBe(200);
  const headers = { origin: new URL(page.url()).origin };
  let id = '';
  await expect.poll(async () => { // other tests book the same professional: take any free moment
    const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Math.floor(Math.random() * 6)], time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
    const j = await (await page.request.post('/api/bookings', { headers, data: { expertHandle, mode: 'Call', day, time } })).json(); id = j.id ?? ''; return j.ok;
  }).toBe(true);
  const mine = async () => (await (await page.request.get('/api/bookings')).json()).bookings.find((b: { id: string }) => b.id === id);
  if (confirm) expect((await ex.request.post('/api/expert/bookings', { headers, data: { id, decision: 'confirmed', startsAt: (await mine()).startsAt } })).status()).toBe(200);
  return { id, member, mine, headers };
}
async function setup(page: Page, browser: import('@playwright/test').Browser) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  const ex = await (await browser.newContext()).newPage();
  const handle = (await signInAsSyntheticExpert(ex)) as string; expect(handle).toBeTruthy();
  return { ex, handle };
}

test('F21, HP-26, HP-27, HP-28, HP-31: two questions once, reminders saved, a new time in one step, honest when it fails', async ({ page, browser }) => {
  const { ex, handle } = await setup(page, browser);
  const { id, mine } = await booked(page, ex, handle, true);
  await page.goto(`/bookings/confirmation?id=${id}`);
  await expect(page.locator('main')).toHaveAttribute('data-booking-status', 'confirmed');
  await page.getByRole('link', { name: 'Two quick questions' }).click();
  await shell(page, 'HP-31', true);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Pick an answer, or skip.')).toBeVisible();
  await page.getByRole('radio', { name: 'Yes' }).check(); await page.getByRole('radio', { name: 'Finding the time' }).check();
  await page.route('**/api/bookings', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Nothing changed. Try again in a moment.')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Finding the time' })).toBeChecked();
  await page.unrouteAll(); await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'N29');
  expect((await mine()).askFirst).toBe(false);
  await page.goto(`/bookings/confirmation?id=${id}`);
  await expect(page.getByRole('link', { name: 'Add reminders' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Two quick questions' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Add reminders' }).click();
  await page.getByRole('switch', { name: 'The day before' }).click();
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await shell(page, 'HP-27', true);
  expect(await mine()).toMatchObject({ remindDay: true, remindHour: false });
  // a second switch moved while the first is still being saved: both are saved
  await page.route('**/api/bookings', async (r) => { if (r.request().method() === 'POST') await new Promise((f) => setTimeout(f, 700)); await r.continue(); });
  await page.getByRole('switch', { name: 'The day before' }).click(); await page.getByRole('switch', { name: 'In the last hour' }).click();
  await expect.poll(mine).toMatchObject({ remindDay: false, remindHour: true });
  await expect(page.getByRole('switch', { name: 'In the last hour' })).toBeChecked();
  await page.unrouteAll();
  // back to "the day before" only, then no signal at all: what was saved last stays on screen
  await page.getByRole('switch', { name: 'In the last hour' }).click(); await page.getByRole('switch', { name: 'The day before' }).click();
  await expect.poll(mine).toMatchObject({ remindDay: true, remindHour: false }); await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await page.route('**/api/bookings', (r) => r.abort());
  await page.getByRole('switch', { name: 'In the last hour' }).click();
  await expect(page.getByText(/MCSA didn't answer/)).toBeVisible();
  await expect(page.getByRole('switch', { name: 'In the last hour' })).not.toBeChecked(); await expect(page.getByRole('switch', { name: 'The day before' })).toBeChecked();
  await page.unrouteAll();

  await page.goto(`/bookings/change?id=${id}`);
  await page.getByRole('button', { name: 'Change time' }).click();
  await expect(page.getByRole('heading', { name: 'Pick a new time' })).toBeFocused();
  await shell(page, 'HP-28', true);
  const was = (await mine()).startsAt, pick = page.getByRole('radio').last();
  await pick.check();
  await page.route('**/api/bookings', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { ok: false, reason: 'slot_taken' } }) : r.continue()));
  await page.getByRole('button', { name: 'Ask for this time' }).click();
  await expect(page.getByText(/That time was just taken/)).toBeVisible();
  expect((await mine()).startsAt).toBe(was);
  await page.unrouteAll(); await page.getByRole('radio').last().check();
  const to = (await page.getByRole('radio').last().getAttribute('value'))!.split('|')[1];
  await page.getByRole('button', { name: 'Ask for this time' }).click();
  await expect(page.getByText('Time changed. The professional still has to confirm the new time.')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('data-booking-status', 'requested');
  await expect(page.locator('main')).toContainText(to);
  expect((await mine()).startsAt).not.toBe(was);
  const desk = await (await ex.request.get('/api/expert/bookings')).json();
  expect(desk.bookings.find((b: { id: string }) => b.id === id)).toMatchObject({ status: 'requested', time: to });
  await ex.goto('/?screen=notifs'); await expect(ex.getByText(/moved his session\. New time to answer/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Cancel session' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel session' }).click();
  await expect(page.getByText('Session cancelled. No penalty.')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('data-booking-status', 'cancelled');
  await ex.context().close();
});

test('F21, HP-29, N29: after the session he can say how it was, change it and take it back; the professional never gets it', async ({ page, browser }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this leg DID NOT RUN');
  const { ex, handle } = await setup(page, browser);
  const { id, mine, member, headers } = await booked(page, ex, handle, true);
  const later = await booked(await (await browser.newContext({ baseURL: headers.origin })).newPage(), ex, handle, false);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  await db.query(`UPDATE operational.bookings SET starts_at = now() - (random() * interval '9 days') WHERE id = $1`, [id]); // its time has passed
  await db.query(`UPDATE operational.bookings SET created_at = now() - interval '50 hours' WHERE id = $1`, [later.id]); // 48 hours with no answer
  await db.end();
  await page.goto('/bookings');
  const past = page.getByRole('list', { name: 'Past and cancelled' });
  await expect(past).toContainText('This time has passed.');
  await shell(page, 'N29');
  await past.getByRole('link', { name: /How was it/ }).click();
  await page.getByRole('button', { name: 'Okay', exact: true }).click();
  await expect(page.getByText('Saved. Thank you.')).toBeVisible();
  await page.getByRole('button', { name: 'Listened' }).click();
  await expect(page.getByRole('button', { name: 'Listened' })).toHaveAttribute('aria-pressed', 'true');
  await shell(page, 'HP-29', true);
  expect(await mine()).toMatchObject({ rating: 'okay', chips: ['listened'] });
  expect(JSON.stringify(await (await ex.request.get('/api/expert/bookings')).json())).not.toMatch(/rating|listened/);
  await page.getByRole('button', { name: 'Take my answer back' }).click();
  await expect(page.getByText('Taken back.')).toBeVisible();
  expect(await mine()).toMatchObject({ rating: null, chips: [] });

  expect((await page.goto('/admin/sessions'))?.status()).toBe(403);
  const ad = await (await browser.newContext({ baseURL: headers.origin, viewport: { width: 320, height: 640 } })).newPage();
  test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this leg DID NOT RUN');
  await ad.goto('/admin/sessions');
  await expect(ad.getByRole('heading', { name: 'Waiting more than 48 hours' })).toBeVisible();
  await expect(ad.locator('main')).toContainText(handle);
  await expect(ad.locator('main')).not.toContainText(member); await expect(ad.locator('main')).not.toContainText(later.member);
  await shell(ad, 'AD-SESSIONS');
});

test('HP-30: he shares how it went in one place he picks, sees who will see it, and never names the professional', async ({ page, browser }) => {
  const { ex, handle } = await setup(page, browser);
  await page.setViewportSize({ width: 320, height: 640 });
  const { headers } = await booked(page, ex, handle, true);
  const post = async (p: Page, url: string, data: unknown) => { const r = await p.request.post(url, { headers, data }); expect(r.status(), url).toBe(200); return r.json(); };
  await page.goto('/bookings/share');
  await expect(page.getByText('Nowhere to share it yet.', { exact: false })).toBeVisible(); await shell(page, 'HP-30');
  // a Fireside, and a brother he already talks to
  await post(page, '/api/rooms/join', { roomId: 'father' });
  const b = await (await browser.newContext({ baseURL: headers.origin })).newPage(), bro = 'hb_' + Math.random().toString(36).slice(2, 10);
  await b.goto('/help');
  expect(await b.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, bro)).toBe(200);
  await post(page, '/api/posts', { roomId: 'father', body: 'one' }); const top = await post(page, '/api/posts', { roomId: 'father', body: 'two' });
  await post(b, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.postId });
  const asked = await post(page, '/api/dm/requests', { handle: bro, note: 'hi' }), { threadId } = await post(b, '/api/dm/requests/' + asked.requestId, { say: 'yes' });

  await page.reload(); await expect(page.getByLabel('Your words')).toHaveValue('Talking to someone helped me.');
  await shell(page, 'HP-30');
  const share = page.getByRole('button', { name: 'Share' });
  await share.click(); await expect(page.getByText('Pick where it goes.')).toBeVisible();
  const mine = 'It helped me ' + Math.random().toString(36).slice(2, 10);
  await page.getByLabel('Your words').fill(`${mine}, thanks ${handle}`);
  await page.getByRole('radio', { name: 'The Majita wall' }).check();
  await expect(page.locator('.who')).toContainText('every man on MCSA'); await expect(page.locator('.who')).toContainText('It shows you got help.');
  await share.click(); await expect(page.getByText(/That has the name of a professional you booked/)).toBeVisible();
  // F109: the Fireside with no signal. It is kept on this phone, nothing is on the server, and it goes by itself from Home, once
  const inRoom = async (words: string) => ((await (await page.request.get('/api/rooms/father/posts')).json()).posts as { id: string; body: string }[]).filter((x) => x.body === words);
  await page.getByLabel('Your words').fill(mine);
  await page.getByRole('radio', { name: 'A Fireside' }).check(); await expect(page.locator('.who')).toContainText('any man who opens');
  await page.route('**/api/posts', (r) => r.abort());
  await share.click(); await expect(page.getByRole('heading', { name: /^Not shared yet\. It is kept on this phone/ })).toBeFocused();
  expect(await inRoom(mine)).toHaveLength(0);
  await page.unrouteAll(); await page.getByRole('link', { name: 'Go to Home' }).click();
  await expect.poll(async () => (await inRoom(mine)).length, { timeout: 20_000 }).toBe(1);
  // the answer is lost on the way back: it did land, the phone tries again, and it is still there once
  const lost = mine + ' again';
  await page.goto('/bookings/share'); await page.getByLabel('Your words').fill(lost); await page.getByRole('radio', { name: 'A Fireside' }).check();
  await page.route('**/api/posts', async (r) => { await r.fetch(); await r.abort(); });
  await share.click(); await expect(page.getByRole('heading', { name: /^Not shared yet/ })).toBeVisible();
  await page.unrouteAll(); await page.getByRole('link', { name: 'Go to Home' }).click();
  await page.waitForTimeout(3000); expect(await inRoom(lost)).toHaveLength(1);
  // the server says no: he is told why, his words stay in the box, and nothing is left waiting on the phone
  await page.goto('/bookings/share'); await page.getByLabel('Your words').fill(mine + ' no'); await page.getByRole('radio', { name: 'The Majita wall' }).check();
  await page.route('**/api/posts', (r) => r.fulfill({ status: 403, json: { ok: false, reason: 'paused', message: 'Not posted: a moderator paused your posting in this room for now. Your words are still here.' } }));
  await share.click(); await expect(page.getByText(/a moderator paused your posting/)).toBeVisible(); await expect(page.getByLabel('Your words')).toHaveValue(mine + ' no');
  await page.unrouteAll(); await page.goto('/?screen=home'); await page.waitForTimeout(2500); expect(await inRoom(mine + ' no')).toHaveLength(0);
  // with signal it is shared at once
  const now = mine + ' now';
  await page.goto('/bookings/share'); await page.getByLabel('Your words').fill(now); await page.getByRole('radio', { name: 'A Fireside' }).check(); await share.click();
  await expect(page.getByRole('heading', { name: 'Shared.' })).toBeFocused();
  await page.getByRole('link', { name: 'See it' }).click(); await expect(page.getByText(now)).toBeVisible();
  // F108: the words carry one link, to Help (he came from a session, not a tool); the server kept a fixed mark, not an address
  await expect(page.locator('[data-share-card="help"]')).toHaveAttribute('href', '/help');
  await expect(page.locator('[data-share-card]')).toHaveCount(1);
  const shared = page.url().split('/posts/')[1];
  expect((await (await page.request.get('/api/posts/' + shared)).json()).post.card).toBe('help');
  // the one that waited kept its link too
  expect((await (await page.request.get('/api/posts/' + (await inRoom(mine))[0].id)).json()).post.card).toBe('help');
  // one brother, with no signal: it waits like any other message, then lands once
  await page.goto('/bookings/share'); await page.getByLabel('Your words').fill(mine + ' too'); await page.getByRole('radio', { name: 'One brother' }).check();
  await expect(page.locator('.who')).toContainText(`only ${bro}`);
  await page.route('**/api/dm/*', (r) => r.abort()); await share.click();
  await expect(page.getByRole('heading', { name: /Not sent yet/ })).toBeVisible();
  await page.unrouteAll(); await page.getByRole('link', { name: 'See it' }).click();
  await expect(page.locator('.words', { hasText: mine + ' too' })).toBeVisible();
  await expect.poll(async () => JSON.stringify(await (await b.request.get('/api/dm/' + threadId)).json()).split(mine + ' too').length - 1).toBe(1);
  // F108: the link waited on the phone with the words, and his brother sees it under them
  await b.goto('/messages/' + threadId);
  await expect(b.locator('li', { hasText: mine + ' too' }).locator('[data-share-card="help"]')).toHaveAttribute('href', '/help');
  await expect(b.locator('[data-share-card]')).toHaveCount(1); // the "hi" above it has none
  for (const theme of ['light', 'dark']) { // the link is readable in his brother's thread in both looks, at 320 px
    await b.setViewportSize({ width: 320, height: 640 }); await b.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), theme); await b.reload();
    await expect(b.locator('[data-share-card="help"]')).toBeVisible();
    expect((await new AxeBuilder({ page: b }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
    expect(await b.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }

  // F108: from a tool, the link goes to that tool; the page says so before he shares
  await page.goto('/bookings/share?tool=grounding');
  await expect(page.locator('[data-card-line]')).toContainText('to the tool');
  const tooled = 'The pause helped ' + Math.random().toString(36).slice(2, 10);
  await page.getByLabel('Your words').fill(tooled); await page.getByRole('radio', { name: 'A Fireside' }).check(); await share.click();
  await page.getByRole('link', { name: 'See it' }).click(); await expect(page.getByText(tooled)).toBeVisible();
  await expect(page.locator('[data-share-card="tool"]')).toHaveAttribute('href', '/better-man/tools/grounding');
  await shell(page, 'N8', true);
  // the server takes a fixed mark only: an address is refused, a tool this build does not have is dropped, and a reply never carries one
  expect((await page.request.post('/api/posts', { headers, data: { roomId: 'father', body: 'x', card: 'https://example.org' } })).status()).toBe(400);
  const none = await post(page, '/api/posts', { roomId: 'father', body: 'no such tool', card: 'tool:not-a-tool' });
  expect((await (await page.request.get('/api/posts/' + none.postId)).json()).post.card).toBeNull();
  const rep = await post(b, '/api/posts', { roomId: 'father', body: 'a reply with a mark', parentId: top.postId, card: 'help' });
  expect((await (await b.request.get('/api/posts/' + rep.postId)).json()).post.card).toBeNull();
  expect((await page.request.post('/api/dm/' + threadId, { headers, data: { body: 'x', card: 'tel:123' } })).status()).toBe(400);
  await ex.context().close(); await b.context().close();
});

test('HP-30 (F110): a share to his crew with no signal waits on the phone, lands once with its link, and his crew sees it', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  const me = 'hc_' + Math.random().toString(36).slice(2, 10), crew = 'k-' + crypto.randomUUID().replaceAll('-', '').slice(0, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, me)).toBe(200);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Share crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
    await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = $2`, [crew, me]);
    await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier) VALUES ($1, 'Share crew', 'A crew', false, true, 'crew')`, [crew]);
    await db.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [crew, me]);
    const saved = async (words: string) => (await db.query(`SELECT card FROM operational.posts WHERE room_id = $1 AND body = $2`, [crew, words])).rows;
    const words = 'The pause helped ' + Math.random().toString(36).slice(2, 10);
    await page.goto('/bookings/share?tool=grounding');
    await page.getByLabel('Your words').fill(words); await page.getByRole('radio', { name: 'My crew' }).check();
    await expect(page.locator('.who')).toContainText('Share crew');
    await page.route('**/api/posts', (r) => r.abort());
    await page.getByRole('button', { name: 'Share' }).click();
    await expect(page.getByRole('heading', { name: /^Not shared yet\. It is kept on this phone/ })).toBeFocused();
    expect(await saved(words)).toHaveLength(0);
    await page.unrouteAll(); await page.getByRole('link', { name: 'Go to Home' }).click();
    await expect.poll(async () => (await saved(words)).length, { timeout: 20_000 }).toBe(1);
    expect((await saved(words))[0].card).toBe('tool:grounding');
    await page.goto('/crews/' + crew);
    await expect(page.locator('.chat li', { hasText: words }).locator('[data-share-card="tool"]')).toHaveAttribute('href', '/better-man/tools/grounding');
    // with signal: at once, and "See it" opens his crew
    const now = words + ' now';
    await page.goto('/bookings/share'); await page.getByLabel('Your words').fill(now); await page.getByRole('radio', { name: 'My crew' }).check();
    await page.getByRole('button', { name: 'Share' }).click(); await expect(page.getByRole('heading', { name: 'Shared.' })).toBeFocused();
    await page.getByRole('link', { name: 'See it' }).click();
    await expect(page.locator('.chat li', { hasText: now }).locator('[data-share-card="help"]')).toHaveAttribute('href', '/help');
    expect(await saved(now)).toHaveLength(1);
  } finally { await db.end(); }
});

// F140 (the supervisor's review of PR 73): the draft on Home is his, whatever he shares from another page
test('a post he has begun on Home is still there after a share from another page, whether the share goes or is refused', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  const me = 'hd_' + Math.random().toString(36).slice(2, 10), draft = 'Begun on Home ' + Math.random().toString(36).slice(2, 10), words = 'The pause helped ' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, me)).toBe(200);
  expect(await page.evaluate(async () => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: 'so this is one of his Firesides' }) })).status)).toBe(200);
  const box = page.locator('.phone[data-screen="composer"] textarea');
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="goComposer"]').first().click(); await box.fill(draft);
  await page.waitForTimeout(900); // it is written to the phone half a second after his last key
  // without a full page load, as his own taps go: the same running app goes on
  const go = async (href: string) => { await page.evaluate((h) => { const a = document.createElement('a'); a.href = h; a.textContent = 'x'; document.body.append(a); a.click(); a.remove(); }, href); };
  const shareIt = async (text: string) => {
    await go('/bookings/share?tool=grounding');
    await page.getByLabel('Your words').fill(text); await page.getByRole('radio', { name: 'A Fireside' }).check();
    await page.getByRole('button', { name: 'Share' }).click();
  };
  const still = async () => { await page.goto('/?screen=composer'); await expect(box).toHaveValue(draft); };
  await shareIt(words); await expect(page.getByRole('heading', { name: 'Shared.' })).toBeFocused();
  await still();
  await page.route('**/api/posts', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 403, json: { ok: false, reason: 'paused' } }) : r.continue()));
  await shareIt(words + ' again'); await expect(page.locator('main')).toContainText('Your words are still here.');
  await expect(page.getByLabel('Your words')).toHaveValue(words + ' again');
  await page.unrouteAll();
  await still();
});
