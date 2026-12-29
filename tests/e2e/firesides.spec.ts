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

async function newMan(browser: Browser, over: { serviceWorkers?: 'block' } = {}) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, ...over });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/firesides');
  const handle = 'Fs_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return { ctx, page, handle, accountId: su.json.accountId as string | undefined };
}

/** held by one of the demo's moderators, or by nobody. F458: an ordinary man can't stand in for one, because a private Fireside opens only while its holder is a moderator. */
async function hold(ids: string[], on: boolean) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await db.connect();
  try {
    const mod = on ? (await db.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' AND deletion_requested_at IS NULL ORDER BY created_at LIMIT 1`)).rows[0]?.id : null;
    if (on && !mod) throw new Error('no moderator in the test database');
    await db.query(`UPDATE operational.rooms SET held_by = $2 WHERE id = ANY($1)`, [ids, mod]);
  } finally { await db.end(); }
}

const ALL = ['fs-lgbtq', 'fs-blind', 'fs-deaf', 'fs-wheelchair'];
// a failed test must never leave a Fireside held for the next one
test.beforeEach(async () => { if (process.env.PG_URL_OPERATIONAL) await hold(ALL, false).catch(() => {}); });
test.afterEach(async () => { if (process.env.PG_URL_OPERATIONAL) await hold(ALL, false).catch(() => {}); });

test('nothing opens until a moderator holds it, and the page says so plainly', async ({ browser }) => {
  const a = await newMan(browser);
  await call(a.page, '/api/firesides'); // makes the rooms exist
  await hold(['fs-lgbtq', 'fs-blind', 'fs-deaf', 'fs-wheelchair'], false);
  await a.page.reload();
  await expect(a.page.getByText(/No private Fireside is open yet/)).toBeVisible();
  await expect(a.page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  await a.ctx.close();
});

test('join needs his yes; no counts; the tab title never names it; leave deletes it', async ({ browser }) => {
  const a = await newMan(browser);
  await call(a.page, '/api/firesides');
  await hold(['fs-lgbtq'], true);
  // without consent in the request: refused
  const no = await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq' });
  expect(no.status).toBe(400);
  // a disability Fireside is not open until accessibility work is signed off (config), even if held
  await hold(['fs-deaf'], true);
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
  await hold(['fs-lgbtq', 'fs-deaf'], false);
  await a.ctx.close();
});

test('another man\'s answers never carry a private Fireside\'s name', async ({ browser }) => {
  const a = await newMan(browser);
  const b = await newMan(browser);
  await call(a.page, '/api/firesides');
  await hold(['fs-lgbtq'], true);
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
  await hold(['fs-lgbtq'], false);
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
    await hold(['fs-lgbtq'], true);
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

test('F211: the server got his words but the answer never came: he is told so, and pressing Send again does not send them twice', async ({ browser }) => {
  const a = await newMan(browser, { serviceWorkers: 'block' }), words = 'e2e stuck ' + Math.random().toString(36).slice(2, 8);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await db.connect();
  const landed = async () => (await db.query('SELECT count(*)::int AS n FROM operational.posts WHERE body = $1', [words])).rows[0].n;
  try {
    await call(a.page, '/api/firesides'); await hold(['fs-lgbtq'], true);
    expect((await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq', consented: true })).json.ok).toBe(true);
    await a.page.reload();
    await a.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    const box = a.page.getByLabel('Write to the Fireside'), send = a.page.getByRole('button', { name: 'Send' });
    await a.page.route('**/api/posts', async (r) => { await r.fetch(); await new Promise(() => {}); }); // it lands, and the answer is lost
    await box.fill(words); await send.click(); await expect(send).toBeDisabled();
    await expect(a.page.getByText("MCSA didn't answer, so it may not be sent.").first()).toBeVisible({ timeout: 20_000 }); // the page gives up after 12 s
    expect(await landed()).toBe(1); await expect(box).toHaveValue(words); await expect(send).toBeEnabled();
    await a.page.unrouteAll({ behavior: 'ignoreErrors' }); await send.click();
    await expect(a.page.getByText('Sent to the Fireside.').first()).toBeVisible(); await expect(box).toHaveValue(''); expect(await landed()).toBe(1);
  } finally { await hold(['fs-lgbtq'], false); await db.end(); await a.ctx.close(); }
});
