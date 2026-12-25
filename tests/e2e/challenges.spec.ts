import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/**
 * F9 through the real screens: Man Power (PF-03, PF-05, BM-25) and a Fireside challenge from invite to result (MJ-25 to MJ-32).
 * The Firesides are set up as rows; everything a man does is done on the page and checked again after a reload.
 */
test.use({ viewport: { width: 320, height: 640 } });
const rnd = () => Math.random().toString(36).slice(2, 9);
const signup = async (page: Page, handle: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
};
const clean = async (page: Page) => {
  // a short message fades in: axe reads its real colours, not halfway through (seen on WebKit in CI)
  await page.evaluate(() => Promise.all(document.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => null))).then(() => null));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const main = (page: Page, code: string) => page.locator(`main[data-screen-code="${code}"][data-state="ok"]`);

test('signed out: every page says so and offers the way in; the server refuses', async ({ page }) => {
  for (const url of ['/profile/man-power', '/challenges', '/challenges/new', '/challenges/leaderboard', '/challenges/ch-0123456789']) {
    await page.goto(url);
    await expect(page.locator('main'), url).toHaveAttribute('data-state', 'signed_out');
    await expect(page.locator('main h1'), url).toBeVisible();
  }
  expect((await page.request.get('/api/man-power')).status()).toBe(401);
  expect((await page.request.get('/api/challenges?board')).status()).toBe(401);
});

test.describe('with the database', () => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — these legs DID NOT RUN');
  let db: pg.Client;
  test.beforeAll(async () => { db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); });
  test.afterAll(async () => { await db?.end(); });
  async function fireside(...handles: string[]) {
    const id = 't-' + rnd(), name = 'Fireside ' + rnd();
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier) VALUES ($1, $2, 'A test Fireside', 'open')`, [id, name]);
    for (const h of handles) await db.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [id, h]);
    return { id, name };
  }

  test('Man Power: he switches it on, a finished lesson earns it once, he pauses it, then clears it', async ({ page }) => {
    await signup(page, 'mp_' + rnd());
    await page.goto('/profile/man-power');
    const sw = page.getByRole('switch', { name: 'Man Power' });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('[data-total]')).toHaveCount(0);
    await clean(page);
    await sw.click();
    await expect(page.locator('[data-total]')).toHaveText('0');
    await expect(page.getByRole('link', { name: 'Walk me through it' })).toHaveAttribute('href', '/challenges/walkthrough');
    const lesson = (done: number) => page.evaluate(async (d) => (await (await fetch('/api/learn/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ trackId: 'sleep', done: d }) })).json()).manPower, done);
    expect(await lesson(3)).toBeNull(); // a step is not a track
    expect(await lesson(4)).toEqual({ points: 5, did: 'learning', dayFull: false });
    expect(await lesson(4)).toBeNull();
    await page.reload();
    await expect(page.locator('[data-total]')).toHaveText('5');
    await expect(page.locator('main')).toContainText('+5 for learning');
    await clean(page);
    await page.getByRole('switch', { name: 'Man Power' }).click();
    await page.getByRole('button', { name: 'Leave it on' }).click();
    await expect(page.getByRole('switch', { name: 'Man Power' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('switch', { name: 'Man Power' }).click();
    await page.getByRole('button', { name: 'Switch off and keep it' }).click();
    await expect(page.locator('main')).toHaveAttribute('data-on', 'false');
    await expect(page.locator('main')).toContainText('What you earned is kept for you');
    await page.reload();
    await page.getByRole('switch', { name: 'Man Power' }).click();
    await expect(page.locator('[data-total]')).toHaveText('5');
    await page.getByRole('switch', { name: 'Man Power' }).click();
    await page.getByRole('button', { name: 'Switch off and clear it' }).click();
    await expect(page.locator('main')).toHaveAttribute('data-on', 'false');
    await page.reload();
    await page.getByRole('switch', { name: 'Man Power' }).click();
    await expect(page.locator('[data-total]')).toHaveText('0');
    await page.goto('/profile/man-power/how');
    await expect(page.locator('main[data-screen-code="PF-05"]')).toContainText('25 a day at most');
    await clean(page);
    await page.getByRole('link', { name: 'The terms' }).click();
    await expect(page.locator('main[data-screen-code="BM-24"]')).toContainText('Draft wording');
    expect(await page.locator('main').innerText()).not.toMatch(/⟦|UNSIGNED|NEEDS-SOURCE|Δ/);
    await clean(page);
  });

  test('F87: the line that says what he earned stays when an earlier step\'s answer arrives after the last one', async ({ page }) => {
    await signup(page, 'mo_' + rnd());
    expect(await page.evaluate(async () => (await fetch('/api/man-power', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"on":true}' })).status)).toBe(200);
    await page.goto('/?screen=learn');
    await expect(page.locator('[data-action="tr.open"]').first()).toContainText('Not started');
    await page.locator('[data-action="tr.open"]').first().click();
    // a slow network: the answer to step 3 is held until the answer to the last step has been shown
    let n = 0, letGo = () => {}; const held = new Promise<void>((ok) => { letGo = ok; });
    await page.route('**/api/learn/progress', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      n++; if (n !== 3) return route.continue();
      const answer = await route.fetch(); await held; await route.fulfill({ response: answer });
    });
    for (let i = 0; i < 4; i++) await page.locator('[data-action="lessonNext"]').click();
    await expect(page.locator('[data-earned]')).toContainText('+5 Man Power for learning.');
    const late = page.waitForResponse((r) => r.url().includes('/api/learn/progress') && r.request().postData()?.includes('"done":3') === true);
    letGo(); await late;
    await page.evaluate(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
    await expect(page.locator('[data-earned]')).toContainText('+5 Man Power for learning.');
    await clean(page);
  });

  test('Learn: a new man starts at nothing, not at the demo’s progress; finishing a lesson says what he earned (BM-25)', async ({ page }) => {
    await signup(page, 'ml_' + rnd());
    expect(await page.evaluate(async () => (await fetch('/api/man-power', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"on":true}' })).status)).toBe(200);
    await page.goto('/?screen=learn');
    await expect(page.locator('[data-action="tr.open"]').first()).toContainText('Not started');
    for (const t of await page.locator('[data-action="tr.open"]').allInnerTexts()) expect(t).toContain('Not started');
    await expect(page.locator('[data-earned]')).toHaveCount(0);
    await page.locator('[data-action="tr.open"]').first().click();
    for (let i = 0; i < 3; i++) { await page.locator('[data-action="lessonNext"]').click(); await expect(page.locator('[data-earned]')).toHaveCount(0); }
    await page.locator('[data-action="lessonNext"]').click(); // the last step: the track is finished
    await expect(page.locator('[data-earned]')).toContainText('+5 Man Power for learning.');
    await clean(page);
    await page.goto('/profile/man-power');
    await expect(page.locator('[data-total]')).toHaveText('5');
  });

  test('a challenge: sent, accepted, played and cheered, finished, and on the board; never a number', async ({ page: a, browser, baseURL }) => {
    test.setTimeout(120_000);
    const open = async () => (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    const b = await open(), c = await open(), [ha, hb, hc] = ['pa_' + rnd(), 'pb_' + rnd(), 'pc_' + rnd()];
    await signup(a, ha); await signup(b, hb); await signup(c, hc);
    const mine = await fireside(ha), rival = await fireside(hb);
    await a.request.patch('/api/man-power', { data: { on: true }, headers: { origin: baseURL! } });
    await db.query(`INSERT INTO operational.man_power_earned (account_id, day, kind, points, earned_at) SELECT id, current_date - 1, 'backed', 5, now() - interval '1 day' FROM operational.accounts WHERE handle = $1`, [ha]);

    await a.goto('/challenges/new');
    await expect(main(a, 'MJ-25')).toBeVisible();
    await a.getByRole('button', { name: 'Send the challenge' }).click();
    await expect(a.getByRole('alert')).toHaveText('Pick a rival first.');
    await a.getByRole('group', { name: 'Your rival' }).getByLabel(rival.name).check();
    await clean(a);
    await a.locator('[data-action="mj25.scoring"]').click();
    await expect(a.getByRole('dialog', { name: 'How scoring works' })).toContainText('plus half');
    await a.keyboard.press('Escape');
    await a.getByRole('button', { name: 'Send the challenge' }).click();
    await expect(main(a, 'MJ-26')).toContainText('Waiting for a man in ' + rival.name);
    const url = new URL(a.url()).pathname;

    // the other Fireside finds it in Notifications, and says yes
    await expect.poll(async () => (await db.query(`SELECT 1 FROM operational.notifications n JOIN operational.accounts x ON x.id = n.account_id WHERE x.handle = $1 AND n.ref = $2`, [hb, url.split('/').pop()])).rowCount).toBe(1);
    await b.goto('/challenges');
    await b.getByRole('link', { name: `${mine.name} and ${rival.name}` }).click();
    await expect(main(b, 'MJ-26')).toBeVisible();
    await clean(b);
    await b.locator('[data-action="mj26.accept"]').click();
    await expect(main(b, 'MJ-27')).toContainText('7 days left');
    await b.getByRole('button', { name: `Play for ${rival.name}` }).click();
    await expect(b.locator('[data-part]')).toContainText(`You're playing for ${rival.name}.`);
    await expect(b.locator('[data-part]')).toContainText('Your Man Power is off');
    await a.reload();
    await a.getByRole('button', { name: `Play for ${mine.name}` }).click();
    await expect(main(a, 'MJ-28')).toBeVisible();
    // from outside: only cheer, and he sees both men by name
    await c.goto(url);
    await expect(c.getByRole('button', { name: /^Play for/ })).toHaveCount(0);
    await expect(c.locator('[data-side="from"]')).toContainText(ha);
    await c.getByRole('button', { name: `Cheer for ${rival.name}` }).click();
    await expect(c.locator('[data-part]')).toContainText(`You're cheering for ${rival.name}.`);
    await clean(c);
    await c.locator('[data-action="mj28.change"]').click();
    await c.getByRole('button', { name: `Cheer for ${mine.name}` }).click();
    await expect(c.locator('[data-part]')).toContainText(`You're cheering for ${mine.name}.`);
    await c.reload();
    await expect(c.locator('[data-part]')).toContainText(`You're cheering for ${mine.name}.`);
    await b.reload();
    await expect(b.locator('[data-side="from"]')).toContainText(hc);

    // two more men a side, so there is a result; everyone's Man Power is on
    for (const [i, h] of ['f1_', 'f2_', 'f3_', 'f4_'].entries()) {
      const f = await open(), handle = h + rnd(); await signup(f, handle);
      await db.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [i < 2 ? mine.id : rival.id, handle]);
      await f.request.patch('/api/man-power', { data: { on: true }, headers: { origin: baseURL! } });
      expect((await f.request.post('/api' + url, { data: { play: i < 2 ? 'from' : 'to', cheer: null }, headers: { origin: baseURL! } })).status()).toBe(200);
      await f.context().close();
    }
    await b.request.patch('/api/man-power', { data: { on: true }, headers: { origin: baseURL! } });

    // seven days later
    await db.query(`UPDATE operational.fireside_challenges SET starts_at = now() - interval '7 days 1 minute', ends_at = now() - interval '1 minute' WHERE id = $1`, [url.split('/').pop()]);
    for (const [p, words] of [[a, 'You won, brothers'], [b, `${mine.name} won this one`], [c, `${mine.name} won`]] as const) {
      await p.reload();
      await expect(p.getByRole('heading', { level: 1 })).toHaveText(words);
      expect(await p.locator('main').innerText()).not.toMatch(/points|score is|\b\d+ Man Power/i);
    }
    await expect(b.locator('main')).toContainText('Every step you took this week still counts for you.');
    await clean(b);
    await a.getByRole('link', { name: 'See the board' }).click();
    await expect(a.locator(`[data-fireside="${mine.id}"] td`).nth(1)).toHaveText('1');
    await expect(a.locator(`[data-fireside="${rival.id}"] td`).nth(3)).toHaveText('1');
    await clean(a);
  });

  test('"No thanks" is his alone and costs nothing', async ({ page: a, browser, baseURL }) => {
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage(), [ha, hb] = ['pa_' + rnd(), 'pb_' + rnd()];
    await signup(a, ha); await signup(b, hb);
    const mine = await fireside(ha), rival = await fireside(hb);
    const r = await a.request.post('/api/challenges', { data: { from: mine.id, to: rival.id, theme: 'rugby' }, headers: { origin: baseURL! } });
    const { id } = await r.json();
    await b.goto('/challenges/' + id);
    await b.locator('[data-action="mj26.hide"]').click();
    await expect(b.locator('main')).toContainText('Nobody is told');
    await b.goto('/challenges');
    await expect(b.locator('main')).toHaveAttribute('data-state', 'ok');
    await expect(b.getByRole('link', { name: mine.name })).toHaveCount(0);
    await a.goto('/challenges/' + id);
    await expect(a.locator('main')).toHaveAttribute('data-phase', 'invited');
  });

  test('F221: the side he picked by mistake goes back with Undo: to the side before, and to none at all', async ({ page: a, browser, baseURL }) => {
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage(), [ha, hb] = ['pa_' + rnd(), 'pb_' + rnd()]; await signup(a, ha); await signup(b, hb);
    const mine = await fireside(ha), rival = await fireside(hb), { id } = await (await a.request.post('/api/challenges', { data: { from: mine.id, to: rival.id, theme: 'rugby' }, headers: { origin: baseURL! } })).json();
    await b.goto('/challenges/' + id); await b.locator('[data-action="mj26.accept"]').click(); await expect(main(b, 'MJ-27')).toBeVisible(); await a.goto('/challenges/' + id);
    const undo = a.locator('[data-kit="toaster"]').getByRole('button', { name: 'Undo' }), stored = async () => (await db.query(`SELECT p.part || ' ' || p.side AS p FROM operational.challenge_parts p JOIN operational.accounts x ON x.id = p.account_id WHERE x.handle = $1 AND p.challenge_id = $2 ORDER BY 1`, [ha, id])).rows.map((r) => r.p);
    await a.getByRole('button', { name: `Play for ${mine.name}` }).click(); await expect(main(a, 'MJ-28')).toBeVisible(); expect(await stored()).toEqual(['play from']); await clean(a);
    await undo.click(); await expect(main(a, 'MJ-27')).toBeVisible(); await expect(a.locator('[data-kit="toaster"]')).toContainText('Undone.'); expect(await stored()).toEqual([]);
    await a.getByRole('button', { name: `Play for ${mine.name}` }).click(); await expect(main(a, 'MJ-28')).toBeVisible(); await a.locator('[data-action="mj28.change"]').click(); await a.getByRole('button', { name: `Cheer for ${mine.name}` }).click();
    await expect(a.locator('[data-part]')).toContainText(`You're cheering for ${mine.name}.`); await undo.last().click(); await expect(a.locator('[data-part]')).toContainText(`You're playing for ${mine.name}.`); expect(await stored()).toEqual(['play from']);
    await b.context().close();
  });

  test('the server cannot be reached: the page says so and can try again', async ({ page }) => {
    await signup(page, 'pd_' + rnd());
    await page.route('**/api/challenges*', (r) => r.abort());
    await page.goto('/challenges');
    await expect(page.locator('main')).not.toHaveAttribute('data-state', /ok|loading/);
    await page.unroute('**/api/challenges*');
    await page.getByRole('button', { name: /try again/i }).click();
    await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  });

  test('the walkthrough: four stops, forward and back, and Skip from any of them', async ({ page }) => {
    await page.goto('/challenges/walkthrough');
    for (let i = 1; i < 4; i++) { await expect(page.locator('main')).toHaveAttribute('data-stop', String(i)); await page.locator('[data-action="mj32.next"]').click(); }
    await expect(page.locator('main h1')).toBeFocused();
    await page.locator('[data-action="mj32.back"]').click();
    await expect(page.locator('main')).toHaveAttribute('data-stop', '3');
    await expect(page.getByRole('link', { name: 'Skip' })).toHaveAttribute('href', '/challenges');
  });
});
