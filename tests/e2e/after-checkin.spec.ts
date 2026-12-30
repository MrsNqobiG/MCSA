import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

/** F40 (MJ-02, MJ-22): after a check-in he may see how many men checked in, and is asked if he wants to talk. Nothing is sent for him. */
test.use({ viewport: { width: 320, height: 700 }, serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const join = async (page: Page) => {
  const me = 'ac_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, me)).toBe(200);
  return me;
};
const tap = async (page: Page, face: number) => {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
  await page.locator('[data-action="m.pickAndClose"]').nth(face).click(); if (face) await page.locator('[data-action="checkIn"]').click();
};
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('[data-screen-code="MJ-22"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const row = (page: Page) => page.locator('[data-screen-code="MJ-22"]'), asked = (page: Page) => row(page).getByRole('link', { name: 'Write it in my journal' });

test('ON-18: from his check-in to the map, on a day too quiet to show any province', async ({ page }) => {
  await join(page); await tap(page, 2); await expect(asked(page)).toBeVisible();
  await row(page).getByText('More', { exact: true }).click(); await row(page).getByRole('link', { name: 'See the map' }).click();
  const map = page.locator('.phone[data-screen="map"]'); await expect(map).toBeVisible(); await expect(map.locator('a[href="/help"], .help-badge, [data-action="goHelp"]').first()).toBeAttached();
});

test('an ordinary face: how many men, then his journal with a start he can use or clear; nothing is kept or sent by itself', async ({ page }) => {
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  for (let i = 0; i < 12; i++) await sql.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source, at) VALUES ($1, '\\x00', 'app', date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg')`, [randomUUID()]);
  await sql.end();
  await join(page);
  const posted: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') posted.push(new URL(r.url()).pathname); });
  await tap(page, 2);
  await expect(asked(page)).toBeVisible();
  await expect(row(page).getByRole('status')).toHaveText(/^You're one of \d*[05] majita who checked in today\.$/, { timeout: 15_000 });
  await expect(row(page)).not.toContainText(/streak|man power/i);
  await expect(row(page).locator('[data-grootman-link]')).toHaveCount(0); // F103: he has no grootman, so none is offered
  await row(page).getByText('More', { exact: true }).click();
  await expect(row(page).getByRole('button', { name: 'Go to a Fireside' })).toBeVisible();
  await expect(row(page).getByRole('link', { name: 'See the map' })).toHaveAttribute('href', '/?screen=map'); // ON-18
  await clean(page);
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await clean(page);
  await asked(page).click();
  const box = page.getByLabel('Write what you want');
  await expect(box).toHaveValue('What is on my mind today: ');
  expect(new URL(page.url()).search).toBe('');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Write something first. Even one line is fine.');
  expect(posted.filter((p) => p !== '/api/checkin' && !p.includes('notifications'))).toEqual([]);
  await page.waitForTimeout(500);
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await expect(page.getByLabel('Write what you want')).toHaveValue('');
});

test('"Not now" closes it and it stays closed; it is still there to open later, and leads to a professional', async ({ page }) => {
  await join(page); await tap(page, 3);
  await row(page).getByRole('button', { name: 'Not now' }).click();
  await expect(asked(page)).toBeHidden();
  await expect(row(page).getByText('Want to talk about it?')).toBeFocused();
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).checkedInToday).toBe(true);
  await page.getByRole('button', { name: 'Rooms' }).first().click(); // away and back inside the app, with no reload
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'rooms');
  await page.getByRole('button', { name: 'Majita' }).first().click();
  await expect(row(page).getByText('Want to talk about it?')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(asked(page)).toBeHidden();
  await row(page).getByText('Want to talk about it?').click();
  await row(page).getByRole('button', { name: 'Talk to a professional' }).click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'experts');
});

test('the heaviest face: the help numbers first; back on Majita the row is closed and gives no number of men', async ({ page }) => {
  await join(page);
  let counted = 0;
  page.on('request', (r) => { if (r.url().endsWith('/api/checkin/today')) counted++; });
  await tap(page, 0);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'help');
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').filter({ visible: true }).first().click({ timeout: 5000 }); // inside the app, with no reload
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await expect(row(page).getByText('Want to talk about it?')).toBeVisible();
  await expect(asked(page)).toBeHidden();
  await page.waitForTimeout(900);
  await expect(row(page)).not.toContainText("You're one of");
  expect(counted).toBe(0);
});

test('left open overnight, yesterday\'s check-in is not shown as today\'s; a man who takes back his yes is told no number', async ({ page }) => {
  await join(page); await tap(page, 2);
  await expect(asked(page)).toBeVisible();
  await expect.poll(async () => (await (await page.request.get('/api/checkin/today')).json()).mine).toBe(true);
  await page.evaluate(async () => fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'special_info_feelings', granted: false }) }));
  expect(await (await page.request.get('/api/checkin/today')).json()).toEqual({ ok: true, mine: false, men: null });
  await page.evaluate(() => { const was = Date.now; Date.now = () => was() + 26 * 3_600_000; document.dispatchEvent(new Event('visibilitychange')); });
  await expect(row(page)).toHaveCount(0);
  // with his yes taken back, a tap is refused, and since main's F40 the card never says "Checked in" for it
  await tap(page, 2);
  await expect(page.getByText('Not saved. Check what you said yes to under Privacy, then try again.')).toBeVisible();
  await expect(row(page)).toHaveCount(0);
  // the same when another screen was open through the night (he has said yes again)
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'special_info_feelings', granted: true }) })).status)).toBe(200);
  await tap(page, 2); await expect(asked(page)).toBeVisible();
  await page.getByRole('button', { name: 'Rooms' }).first().click(); await expect(row(page)).toHaveCount(0);
  await page.evaluate(() => { const was = Date.now; Date.now = () => was() + 26 * 3_600_000; });
  await page.getByRole('button', { name: 'Majita' }).first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home'); await page.waitForTimeout(300);
  await expect(row(page)).toHaveCount(0); await expect(page.getByText('Checked in. See you tomorrow.')).toHaveCount(0);
});

test('a man who has not checked in sees no row, and is told no number', async ({ page }) => {
  await join(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await expect(page.locator('[data-action="openCheckin"]').first()).toBeVisible();
  await expect(row(page)).toHaveCount(0);
  expect(await page.evaluate(async () => (await fetch('/api/checkin/today')).json())).toEqual({ ok: true, mine: false, men: null });
  await page.context().clearCookies();
  expect((await page.request.get('/api/checkin/today')).status()).toBe(401);
});

test('his own crew is offered by name, with a line ready in the box that he can send or leave', async ({ page }) => {
  const me = await join(page), crew = 'k-' + randomUUID().replaceAll('-', '').slice(0, 10), sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  await sql.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Sunday men', 'fatherhood', 'English', 'Evening', 'open', $2, 't', 0, 960)`, [crew, crew.slice(2, 10).toUpperCase().replace(/0/g, 'G').replace(/1/g, 'H')]);
  await sql.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = $2`, [crew, me]);
  await sql.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier) VALUES ($1, 'Sunday men', 'A crew', false, true, 'crew')`, [crew]);
  await sql.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [crew, me]);
  await tap(page, 2);
  await row(page).getByRole('link', { name: 'My crew: Sunday men' }).click();
  const box = page.getByLabel('Message your crew');
  await expect(box).toHaveValue("I'd like to talk today, if someone has time.");
  expect((await sql.query('SELECT 1 FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE a.handle = $1', [me])).rowCount).toBe(0);
  await page.getByRole('button', { name: 'Send to crew' }).click();
  await expect(box).toHaveValue('');
  await page.reload();
  await expect(box).toHaveValue(''); // not offered again
  await expect.poll(async () => (await sql.query('SELECT p.body FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE a.handle = $1', [me])).rows.map((r) => r.body)).toEqual(["I'd like to talk today, if someone has time."]);
  await sql.end();
});

test('F221: the number arriving while his finger is down does not move the link he is tapping', async ({ page }) => {
  await join(page);
  let arrive = () => {}; const held = new Promise<void>((ok) => { arrive = ok; });
  await page.route('**/api/checkin/today', async (r) => { await held; await r.fulfill({ json: { ok: true, mine: true, men: 10 } }); });
  await tap(page, 2);
  await expect(asked(page)).toBeVisible();
  await asked(page).scrollIntoViewIfNeeded();
  const before = (await asked(page).boundingBox())!;
  await page.mouse.move(before.x + 40, before.y + 6); await page.mouse.down();
  arrive();
  await expect(row(page)).toContainText("You're one of 10 majita");
  await page.mouse.up();
  await expect(page).toHaveURL(/\/journal/);
});

test('F221: his crews coming late never move "Talk to a professional" or "Not now"; the links wait for them a second at most', async ({ page }) => {
  await join(page);
  let arrive = () => {}; const held = new Promise<void>((ok) => { arrive = ok; });
  await page.route('**/api/crews', async (r) => { await held; await r.fulfill({ json: { ok: true, crews: [{ id: 'k-late', name: 'Sunday men' }] } }); });
  await page.route('**/api/checkin/today', (r) => r.fulfill({ json: { ok: true, mine: true, men: null } }));
  await tap(page, 2);
  const pro = row(page).getByRole('button', { name: 'Talk to a professional' }), notNow = row(page).getByRole('button', { name: 'Not now' });
  await expect(pro).toBeVisible({ timeout: 2500 }); // the crews have not answered
  await expect(asked(page)).toBeVisible();
  await notNow.scrollIntoViewIfNeeded();
  const [p, n] = [(await pro.boundingBox())!, (await notNow.boundingBox())!];
  await page.mouse.move(p.x + 40, p.y + 6); await page.mouse.down();
  arrive();
  await expect(row(page).getByRole('link', { name: 'My crew: Sunday men' })).toBeVisible();
  expect([await pro.boundingBox(), await notNow.boundingBox()]).toEqual([p, n]);
  await page.mouse.up();
  await expect(row(page)).toHaveCount(0); // the tap was his: he has left Majita for the professionals
});

test('F221: crews that answer in time stand in their usual place, and nothing shows before them', async ({ page }) => {
  await join(page);
  await page.route('**/api/crews', async (r) => { await new Promise((ok) => setTimeout(ok, 300)); await r.fulfill({ json: { ok: true, crews: [{ id: 'k-soon', name: 'Sunday men' }] } }); });
  await tap(page, 2);
  await expect(asked(page)).toBeVisible();
  expect((await row(page).locator('ul').first().locator('li').allInnerTexts()).map((t) => t.trim())).toEqual(['Write it in my journal', 'My crew: Sunday men', 'Talk to a professional']);
});

test('words he takes out of the journal start are not kept on his phone', async ({ page }) => {
  await join(page); await page.goto('/journal?start=1');
  const box = page.getByLabel('Write what you want');
  await expect(box).toHaveValue('What is on my mind today: ');
  await box.fill('What is on my mind today: my brother'); await page.waitForTimeout(900);
  await box.fill('What is on my mind today:'); await page.waitForTimeout(900);
  await page.goto('/journal'); await expect(box).toBeEnabled(); await page.waitForTimeout(500);
  await expect(box).toHaveValue('');
});

test('F103: a man with a grootman is offered him by name; the link opens My grootman with help on it, and nothing about his check-in goes to him', async ({ page }) => {
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  try {
    const him = await join(page);
    await page.context().clearCookies();
    const me = await join(page);
    const posted: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET') posted.push(`${r.method()} ${new URL(r.url()).pathname}`); });

    await sql.query(`INSERT INTO operational.mentorship (member_id, grootman_id) SELECT m.id, g.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [me, him]);
    const before = (await sql.query(`SELECT count(*)::int AS n FROM operational.dm_messages`).catch(() => ({ rows: [{ n: -1 }] }))).rows[0].n;
    await tap(page, 2);
    const link = row(page).locator('[data-grootman-link]');
    await expect(link).toHaveText(`My grootman: @${him}`);
    await clean(page);
    await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await clean(page);
    await link.click();
    const a25 = page.locator('[data-screen-label="A25 My grootman"]');
    await expect(a25).toHaveAttribute('data-grootman', 'has');
    await expect(a25.getByRole('heading', { name: `@${him}` })).toBeVisible();
    await expect(a25.getByRole('button', { name: 'Get help now' })).toBeVisible();
    await expect(a25).toContainText('He does not handle a crisis alone.');
    // only his own check-in was sent; nothing went to the grootman, and no message was made for him
    expect(posted.filter((p) => !/\/api\/checkin/.test(p))).toEqual([]);
    const after = (await sql.query(`SELECT count(*)::int AS n FROM operational.dm_messages`).catch(() => ({ rows: [{ n: -1 }] }))).rows[0].n;
    expect(after).toBe(before);
    expect((await sql.query(`SELECT count(*)::int AS n FROM operational.notifications n JOIN operational.accounts a ON a.id = n.account_id WHERE a.handle = $1`, [him]).catch(() => ({ rows: [{ n: 0 }] }))).rows[0].n).toBe(0);
  } finally { await sql.end(); }
});

test('F391: a start waits in the majita\'s box; left unused it is gone, his own words are never replaced, and it goes only when he sends it', async ({ page }) => {
  const me = await join(page), START = "I'd like to talk today, if someone has time.", posted: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/posts')) posted.push(r.url()); });
  const box = page.locator('.phone[data-screen="composer"] textarea'), back = () => page.locator('.phone[data-screen="composer"] [data-action="back"]').click();
  const toBox = async () => {
    if (!(await row(page).getByText('More', { exact: true }).isVisible())) await row(page).getByText('Want to talk about it?').click();
    const go = row(page).getByRole('button', { name: 'Say it to the majita' }); if (!(await go.isVisible())) await row(page).getByText('More', { exact: true }).click();
    await go.click();
  };
  await tap(page, 2); await expect(asked(page)).toBeVisible();
  await toBox(); await expect(box).toHaveValue(START); await back();
  await expect(row(page)).toBeVisible(); await page.locator('[data-action="goComposer"]').click(); await expect(box).toHaveValue(''); // left unused: gone
  await box.fill('made up: my own words'); await back(); await toBox(); await expect(box).toHaveValue('made up: my own words');
  await box.fill(''); await back(); await toBox(); await expect(box).toHaveValue(START); expect(posted).toEqual([]);
  await page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click(); await page.locator('[data-action="share"]').click();
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { await expect.poll(async () => (await db.query('SELECT p.body FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE a.handle = $1', [me])).rows.map((r) => r.body)).toEqual([START]); } finally { await db.end(); }
});
