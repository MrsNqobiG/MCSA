import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';
import pg from 'pg';

/** F23 (N14, PF-01, A15, N100, N101): what a man picks to show is what another man gets, and a milestone reaches his crew only when he sends it. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  // the pretend outage below must not slip past through the service worker
  const page = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } })).newPage();
  await page.goto('/help');
  const handle = 'pd_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle };
}
const sql = async (q: string, args: unknown[]) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query(q, args)).rows; } finally { await db.end(); } };
async function clean(page: Page) {
  await settled(page); // F79: the screen as it stands, not while it eases in (Safari on CI read a button mid-fade)
  // F134: the screen eases in over 180 ms (look.css) and is read as it stands, not half-way (as look-modes.spec.ts, F106).
  // On the Safari engine in CI the scan caught the brother's profile mid-ease: its first button read under 4.5:1.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => {}))));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
test.beforeEach(async ({ request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('his province and languages: nobody sees them until he saves, then another man does, and he can take them off', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  // the Mute link is there only once the server has answered about him
  const profile = async () => { await b.page.goto(`/?screen=member&man=${a.handle}`); await expect(b.page.locator('[data-screen-label="A15 Member profile"] a[href^="/safety/mute"]')).toBeVisible(); };
  const about = b.page.locator('[data-screen-label="A15 Member profile"] .me .lk-meta');
  await profile(); await expect(about).toHaveText('');
  // real men on real pages are not called demo data; the samples on Home still are
  await expect(b.page.locator('.demo-chip')).toHaveCount(0);
  for (const s of ['profile', 'notifs', 'settings']) { await b.page.goto('/?screen=' + s); await expect(b.page.locator('.phone')).toHaveAttribute('data-screen', s); await expect(b.page.locator('.demo-chip'), s).toHaveCount(0); }
  await b.page.goto('/?screen=learn'); await expect(b.page.locator('.demo-chip')).toBeVisible(); // sample lessons are still labelled

  await a.page.goto('/profile/edit');
  const form = a.page.locator('[data-part="details"]'), save = form.getByRole('button', { name: 'Save' });
  await form.getByLabel('Province').selectOption('KwaZulu-Natal');
  for (const l of ['isiZulu', 'English']) await form.getByLabel(l).check();
  await expect(form.getByRole('status')).toHaveText('Not saved yet.');
  await clean(a.page);
  // no answer from the server: he is told, and his picks stay
  await a.page.route('**/api/profile/details', (r) => r.abort());
  await save.click();
  await expect(form.getByRole('status')).toContainText("can't say if that went through");
  await expect(form.getByLabel('Province')).toHaveValue('KwaZulu-Natal');
  await a.page.unroute('**/api/profile/details');
  await profile(); await expect(about).toHaveText('');

  await save.click();
  await expect(form.getByRole('status')).toHaveText('Saved. Other men see this now.');
  await profile(); await expect(about).toHaveText('KwaZulu-Natal · Speaks English, isiZulu');
  await clean(b.page);
  // a pick changed after a save is not saved, and the page stops saying it is
  await form.getByLabel('Province').selectOption('');
  await expect(form.getByRole('status')).toHaveText('Not saved yet.');
  await a.page.goto('/profile/preview');
  await expect(a.page.locator('[data-part="about"]')).toContainText('KwaZulu-Natal');
  await expect(a.page.locator('[data-part="about"]')).toContainText('Speaks English, isiZulu');
  await a.page.getByLabel('A man in your crew').check();
  await expect(a.page.locator('[data-part="crew"]')).toContainText('You are not in a crew.');
  await clean(a.page);

  await a.page.goto('/profile/edit');
  await expect(form.getByLabel('isiZulu')).toBeChecked();
  await form.getByLabel('Province').selectOption('');
  for (const l of ['isiZulu', 'English']) await form.getByLabel(l).uncheck();
  await save.click();
  await expect(form.getByRole('status')).toHaveText('Saved. Neither one shows on your profile.');
  await profile(); await expect(about).toHaveText('');
});

test('only the listed choices, and only his own', async ({ browser, baseURL, request }) => {
  const a = await man(browser, baseURL!);
  for (const bad of [{ province: 'Soweto', languages: [] }, { province: null, languages: ['I am sick'] }, { province: null }]) expect((await send(a.page, 'POST', '/api/profile/details', bad)).status).toBe(400);
  expect((await request.get('/api/profile/details')).status()).toBe(401);
  expect((await request.post('/api/profile/details', { headers: { origin: baseURL! }, data: { province: null, languages: [] } })).status()).toBe(401);
});

test('a welcome card opens the man it is about', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  await a.page.goto('/welcome/card');
  await a.page.locator('[data-action="n100.share"]').click();
  await expect.poll(async () => ((await send(b.page, 'GET', '/api/welcome')).body.strip as { handle: string }[]).some((m) => m.handle === a.handle)).toBe(true);
  await b.page.goto('/majita/new-brothers');
  await b.page.getByRole('link', { name: a.handle }).click();
  await expect(b.page.locator('[data-screen-label="A15 Member profile"]')).toContainText(a.handle);
});

test('a profile link never shows words that are not a handle, nor the sample man first', async ({ browser, baseURL, request }) => {
  const a = await man(browser, baseURL!);
  expect(await (await request.get(`/?screen=member&man=${a.handle}`)).text()).not.toContain('Thabo_Rise');
  await a.page.goto('/?screen=member&man=Call%20this%20help%20number');
  await expect(a.page.locator('.phone')).toHaveAttribute('data-screen', 'member');
  await expect(a.page.locator('.phone')).not.toContainText('Call this help number');
});

test('he joins on the screens and opens his profile at once: it is his, never the sample', async ({ page }) => {
  await page.goto('/?screen=popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const handle = 'pj_' + Math.random().toString(36).slice(2, 10);
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await expect(page.locator('.codes li')).toHaveCount(5);
  await page.route('**/api/profile/avatar', (r) => r.abort()); // no walk-out, so no reload
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-action="goHome"]:visible').first().click();
  await expect(page.locator('[data-screen-label="A4 Home feed"]').locator('[data-action="p.respect"], [data-empty]').first()).toBeVisible(); // F25: real posts, or none yet; never an endless wait
  await expect(page.locator('[data-screen-label="A4 Home feed"]')).not.toContainText('Three weeks sober today');
  await page.getByRole('button', { name: 'You', exact: true }).click();
  const p = page.locator('.phone[data-screen="profile"]');
  await expect(p).toContainText(handle);
  await expect(p).not.toContainText(/RiseTogether|rise_bro|128|James|[1-9] of \d+ tracks done/);
  await expect(page.locator('.demo-chip')).toHaveCount(0);
});

test('a milestone goes to his crew only when he sends it', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const crew = 'Crew ' + Math.random().toString(36).slice(2, 9);
  // a crew needs a moderator's yes (crews.spec.ts proves that); here it is written
  const id = 'k-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  const code = Array.from({ length: 8 }, () => 'ABCDEFGH'[Math.floor(Math.random() * 8)]).join('');
  await sql(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, held_by, charter_version) SELECT $1, $2, $3, 'money', 'English', 'evening', 1, 1080, 'open', id, 'v0' FROM operational.accounts WHERE handle = $4`, [id, code, crew, a.handle]);
  await sql(`INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, tier, held_by) SELECT $1, $2, 'A crew', false, NULL, true, 'crew', id FROM operational.accounts WHERE handle = $3`, [id, crew, a.handle]);
  await sql(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 'v0' FROM operational.accounts WHERE handle = ANY($2)`, [id, [a.handle, b.handle]]);
  await sql(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = ANY($2)`, [id, [a.handle, b.handle]]);
  expect((await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'here today' })).status).toBe(200);
  await a.page.goto('/milestones/first-fireside');
  await clean(a.page);
  await a.page.getByRole('button', { name: `Share with ${crew}` }).click();
  const box = a.page.getByLabel('Message your crew');
  await expect(box).not.toHaveValue('');
  const words = await box.inputValue();
  await b.page.goto(`/crews/${id}`); await expect(b.page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(b.page.locator('.chat')).not.toContainText(words);
  await a.page.getByRole('button', { name: 'Send to crew' }).click();
  await expect(a.page.locator('.chat')).toContainText(words);
  await b.page.reload(); await expect(b.page.locator('.chat')).toContainText(words);
  // Back never fills his box again with what he already sent
  await expect(box).toHaveValue('');
  await a.page.getByRole('link', { name: /^Change or delete your message/ }).first().click(); await expect(a.page).toHaveURL(/\/posts\//);
  await a.page.goBack(); await expect(a.page.locator('.chat')).toContainText(words); await expect(box).toHaveValue('');
  // a shoutout starts from his name in the crew
  await a.page.getByRole('link', { name: `Send ${b.handle} a shoutout` }).click();
  await a.page.getByLabel('Your shoutout (one line)').fill('Sharp for Sunday');
  await a.page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect.poll(async () => JSON.stringify((await send(b.page, 'GET', '/api/shoutouts')).body)).toContain('Sharp for Sunday');
  // joining a crew is a milestone
  await a.page.goto('/profile/milestones'); await expect(a.page.locator('[data-milestone="first-crew"]')).toBeVisible();
  // and How others see me shows the crew to him
  await a.page.goto('/profile/preview'); await a.page.getByLabel('A man in your crew').check();
  await expect(a.page.locator('main')).toContainText('This is what a man in your crew sees.');
  await expect(a.page.locator('[data-part="crew"]')).toContainText(crew);
  await clean(a.page);
  expect((await send(a.page, 'PATCH', `/api/crews/${id}`, { hideRow: true })).status).toBe(200);
  await a.page.reload(); await a.page.getByLabel('A man in your crew').check();
  await expect(a.page.locator('[data-part="crew"]')).toContainText('It still shows on your messages.');
});
