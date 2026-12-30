import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import fs from 'node:fs';
import { signInAsDemoModerator } from './targets';

/** F10 through the real screens: a Fireside's rules and pins (MJ-04) and its weekly hour (N11), from the moderator's page to the men's. */
test.use({ viewport: { width: 320, height: 640 } });
const rnd = () => Math.random().toString(36).slice(2, 9);
const signup = async (page: Page, handle: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
};
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('signed out, and no such Fireside: both pages say so', async ({ page }) => {
  for (const p of ['rules', 'ritual']) {
    await page.goto(`/firesides/${p}?room=money`);
    await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
    await expect(page.locator('main h1')).toBeVisible();
    await page.goto(`/firesides/${p}`);
    await expect(page.locator('main')).toHaveAttribute('data-state', 'not_found');
  }
});

test.describe('with the database', () => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — these legs DID NOT RUN');
  let db: pg.Client;
  test.beforeAll(async () => { db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); });
  test.afterAll(async () => { await db?.end(); });

  test('the moderator writes rules, pins and a weekly time; it starts when he opens it; men answer; he closes it', async ({ page: a, browser, baseURL }) => {
    test.setTimeout(120_000);
    const sa = new Date(Date.now() + 2 * 3_600_000);
    test.skip(sa.getUTCHours() === 23 && sa.getUTCMinutes() > 50, 'NOT RUN: the day changes in South Africa during this test');
    const open = async () => (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    const b = await open(), mod = await open(), ha = 'wa_' + rnd(), hb = 'wb_' + rnd();
    test.skip(!(await signInAsDemoModerator(mod)), 'NO SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
    await signup(a, ha); await signup(b, hb);
    const id = 'c-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join(''), name = 'Early Shift ' + rnd().slice(0, 4);
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) SELECT $1, $2, 'Men up before dawn', 'open', true, id FROM operational.accounts WHERE handle = 'Mod_demo'`, [id, name]);

    // before he writes anything: the house rules, and it says so
    await expect.poll(async () => (await a.request.get(`/api/rooms/${id}/about`)).status(), { timeout: 8000 }).toBe(200); // L987: found within 5 seconds (knownRoom)
    await a.goto('/firesides/rules?room=' + id);
    await expect(a.locator('main')).toContainText('no rules of its own yet');
    await expect(a.getByRole('heading', { level: 1 })).toHaveText(name);
    await mod.goto('/moderate?why=e2e%20weekly');
    const item = () => mod.locator('article.item', { has: mod.getByRole('heading', { name, exact: true }) });
    await item().getByLabel('Rules, one per line').fill('Speak for yourself.\nNo work names.');
    await item().getByRole('button', { name: `Save rules for ${name}` }).click();
    await expect(mod.getByText('Rules saved.')).toBeVisible();
    await item().getByLabel('Pin a resource: title').fill('How to sleep after a night shift');
    await item().getByLabel('Link (optional, https://)').fill('https://example.org/sleep');
    await item().getByRole('button', { name: `Pin to ${name}` }).click();
    await expect(mod.getByText('Pinned.', { exact: true })).toBeVisible();
    await item().getByLabel('Day').selectOption(String(sa.getUTCDay()));
    const start = Math.max(0, sa.getUTCHours() * 60 + sa.getUTCMinutes() - 3);
    await item().getByLabel('Time (South African time, HH:MM)').fill(`${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`);
    for (const [i, q] of ['What went well?', 'What was heavy?', 'What is next?'].entries()) await item().getByLabel(`Opening question ${i + 1}`).fill(q);
    await item().getByRole('button', { name: `Save the weekly Fireside for ${name}` }).click();
    await expect(mod.getByText('Weekly Fireside saved.')).toBeVisible();

    await a.reload();
    await expect(a.getByRole('region', { name: 'Rules of this Fireside' })).toContainText('No work names.');
    await expect(a.getByRole('region', { name: 'House rules' })).toBeVisible(); // a room rule adds; it never takes the house rules away
    await expect(a.getByRole('link', { name: /How to sleep/ })).toHaveAttribute('rel', 'noopener noreferrer');
    await clean(a);
    await a.getByRole('link', { name: 'The weekly Fireside' }).click();
    await expect(a.locator('main')).toHaveAttribute('data-weekly', 'no_moderator');
    await expect(a.locator('[data-action="n11.join"]')).toHaveCount(0);

    await item().getByRole('button', { name: `I'm here. Open it in ${name}` }).click();
    await expect(mod.getByText('The weekly Fireside is open for an hour. Stay with them.')).toBeVisible();
    await a.getByRole('button', { name: 'Look again' }).click();
    await expect(a.locator('main')).toHaveAttribute('data-weekly', 'live');
    await a.locator('[data-action="n11.join"]').click();
    await expect(a.getByRole('heading', { name: 'What men are saying' })).toBeFocused();
    await a.locator('[data-action="n11.send"]').click();
    await expect(a.getByRole('alert')).toHaveText('Write something first.');
    await a.getByLabel('Your answer').fill('Slept six hours for once.');
    await a.locator('[data-action="n11.send"]').click();
    await expect(a.locator('[data-words]')).toContainText('Slept six hours for once.');
    await clean(a);
    expect(await b.evaluate(async () => JSON.stringify(await (await fetch('/api/feed')).json()))).not.toContain('Slept six hours'); // b is not in it: not on his Home
    await b.goto('/firesides/ritual?room=' + id);
    await b.locator('[data-action="n11.join"]').click();
    await expect(b.locator('[data-words]')).toContainText(ha);
    // a send that fails keeps his words
    await b.route('**/api/posts', async (r) => { await r.fetch(); await r.abort(); }); // it lands, but the answer is lost
    await b.getByLabel('Your answer').fill('Long week.');
    await b.locator('[data-action="n11.send"]').click();
    await expect(b.getByRole('alert')).toContainText("can't say if that went through"); // no answer came: it does not guess
    await expect(b.getByLabel('Your answer')).toHaveValue('Long week.');
    await b.unroute('**/api/posts');
    await b.locator('[data-action="n11.send"]').click();
    await expect(b.locator('[data-words] .body', { hasText: 'Long week.' })).toHaveCount(1); // sent twice, there once
    // a brother he blocked is not in it
    const block = [ha, hb].map((h) => db.query('SELECT id FROM operational.accounts WHERE handle = $1', [h]));
    const [ia, ib] = (await Promise.all(block)).map((r) => r.rows[0].id);
    await db.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [ib, ia]);
    expect(await b.evaluate(async (r) => (await (await fetch(`/api/rooms/${r}/weekly`)).json()).words.map((m: { body: string }) => m.body), id)).toEqual(['Long week.']);
    await db.query(`DELETE FROM operational.dm_blocks WHERE blocker_id = $1`, [ib]);
    // the answers are the room's own messages, and the way back leads to this room, not another
    await b.getByRole('link', { name: 'Back to the Fireside' }).click();
    await expect(b.locator('[data-screen-label="A10 Room"]')).toContainText(name);
    await expect(b.locator('[data-screen-label="A10 Room"]')).toContainText('Slept six hours for once.');
    await expect(b.locator('[data-screen-label="A10 Room"]')).not.toContainText('Lebo_Dad'); // no sample men among real ones
    await expect(b.getByRole('link', { name: 'The weekly Fireside is on now' })).toBeVisible();

    // F131: his last words sound heavy, and the hour ends as he sends: the help offer shows, and stays after the box is gone
    const STILL = `I was still writing. ${JSON.parse(fs.readFileSync('config/lexicon.v1.json', 'utf8')).categories.distress.en[0]}`;
    await a.getByLabel('Your answer').fill(STILL);
    await expect(a.locator('main .heavy-offer a[href="/help"]')).toBeVisible();
    await item().getByRole('button', { name: `Close it in ${name}` }).click();
    await expect(mod.getByText('The weekly Fireside is closed.')).toBeVisible();
    await a.getByRole('button', { name: 'Show new words' }).click();
    await expect(a.locator('main')).toHaveAttribute('data-weekly', 'ended');
    await expect(a.getByRole('heading', { name: 'What was said' })).toBeFocused();
    await expect(a.locator('main')).toContainText('The hour ended while you were writing.');
    await expect(a.getByLabel('Your answer')).toHaveValue(STILL);
    await expect(a.locator('main .heavy-offer a[href="/help"]')).toBeVisible();
    await a.locator('[data-action="n11.send"]').click();
    await expect(a.getByText('The hour had ended. Your words are in the Fireside.')).toBeVisible(); // it is not in "What was said", and he is told so
    await expect(a.getByLabel('Your answer')).toHaveCount(0);
    await expect(a.locator('main .heavy-offer a[href="/help"]')).toBeVisible(); // it used to go with the box
    await a.getByRole('button', { name: 'Not really' }).click();
    await expect(a.locator('main').getByRole('link', { name: 'Help', exact: true })).toHaveAttribute('href', '/help');
    await clean(a);
  });

  test('what the moderator types before the page is ready is kept, not put back to the starting words', async ({ page }) => {
    test.skip(!(await signInAsDemoModerator(page)), 'NO SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
    const id = 'c-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join(''), name = 'Slow Phone ' + rnd().slice(0, 4);
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) SELECT $1, $2, 'x', 'open', true, id FROM operational.accounts WHERE handle = 'Mod_demo'`, [id, name]);
    let go = () => {};
    const held = new Promise<void>((r) => { go = r; });
    await page.route('**/_app/immutable/**/*.js', async (r) => { await held; await r.continue(); }); // the page is drawn; its scripts are still on their way
    await page.goto('/moderate?why=e2e%20slow', { waitUntil: 'commit' });
    const item = page.locator('article.item', { has: page.getByRole('heading', { name, exact: true }) });
    await item.getByLabel('Rules, one per line').fill('Typed early.');
    await item.getByLabel('Opening question 1').fill('Asked early?');
    await item.getByLabel('Day').selectOption('3'); await item.getByLabel('Time (South African time, HH:MM)').fill('06:30');
    const rules = item.getByLabel('Rules, one per line');
    go();
    await expect.poll(() => rules.evaluate((el) => (el as HTMLTextAreaElement).defaultValue), { timeout: 15_000 }).toBe(''); // the script has taken the page over: it moves the starting words out of the markup
    await expect(item.getByLabel('Rules, one per line')).toHaveValue('Typed early.');
    await expect(item.getByLabel('Opening question 1')).toHaveValue('Asked early?');
    await expect(item.getByLabel('Day')).toHaveValue('3'); await expect(item.getByLabel('Time (South African time, HH:MM)')).toHaveValue('06:30'); // L987: the day fell back to Sunday, so his hour was saved for another day
    await db.query('DELETE FROM operational.rooms WHERE id = $1', [id]);
  });
  test('a busy Fireside shows its newest messages, and joining offers its rules once', async ({ page }) => {
    const h = 'wn_' + rnd(); await signup(page, h);
    const id = 'c-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join(''), name = 'Busy ' + rnd().slice(0, 4);
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community) VALUES ($1, $2, 'x', 'open', true)`, [id, name]);
    await db.query(`INSERT INTO operational.posts (account_id, room_id, body, created_at) SELECT a.id, $1, 'message ' || g || ' end', now() - make_interval(mins => 200 - g) FROM operational.accounts a, generate_series(1, 130) g WHERE a.handle = $2`, [id, h]);
    await expect.poll(async () => (await page.request.get(`/api/rooms/${id}/about`)).status(), { timeout: 8000 }).toBe(200); // a room another process opened is found within 5 seconds (knownRoom)
    const got = await page.evaluate(async (r) => (await (await fetch(`/api/rooms/${r}/posts`)).json()).posts.map((p: { body: string }) => p.body), id);
    expect(got).toHaveLength(100);
    expect(got.at(-1)).toBe('message 130 end');
    expect(got[0]).toBe('message 31 end');
    await page.goto('/?screen=room&room=' + id);
    await page.locator('[data-action="joinRoom"]').click();
    await page.getByRole('link', { name: "You're in. Read the rules of this Fireside" }).click();
    await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'MJ-04');
    await page.getByRole('link', { name: 'Got it' }).click();
    await expect(page.locator('[data-screen-label="A10 Room"]')).toContainText('message 130 end');
  });

  test('a room for its members only: its weekly time and questions are not told to anyone else', async ({ page }) => {
    await signup(page, 'wx_' + rnd());
    const crew = 'k-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive, adults_only) VALUES ($1, 'Crew', 'x', 'crew', true, true)`, [crew]);
    try {
      const get = (id: string) => page.evaluate(async (r) => { const x = await fetch(`/api/rooms/${r}/weekly`); return [x.status, await x.json()]; }, id);
      for (const id of ['bmj', 'fs-lgbtq', crew, 'wins', 'c-0000000000']) expect(await get(id), id).toEqual([404, { ok: false, reason: 'bad_room' }]);
      expect((await get('money'))[0]).toBe(200);
      // the sensitive room: joining it gives him its rules at once, not after a reload
      await page.goto('/?screen=room&room=bmj');
      await expect(page.getByText('Join to read it.')).toBeVisible();
      await page.locator('[data-action="joinRoom"]').click();
      await expect(page.getByRole('link', { name: "You're in. Read the rules of this Fireside" })).toBeVisible();
    } finally { await db.query(`DELETE FROM operational.rooms WHERE id = $1`, [crew]); }
  });
});
