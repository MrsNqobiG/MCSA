import { saysNoSignal } from './offline';
import { test, expect, type Page, type Browser } from '@playwright/test';
import pg from 'pg';
import { BASE } from './base';

/**
 * L407 — private Firesides end to end: nothing opens until a moderator holds it; joining needs his yes in the same
 * request; the tab title never names a Fireside; no member count; leaving deletes the membership; another man's
 * feed and API answers never carry the name.
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/firesides');
  const handle = 'Fs_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return { ctx, page, handle, accountId: su.json.accountId as string | undefined };
}

async function hold(ids: string[], by: string | null) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await db.connect();
  try {
    // a synthetic moderator holds them (the demo marks its moderators synthetic; real ones are people the operator recruits)
    await db.query(`UPDATE operational.rooms SET held_by = (SELECT id FROM operational.accounts WHERE lower(handle) = lower($2) LIMIT 1) WHERE id = ANY($1)`, [ids, by ?? '']);
  } finally { await db.end(); }
}

const ALL = ['fs-lgbtq', 'fs-blind', 'fs-deaf', 'fs-wheelchair'];
// a failed test must never leave a Fireside held for the next one
test.beforeEach(async () => { if (process.env.PG_URL_OPERATIONAL) await hold(ALL, null).catch(() => {}); });
test.afterEach(async () => { if (process.env.PG_URL_OPERATIONAL) await hold(ALL, null).catch(() => {}); });

test('nothing opens until a moderator holds it, and the page says so plainly', async ({ browser }) => {
  const a = await newMan(browser);
  await call(a.page, '/api/firesides'); // makes the rooms exist
  await hold(['fs-lgbtq', 'fs-blind', 'fs-deaf', 'fs-wheelchair'], null);
  await a.page.reload();
  await expect(a.page.getByText(/No private Fireside is open yet/)).toBeVisible();
  await expect(a.page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  await a.ctx.close();
});

test('join needs his yes; no counts; the tab title never names it; leave deletes it', async ({ browser }) => {
  const a = await newMan(browser);
  await call(a.page, '/api/firesides');
  await hold(['fs-lgbtq'], a.handle); // in the test database the joiner can stand in as the synthetic moderator
  // without consent in the request: refused
  const no = await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq' });
  expect(no.status).toBe(400);
  // a disability Fireside is not open until accessibility work is signed off (config), even if held
  await hold(['fs-deaf'], a.handle);
  const deaf = await call(a.page, '/api/firesides/join', { roomId: 'fs-deaf', consented: true });
  expect(deaf.status).toBe(404);
  // the old room join route cannot be used to slip in
  const sneak = await call(a.page, '/api/rooms/join', { roomId: 'fs-lgbtq' });
  expect(sneak.status).toBe(404);

  await a.page.reload();
  const card = a.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' });
  await card.getByRole('button', { name: 'Join this Fireside' }).click();
  await expect(a.page.getByRole('dialog', { name: 'Before you join' })).toBeVisible();
  await a.page.getByRole('button', { name: 'Yes, join' }).click();
  await expect(a.page.getByText(/You joined/).first()).toBeVisible();
  expect(await a.page.title()).not.toMatch(/LGBTQ|gay|deaf|blind|wheelchair/i);
  const list = await call(a.page, '/api/firesides');
  expect(list.json.mine).toEqual(['fs-lgbtq']);
  for (const f of list.json.firesides) expect(Object.keys(f).sort()).toEqual(['desc', 'id', 'name', 'rules', 'welcome']); // no count, ever
  // the old leave route cannot touch it either: he is still a member afterwards
  expect((await call(a.page, '/api/rooms/leave', { roomId: 'fs-lgbtq' })).status).toBeGreaterThanOrEqual(400);
  expect((await call(a.page, '/api/firesides')).json.mine).toEqual(['fs-lgbtq']);

  await a.page.getByRole('button', { name: 'Leave this Fireside' }).click();
  await expect(a.page.getByText(/You left/).first()).toBeVisible();
  expect((await call(a.page, '/api/firesides')).json.mine).toEqual([]);
  await hold(['fs-lgbtq', 'fs-deaf'], null);
  await a.ctx.close();
});

test('another man\'s answers never carry a private Fireside\'s name', async ({ browser }) => {
  const a = await newMan(browser);
  const b = await newMan(browser);
  await call(a.page, '/api/firesides');
  await hold(['fs-lgbtq'], a.handle);
  expect((await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq', consented: true })).json.ok).toBe(true);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await db.connect();
  const acct = (await db.query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)`, [a.handle])).rows[0].id;
  await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'fs-lgbtq', 'e2e private howzit')`, [acct]);
  await db.end();
  const mineRoom = await call(a.page, '/api/rooms/fs-lgbtq/posts');
  expect(JSON.stringify(mineRoom.json), 'control: the member reads it in the Fireside').toContain('e2e private howzit');
  const feed = await call(b.page, '/api/feed');
  expect(feed.status).toBe(200);
  expect(JSON.stringify(feed.json)).not.toMatch(/LGBTQ\+ men|fs-lgbtq|e2e private howzit/);
  await hold(['fs-lgbtq'], null);
  await a.ctx.close();
  await b.ctx.close();
});

test('L415: members talk in the Fireside; a non-member sees nothing and cannot post; a report reaches the moderators', async ({ browser }) => {
  const a = await newMan(browser);
  const b = await newMan(browser);
  const c = await newMan(browser);
  const words = 'e2e howzit ' + Math.random().toString(36).slice(2, 8);
  try {
    await call(a.page, '/api/firesides');
    await hold(['fs-lgbtq'], a.handle);
    for (const m of [a, b]) expect((await call(m.page, '/api/firesides/join', { roomId: 'fs-lgbtq', consented: true })).json.ok).toBe(true);
    await a.page.reload();
    await a.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    // F165: his words reach the human queue, so help is offered at the box, and it stays once they are sent
    const offer = a.page.getByRole('complementary', { name: 'Help is available' });
    await a.page.getByLabel('Write to the Fireside').fill('Synthetic. I want to kill myself.');
    await expect(offer.getByRole('link')).toHaveAttribute('href', '/help');
    await a.page.getByLabel('Write to the Fireside').fill(words);
    await expect(offer).toHaveCount(0);
    await a.page.getByRole('button', { name: 'Send' }).click();
    await expect(a.page.getByText('Sent to the Fireside.').first()).toBeVisible();
    await expect(a.page.getByText(words)).toBeVisible();
    // another member reads it, and reports it with a button
    await b.page.reload();
    await b.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    await expect(b.page.getByText(words)).toBeVisible();
    await b.page.locator('ol.posts > li').filter({ hasText: words }).getByRole('button', { name: 'Report this post' }).click();
    await expect(b.page.getByText('Thanks. A moderator will look. Nobody is told who reported.').first()).toBeVisible();
    const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
    await db.connect();
    const landed = await db.query(`SELECT 1 FROM operational.reports r JOIN operational.posts p ON p.id::text = r.target_ref WHERE r.target_kind = 'post' AND r.status = 'open' AND p.body = $1`, [words]);
    await db.end();
    expect(landed.rowCount).toBeGreaterThan(0);
    // a non-member: the room answers with nothing, and a post is refused
    const read = await call(c.page, '/api/rooms/fs-lgbtq/posts');
    expect(read.status).toBe(200);
    expect(read.json.posts).toEqual([]);
    expect((await call(c.page, '/api/posts', { roomId: 'fs-lgbtq', body: 'let me in' })).status).toBe(400);
    expect((await call(c.page, '/api/firesides')).json.mine).toEqual([]);
  } finally {
    for (const m of [a, b, c]) await m.ctx.close();
  }
});

test('a Fireside request whose answer is lost: he reads that at once on a small phone, though the button is far below it', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' }), page = await ctx.newPage(); await page.goto('/help');
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  expect(await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'fr_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status)).toBe(200);
  await page.goto('/firesides/request'); await page.waitForLoadState('networkidle'); await page.locator('[name="name"]').fill('Made up men'); await page.locator('[name="purpose"]').fill('A synthetic purpose for this test');
  await page.route('**/firesides/request**', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback())); await page.locator('form.lk-form button[type="submit"]').click();
  const line = page.locator('[data-request-status="failed"]'); await expect(line).toContainText("We can't tell if that was saved"); await expect(line).toBeInViewport(); await expect(line).toBeFocused();
  // the same failure a second time: the line does not change, and he is taken to it all the same
  await page.locator('form.lk-form button[type="submit"]').click(); await expect(line).toBeFocused(); await expect(line).toBeInViewport(); await ctx.close();
});
test('L946: "no connection" only where the phone could not reach us; a busy server is our side, and a lost answer is not "not sent"', async ({ browser }) => {
  const a = await newMan(browser);
  await call(a.page, '/api/firesides'); await hold(['fs-lgbtq'], a.handle);
  expect((await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq', consented: true })).status).toBe(200);
  await a.page.route('**/api/firesides', (r) => r.fulfill({ status: 503, json: { ok: false, reason: 'busy' } }));
  await a.page.reload();
  await expect(a.page.getByRole('alert')).toContainText('It may be our side'); await expect(a.page.getByRole('main')).not.toContainText('No connection');
  await a.page.unroute('**/api/firesides'); await a.page.route('**/api/firesides', (r) => r.abort('connectionrefused'));
  await a.page.getByRole('button', { name: 'Try again' }).click(); await expect(a.page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(a.page.getByRole('alert'), 'his signal is good').toContainText('It may be our side'); await saysNoSignal(a.page);
  await a.page.getByRole('button', { name: 'Try again' }).click(); await expect(a.page.getByRole('alert')).toContainText('No connection'); await a.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await a.page.unroute('**/api/firesides'); await a.page.getByRole('button', { name: 'Try again' }).click();
  await a.page.getByRole('button', { name: /open the conversation/i }).first().click();
  // the words arrive, and the answer is lost on the way back
  let once = false;
  await a.page.route('**/api/posts', async (r) => { if (once) return r.continue(); once = true; await r.fetch(); await r.abort(); });
  const box = a.page.getByRole('textbox').first(), send = a.page.getByRole('button', { name: /^send/i }).first();
  await box.fill('synthetic words, sent once'); await send.click();
  await expect(a.page.getByText("We can't tell if it was sent.").first()).toBeVisible(); await expect(box).toHaveValue('synthetic words, sent once');
  await send.click(); await expect(a.page.getByText('Sent to the Fireside.').first()).toBeVisible();
  expect((await call(a.page, '/api/rooms/fs-lgbtq/posts')).json.posts.filter((p: { body: string }) => p.body === 'synthetic words, sent once')).toHaveLength(1);
  await a.ctx.close();
});

test('L946: MCSA did it and something on the way hid the answer: never "not sent", "nothing was saved" or "you are still in it"; its own no is a no', async ({ browser }) => {
  const a = await newMan(browser), main = a.page.getByRole('main'); await a.page.addInitScript(() => { delete (AbortSignal as { timeout?: unknown }).timeout; }); // an older phone
  await call(a.page, '/api/firesides'); await hold(['fs-lgbtq'], a.handle); await a.page.reload();
  const hidden = async (path: string) => { await a.page.route('**' + path, async (r) => { await r.fetch(); await r.fulfill({ status: 502, contentType: 'text/html', body: '<p>gateway</p>' }); }); };
  await hidden('/api/firesides/join'); await a.page.getByRole('button', { name: /^join/i }).first().click(); await a.page.getByRole('button', { name: /yes/i }).first().click();
  await expect(main).toContainText("We can't tell if that went through. The list below is what we hold."); await expect(main).not.toContainText('Nothing was saved');
  await a.page.getByRole('button', { name: /open the conversation/i }).first().click(); await hidden('/api/posts');
  const box = a.page.getByRole('textbox').first(), send = a.page.getByRole('button', { name: /^send/i }).first(); await box.fill('synthetic words'); await send.click();
  await expect(main).toContainText("We can't tell if it was sent."); await a.page.unroute('**/api/posts'); await send.click(); await expect(main).toContainText('Sent to the Fireside.');
  await a.page.route('**/api/firesides/leave', (r) => r.fulfill({ json: { ok: false } }));
  await Promise.all([a.page.waitForResponse((r) => r.url().endsWith('/api/firesides')), a.page.getByRole('button', { name: /^leave/i }).first().click()]); await expect(main).toContainText('That did not work. You are still in it.');
  await a.page.unroute('**/api/firesides/leave'); await hidden('/api/firesides/leave'); await a.page.route('**/api/firesides', (r) => r.abort()); await a.page.getByRole('button', { name: /^leave/i }).first().click();
  await expect(main).toContainText("We can't tell if that went through. Try again to see if you are in it."); await expect(main).not.toContainText(/The list below|still in it/);
  await a.page.unroute('**/api/firesides'); await a.page.getByRole('button', { name: 'Try again' }).click(); await expect(main).toContainText("We can't tell if that went through. The list below is what we hold."); await expect(main, 'the button it named is gone').not.toContainText('Try again to see'); await a.ctx.close();
});
