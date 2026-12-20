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
    await a.page.getByLabel('Write to the Fireside').fill(words);
    await a.page.getByRole('button', { name: 'Send' }).click();
    await expect(a.page.getByText('Sent to the Fireside.').first()).toBeVisible();
    await expect(a.page.getByText(words)).toBeVisible();
    // another member reads it, and reports it with a button
    await b.page.reload();
    await b.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    await expect(b.page.getByText(words)).toBeVisible();
    await b.page.locator('ol.posts > li').filter({ hasText: words }).getByRole('button', { name: 'Report this post' }).click();
    await expect(b.page.getByText('Reported. A moderator will look at it.').first()).toBeVisible();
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

// F-08 (corrector B, 20 Dec; fixed by crisis corrector A): the conversation showed a room's OLDEST 100 posts, so past 100
// his new words were on no screen. Now: the newest page, read oldest-at-top, and "Show older posts" brings the rest.
test('F-08: past 100 posts the conversation ends with the newest, and Show older posts brings the earlier ones above', async ({ browser }) => {
  const a = await newMan(browser);
  const tag = 'f08_' + Math.random().toString(36).slice(2, 8);
  try {
    await call(a.page, '/api/firesides');
    await hold(['fs-lgbtq'], a.handle);
    expect((await call(a.page, '/api/firesides/join', { roomId: 'fs-lgbtq', consented: true })).json.ok).toBe(true);
    const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
    await db.connect();
    try {
      const acct = (await db.query(`SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)`, [a.handle])).rows[0].id;
      // 120 synthetic posts, a millisecond apart, ending now: newer than what the room held, never in the future
      await db.query(
        `INSERT INTO operational.posts (account_id, room_id, body, created_at)
         SELECT $1, 'fs-lgbtq', $2 || ' ' || lpad(g::text, 3, '0'), now() - (121 - g) * interval '1 millisecond' FROM generate_series(1, 120) g`, [acct, tag]);
    } finally { await db.end(); }
    await a.page.reload();
    await a.page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    const bodies = () => a.page.locator('ol.posts > li .body').allInnerTexts();
    await expect(a.page.locator('ol.posts > li').last()).toContainText(`${tag} 120`); // the newest at the bottom
    expect(await bodies()).not.toContain(`${tag} 001`);
    await a.page.getByRole('button', { name: 'Show older posts' }).click();
    await expect(a.page.locator('ol.posts > li .body').filter({ hasText: `${tag} 001` })).toHaveCount(1); // the earlier page sits above (older posts from other tests may sit above it too)
    const mine = (await bodies()).filter((b) => b.startsWith(tag));
    expect(mine, 'all 120, in conversation order, none twice').toEqual(Array.from({ length: 120 }, (_, i) => `${tag} ${String(i + 1).padStart(3, '0')}`));
  } finally {
    await hold(['fs-lgbtq'], null);
    // the 120 posts go again, so later tests see the room as it was
    const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
    await db.connect();
    try { await db.query(`DELETE FROM operational.posts WHERE room_id = 'fs-lgbtq' AND body LIKE $1`, [tag + ' %']); } finally { await db.end(); }
    await a.ctx.close();
  }
});
