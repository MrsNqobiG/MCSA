import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/** F28 (A4): older posts on Home, a page at a time, to the last one. Needs the database. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
let db: pg.Pool;
test.beforeAll(() => { db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
test.afterAll(async () => { await db.end(); });
const home = (page: Page) => page.locator('[data-screen-label="A4 Home feed"]');
const words = (page: Page, tag: string) => home(page).locator('.body', { hasText: tag }).allInnerTexts();

test('he pages down to the last post, each shown once; a page that did not come says so and the next try works', async ({ page }) => {
  await page.goto('/');
  const handle = 'op_' + Math.random().toString(36).slice(2, 10), tag = 'old' + Math.random().toString(36).slice(2, 7);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
  // his own room first, so these 70 come before everyone else's
  await page.evaluate(async () => { await fetch('/api/rooms/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'growth' }) }); });
  await db.query(`INSERT INTO operational.posts (account_id, room_id, body, created_at, visibility) SELECT a.id, 'growth', $2 || ' ' || g || ' end', now() + interval '1 hour' - make_interval(mins => g), 'room' FROM operational.accounts a, generate_series(1, 70) g WHERE a.handle = $1`, [handle, tag]);
  try {
    await page.goto('/?screen=home');
    const more = home(page).getByRole('button', { name: 'Show older posts' });
    await expect(more).toBeVisible();
    expect(await words(page, tag)).toHaveLength(30);
    await page.route('**/api/feed?after=*', (r) => r.abort());
    await more.click();
    await expect(home(page).getByText('We could not get older posts. Check your signal and try again.')).toBeVisible();
    expect(await words(page, tag)).toHaveLength(30); // what he has stays
    // the help page has a line of its own about an older request: a word about Home's posts is never shown there, nor lost by looking
    await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator('[data-host="older-request"]')).toHaveText(''); await page.locator('[data-action="back"]:visible').first().click();
    await expect(home(page).getByText('We could not get older posts. Check your signal and try again.')).toBeVisible();
    await page.unroute('**/api/feed?after=*');
    await more.click();
    await expect.poll(async () => (await words(page, tag)).length).toBe(60);
    await expect(home(page).locator('.post').nth(30)).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    for (let i = 0; i < 40 && await more.isVisible(); i++) { const n = await home(page).locator('.post').count(); await more.click(); await expect.poll(() => home(page).locator('.post').count()).toBeGreaterThan(n); await expect(home(page).getByText('Getting older posts…')).toHaveCount(0); }
    await expect(home(page).getByText("You're up to date. There are no older posts.")).toBeVisible();
    expect(await words(page, tag)).toEqual(Array.from({ length: 70 }, (_, i) => `${tag} ${i + 1} end`));
    // a Respect on an old post is saved like any other
    const last = home(page).locator('.post', { hasText: `${tag} 70 end` });
    await Promise.all([page.waitForResponse((r) => r.url().includes('/react') && r.ok()), last.locator('[data-action="p.respect"]').click()]);
    expect((await db.query(`SELECT 1 FROM operational.reactions x JOIN operational.posts p ON p.id = x.post_id WHERE p.body = $1`, [`${tag} 70 end`])).rowCount).toBe(1);
  } finally { await db.query('DELETE FROM operational.posts WHERE body LIKE $1', [tag + '%']); }
});

test('a made-up place in the list is refused, never answered with an error page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async (h) => { await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }); }, 'oq_' + Math.random().toString(36).slice(2, 10));
  for (const bad of ['', 'x', '1~99999999999999999999~00000000-0000-4000-8000-000000000000', "1~1~' OR 1=1", '2~1~00000000-0000-4000-8000-000000000000']) expect((await page.request.get('/api/feed?after=' + encodeURIComponent(bad))).status(), bad).toBe(400);
  expect((await page.request.get('/api/feed?after=1~99999999999999999~00000000-0000-4000-8000-000000000000')).status()).toBe(200);
});

test('he speaks in a room between two pages: its posts are not skipped, and "up to date" stays true', async ({ page }) => {
  await page.goto('/');
  const handle = 'or_' + Math.random().toString(36).slice(2, 10), tag = 'gap' + Math.random().toString(36).slice(2, 7);
  await page.evaluate(async (h) => { await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }); }, handle);
  await db.query(`INSERT INTO operational.posts (account_id, room_id, body, created_at) SELECT a.id, 'money', $2 || ' ' || g || ' end', now() - interval '20 years' - make_interval(mins => g) FROM operational.accounts a, generate_series(1, 3) g WHERE a.handle = $1`, [handle, tag]);
  try {
    await page.goto('/?screen=home');
    await expect(home(page).getByText('No streaks here.')).toBeVisible();
    await expect(home(page).locator('.post').first()).toBeVisible();
    // through the list of Firesides: Home names a room only when one of its posts is on the first page
    await page.locator('[data-action="tb.go"]', { hasText: /Rooms|Firesides/ }).click();
    await page.locator('[data-screen-label="A11 Room discovery"] [data-action="r.open"]', { hasText: 'Money & Work' }).first().click();
    const room = page.locator('[data-screen-label="A10 Room"]');
    await room.locator('input').fill(tag + ' said now'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/feed') && r.ok()), room.getByRole('button', { name: 'Send' }).click()]);
    await room.getByRole('button', { name: 'Back' }).click();
    await page.locator('[data-action="tb.go"]', { hasText: /majita/i }).click();
    await expect.poll(() => words(page, tag + ' said now').then((w) => w.length)).toBe(1);
    const more = home(page).getByRole('button', { name: 'Show older posts' });
    for (let i = 0; i < 60 && await more.isVisible(); i++) { const n = await home(page).locator('.post').count(); await more.click(); await expect.poll(() => home(page).locator('.post').count()).toBeGreaterThan(n); await expect(home(page).getByText('Getting older posts…')).toHaveCount(0); }
    expect((await words(page, tag)).sort()).toEqual([`${tag} 1 end`, `${tag} 2 end`, `${tag} 3 end`, `${tag} said now`]);
  } finally { await db.query('DELETE FROM operational.posts WHERE body LIKE $1', [tag + '%']); }
});

test('a post that did not go while he writes the next one stays on Home, and goes by itself, once', async ({ page }) => {
  await page.goto('/');
  const tag = 'twice' + Math.random().toString(36).slice(2, 7);
  await page.evaluate(async (h) => { await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }); }, 'ot_' + Math.random().toString(36).slice(2, 10));
  await page.goto('/?screen=home'); await expect(page.locator('.demo-chip')).toHaveCount(0);
  // the server saves it, but its answer is lost
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/posts', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch(); await held; await r.abort(); });
  await home(page).locator('[data-action="goComposer"]').click();
  const composer = page.locator('.phone[data-screen="composer"]');
  await composer.locator('textarea').fill(tag); await composer.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click(); await composer.locator('[data-action="share"]').click();
  await expect(home(page).getByText('Sending…')).toBeVisible();
  await home(page).locator('[data-action="goComposer"]').click(); await composer.locator('textarea').fill('the next one');
  go();
  await page.locator('[data-host-screen="queued"]').getByRole('button', { name: 'Sharp' }).click();
  await expect(composer.locator('textarea')).toHaveValue('the next one');
  await page.unroute('**/api/posts');
  await composer.locator('[data-action="back"]').click();
  await expect(home(page).locator('.post').first()).toContainText(tag);
  const mine = home(page).locator('.post', { hasText: tag });
  await expect(mine).toContainText('MCSA has not answered yet.'); // F32: it waits on his phone
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(mine.locator('[data-action="p.respect"]')).toBeVisible();
  await expect(mine).toHaveCount(1);
  expect((await db.query('SELECT 1 FROM operational.posts WHERE body = $1', [tag])).rowCount).toBe(1);
});
