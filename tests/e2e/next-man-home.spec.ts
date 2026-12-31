import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { NUMBERS } from './lines';

/** F329: the app's page is the first man's, his sign-in ended by itself, and another man has signed in on the same phone: in a second tab, or before
 *  somebody comes Back to the page. Nothing of the first man's may be read or pressed there; HELP, a request on its way and new recovery codes stay. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ request }) => { test.skip(!process.env.PG_URL_OWNER || !(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });
const db = async (q: string, a: unknown[]) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(q, a)).rows; } finally { await c.end(); } };
const post = (page: Page, u: string, b: unknown) => page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), [u, b] as const);
const account = (h: string) => ({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
const name = () => 'hn_' + randomBytes(5).toString('hex');
async function signUp(page: Page) {
  const h = name(); await page.goto('/help'); expect((await post(page, '/api/auth/signup', account(h))).ok).toBe(true);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(800); return h;
}
const covered = (page: Page) => page.locator('[data-host-screen="next-man"]');
const screen = (page: Page) => page.locator('.phone').getAttribute('data-screen');
const keptWhole = (page: Page) => page.evaluate(() => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
/** a press of his was stopped or refused: he is told, and MCSA opens for the next man when he says so */
async function told(page: Page) { await expect(covered(page)).toContainText('it may not have been saved'); await page.waitForTimeout(700); await covered(page).getByRole('button', { name: 'Open MCSA' }).click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); }
const WORDS = 'WORDS OF THE FIRST MAN', NOTICE = 'NOTICE OF THE FIRST MAN';
/** the first man, with something real of his on every screen */
async function first(page: Page) {
  const h = await signUp(page); await post(page, '/api/rooms/join', { roomId: 'father' }); const { postId } = await post(page, '/api/posts', { roomId: 'father', body: WORDS });
  expect((await post(page, '/api/saved', { postId, on: true })).ok).toBe(true); await db(`INSERT INTO operational.notifications (account_id, kind, text) SELECT id, 'Mentions', $2 FROM operational.accounts WHERE handle = $1`, [h, NOTICE]); return h;
}
async function open(page: Page, at: string) {
  await page.goto('/?screen=' + ({ room: 'rooms', roomSettings: 'rooms' }[at] ?? at)); await page.waitForTimeout(1200);
  if (at.startsWith('room')) await page.locator('[data-action="r.open"]', { hasText: 'Fatherhood' }).first().click(); if (at === 'roomSettings') await page.locator('[data-action="goRoomSettings"]').click(); if (at === 'learn') await page.locator('[data-action="tr.open"]').first().click(); await page.waitForTimeout(1000);
}
/** his sign-in ends by itself, and another man signs in, in a second tab */
async function next(context: BrowserContext) { await context.clearCookies({ name: 'mcsa_session' }); const two = await context.newPage(), h = await signUp(two); await two.waitForTimeout(300); return { two, h }; }
/** what is stored for a man, so that a press that lands on him shows */
const stored = (h: string) => db(`SELECT (SELECT count(*) FROM operational.saved_posts s WHERE s.account_id = a.id)::int saved, (SELECT count(*) FROM operational.room_prefs p WHERE p.account_id = a.id)::int prefs, (SELECT count(*) FROM operational.posts p WHERE p.account_id = a.id)::int posts, to_jsonb(a)::text AS row FROM operational.accounts a WHERE handle = $1`, [h]);

const MARKS: Record<string, (h: string) => string> = { home: () => WORDS, profile: (h) => h, notifs: () => NOTICE, saved: () => WORDS, room: () => WORDS, roomSettings: () => 'Fatherhood', learn: () => 'Dr Mokoena', privacy: () => 'Same four switches' };
for (const way of ['in a second tab', 'before he comes Back']) for (const at of Object.keys(MARKS)) test(`another man signs in ${way}: nothing of the first man's stays on ${at}, and MCSA opens for him`, async ({ page, context }) => {
  const h1 = await first(page); await open(page, at); const mark = MARKS[at](h1); await expect(page.locator('.phone'), 'his, before').toContainText(mark, { ignoreCase: true });
  if (way === 'before he comes Back') await page.evaluate(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true)); // a kept page hears nothing
  await page.route('**/api/health', (r) => r.abort()); // it can't open anew yet, so what stands there meanwhile can be read
  const { two, h } = await next(context); await two.close(); if (way === 'before he comes Back') await keptWhole(page); else await page.bringToFront();
  await expect(covered(page)).toBeVisible({ timeout: 4000 }); const all = (await page.content()).toLowerCase(); for (const m of [mark, h1, WORDS, NOTICE]) expect(all, m).not.toContain(m.toLowerCase());
  await page.unroute('**/api/health'); await covered(page).getByRole('button', { name: 'Open MCSA' }).click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await page.goto('/?screen=profile'); await expect(page.locator('.phone')).toContainText(h, { ignoreCase: true });
});

test('no signal: the page is covered, not left on an error page; Help opens the numbers; with signal it opens for the next man', async ({ page, context }) => {
  const h1 = await first(page); await open(page, 'profile'); await page.route('**/api/health', (r) => r.abort()); const { two } = await next(context); await context.setOffline(true); await page.unroute('**/api/health'); await two.close(); await keptWhole(page);
  await expect(covered(page)).toBeVisible(); expect(await page.locator('.phone').innerText()).not.toContain(h1); expect((await page.content()).toLowerCase()).not.toContain(h1);
  await covered(page).getByRole('button', { name: 'Help' }).click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await page.waitForTimeout(600); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.locator('[data-action="back"]').first().click(); await expect(covered(page)).toBeVisible(); await context.setOffline(false); await page.waitForURL((u) => u.pathname === '/' && !u.search); await expect(covered(page)).toHaveCount(0);
});

const PRESS: Record<string, string> = { home: '[data-action="p.save"]', notifs: '[data-action="markRead"]', roomSettings: '[data-action="rs.toggle"]', learn: '[data-action="lessonNext"]' };
for (const [at, sel] of Object.entries(PRESS)) test(`the phone can't tell who is here (${at}): the press is refused, nothing is saved as the next man's, and the page is closed`, async ({ page, context }) => {
  await first(page); await open(page, at);
  // another man's sign-in that this phone has not written down: only the server knows
  const h2 = name(); await context.clearCookies({ name: 'mcsa_session' }); expect((await context.request.post('/api/auth/signup', { data: account(h2), headers: { origin: new URL(page.url()).origin } })).ok()).toBe(true); await context.clearCookies({ name: 'mcsa_named' });
  await db(`INSERT INTO operational.notifications (account_id, kind, text) SELECT id, 'Mentions', 'HIS OWN' FROM operational.accounts WHERE handle = $1`, [h2]); const was = await stored(h2);
  let status = 0; page.on('response', (r) => { if (r.request().method() === 'POST') status ||= r.status(); });
  await page.locator(sel).first().click(); await expect.poll(() => status).toBe(409); expect(await stored(h2)).toEqual(was);
  expect((await db(`SELECT count(*)::int n FROM operational.notifications n JOIN operational.accounts a ON a.id = n.account_id WHERE a.handle = $1 AND n.read_at IS NULL AND n.text = 'HIS OWN'`, [h2]))[0].n).toBe(1);
  await told(page); await page.goto('/?screen=profile'); await expect(page.locator('.phone')).toContainText(h2, { ignoreCase: true });
});

/** nothing has told the page of the other man: the next press is the first sign */
const quiet = (page: Page) => page.evaluate(() => { for (const t of ['storage', 'focus', 'visibilitychange', 'pageshow']) window.addEventListener(t, (e) => e.stopImmediatePropagation(), true); });
async function unheard(page: Page, context: BrowserContext) { await quiet(page); const h = name(); await context.clearCookies({ name: 'mcsa_session' });
  expect((await context.request.post('/api/auth/signup', { data: account(h), headers: { origin: new URL(page.url()).origin } })).ok()).toBe(true); await expect(covered(page)).toHaveCount(0); return h; }
/** every way to help a man can see on a screen */
const WAYS = '[form="help-now"]:visible, a[href^="/help"]:visible';
test('a press as the first sign: the server refuses what it would save, nothing lands on the next man, and he is told', async ({ page, context }) => {
  await first(page); await open(page, 'roomSettings'); const h2 = await unheard(page, context), was = await stored(h2);
  const got = page.waitForResponse((r) => r.url().endsWith('/api/rooms/prefs') && r.request().method() === 'POST'); await page.locator('[data-action="rs.toggle"]').first().click(); expect((await got).status()).toBe(409); expect(await stored(h2)).toEqual(was); await told(page);
});
test('"Log out" on the first man\'s page as the first sign: the next man stays signed in', async ({ page, context }) => {
  await first(page); await open(page, 'settings'); await page.locator('[data-action="logOut"]').first().click(); const yes = page.locator('[data-action="logOutNow"]'); await expect(yes).toBeVisible(); const h2 = await unheard(page, context);
  await yes.click(); await told(page); await page.goto('/?screen=profile'); await expect(page.locator('.phone')).toContainText(h2, { ignoreCase: true });
});

// The press itself is the first sign of the other man, and it is a press for help. Supervisor, 31 Dec: with and without signal
const helpUp = async (page: Page) => { await expect(page.locator(NUMBERS).first()).toBeVisible({ timeout: 4000 }); await page.waitForTimeout(1500); await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(covered(page)).toHaveCount(0); };
for (const signal of [true, false]) test.describe(signal ? 'help as the first press, with signal' : 'help as the first press, no signal', () => {
  const cut = async (context: BrowserContext) => { if (!signal) await context.setOffline(true); };
  for (const at of [...Object.keys(MARKS), 'composer', 'directory', 'map', 'rally', 'settings', 'popia', 'experts', 'search', 'avatar']) test(`every way to help on ${at}`, async ({ page, context }) => {
    for (let i = 0, n = 1; i < n; i++) { // each one as its own first press
      await context.setOffline(false); await context.clearCookies(); await first(page); await open(page, at); n = await page.locator(WAYS).count(); expect(n, 'there is a way to help on it').toBeGreaterThan(0); await unheard(page, context); await cut(context);
      const way = page.locator(WAYS).nth(i), link = (await way.getAttribute('href')) !== null;
      // a link to /help is a page of its own; with no signal and no copy on the phone the browser can't open it, so there only the press is looked at
      if (link && !signal) await page.evaluate(() => { window.addEventListener('click', (e) => { document.title = e.defaultPrevented ? 'STOPPED' : 'WENT'; e.preventDefault(); }); });
      await way.focus(); await page.keyboard.press('Enter'); if (link && !signal) await expect(page).toHaveTitle('WENT'); else await helpUp(page);
    }
  });

  test('every number and message link on HELP and on A7, and a help button nobody has listed', async ({ page, context }) => {
    await first(page); await open(page, 'help'); await unheard(page, context); await cut(context);
    // recorded after the page's own listeners, then stopped, so that the browser does not leave for a phone app
    await page.evaluate(() => { const w = window as any; w.went = []; window.addEventListener('click', (e) => { const a = (e.target as Element).closest('a, [data-new-help]'); if (a) { w.went.push([a.getAttribute('href'), e.defaultPrevented]); e.preventDefault(); } }); });
    const links = page.locator('a[href^="tel:"]:visible, a[href^="sms:"]:visible, a[href^="https://wa.me"]:visible'), n = await links.count(); expect(n).toBeGreaterThan(3); for (let i = 0; i < n; i++) await links.nth(i).click();
    const went = await page.evaluate(() => (window as any).went); expect(went).toHaveLength(n); expect(went.filter((w: any) => w[1])).toEqual([]); await helpUp(page);
  });
  test('a new help control that no list names works as the first press', async ({ page, context }) => {
    await first(page); await open(page, 'profile'); await page.evaluate(() => { const b = document.createElement('button'); b.textContent = 'New help'; b.setAttribute('style', 'position:fixed;top:0;left:0;z-index:9999'); b.onclick = () => { document.title = 'IT WORKED'; }; document.body.append(b); });
    await unheard(page, context); await cut(context); await page.getByRole('button', { name: 'New help' }).click(); await expect(page).toHaveTitle('IT WORKED');
  });
  test('the heaviest face: the numbers at once, and nothing saved as the next man\'s', async ({ page, context }) => {
    await first(page); await page.goto('/?screen=home&overlay=checkin'); await page.waitForTimeout(1200); const h2 = await unheard(page, context), was = await stored(h2); await cut(context);
    await page.locator('[data-action="m.pickAndClose"]').first().click(); await helpUp(page); await context.setOffline(false); await page.waitForTimeout(800); expect(await stored(h2)).toEqual(was); await expect(page.locator(NUMBERS).first()).toBeVisible();
    expect((await (await context.request.get('/api/me')).json()).checkedInToday).toBe(false);
  });
  for (const where of ['composer', 'room']) test(`heavy words sent from the ${where}: never the next man's, and the help comes, before "not saved"`, async ({ page, context }) => {
    await first(page); await open(page, where); const SAID = 'I want to kill myself';
    if (where === 'room') await page.locator('.compose input').fill(SAID); else { await page.locator('textarea').first().fill(SAID); await page.locator('[data-action="r.pick"]').first().click(); }
    const h2 = await unheard(page, context), was = await stored(h2); await cut(context); await page.locator(where === 'room' ? '[data-action="sendRoomMsg"]' : '[data-action="share"]').click(); await helpUp(page);
    await context.setOffline(false); await page.waitForTimeout(1000); expect(await stored(h2)).toEqual(was); await expect(page.locator(NUMBERS).first()).toBeVisible();
    await page.locator('[data-action="back"]').first().click(); await expect(covered(page)).toContainText('it may not have been saved'); await expect(page.locator('body')).not.toContainText(SAID);
  });
  for (const how of ['twice', 'Enter', 'Space']) for (const at of ['help', 'crisis']) test(`"I'm not safe" on ${at}, pressed with ${how === 'twice' ? 'a double tap' : how}: one request, no name`, async ({ page, context }) => {
    const h1 = await first(page); await open(page, at); const h = await unheard(page, context), refs = new Set<string>(); page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) refs.add(r.postDataJSON().clientRef); }); await cut(context);
    const b = page.locator(at === 'help' ? '[data-host="help-not-safe"] button' : '[data-action="crisisNotSafe"]').first(); if (how === 'twice') await b.dblclick(); else { await b.focus(); await page.keyboard.press(how); }
    await expect(page.locator(NUMBERS).first()).toBeVisible(); const line = page.locator('[data-host="ticket-status"]'); if (!signal) { await expect(line).toContainText('not sent yet'); await context.setOffline(false); await page.evaluate(() => window.dispatchEvent(new Event('online'))); }
    await expect(line).toContainText('without your name', { timeout: 40_000 }); await page.waitForTimeout(1500); expect(refs.size, 'one request').toBe(1); const all = (await page.locator('.phone').innerText()).toLowerCase(); for (const n of [h1, h]) expect(all).not.toContain(n);
    const ids = (await db('SELECT id::text FROM operational.accounts WHERE handle = ANY($1)', [[h1, h]])).map((r) => r.id), rows = await db('SELECT to_jsonb(t)::text t FROM clinical.crisis_tickets t WHERE to_jsonb(t)::text LIKE $1', ['%' + [...refs][0] + '%']); expect(rows).toHaveLength(1); for (const id of ids) expect(rows[0].t).not.toContain(id);
  });
});

test('HELP comes first: the numbers stay where they are, the first man is not named there, and after HELP it opens for the next man', async ({ page, context }) => {
  const h1 = await first(page); await open(page, 'help'); const at = await page.locator(NUMBERS).first().boundingBox(); await next(context); await page.bringToFront(); await keptWhole(page); await page.waitForTimeout(1200);
  expect(await screen(page)).toBe('help'); expect(await page.locator(NUMBERS).first().boundingBox()).toEqual(at); expect((await page.locator('.phone').innerText()).toLowerCase()).not.toContain(h1);
  await page.locator('[data-action="back"]').first().click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
});

test('a request on its way: the same one, still without a change of name, and its status is on the screen', async ({ page, context }) => {
  const h1 = await first(page); const sent: any[] = []; await context.route('**/api/crisis/tickets', (r) => { if (r.request().method() === 'POST') sent.push(r.request().postDataJSON()); return r.abort(); });
  await open(page, 'crisis'); await page.locator('[data-action="crisisNotSafe"]').click(); const yes = page.locator('[data-action="askNowYes"]'); await yes.click({ timeout: 2000 }).catch(() => {}); await expect.poll(() => sent.length).toBeGreaterThan(0); await expect(page.locator('[data-host="ticket-status"]')).toBeVisible();
  const line = await page.locator('[data-host="ticket-status"]').innerText(); for (const at of ['crisis', 'home']) { await page.locator('[data-action="back"]').first().click(); await expect(page.locator('.phone')).toHaveAttribute('data-screen', at); } await expect(page.locator('[data-host="ticket-status"]')).toHaveCount(0); const { h } = await next(context); await page.bringToFront(); await keptWhole(page);
  await expect(page.locator('[data-host="ticket-status"]'), 'taken to it from wherever he was').toBeVisible(); await expect(page.locator(NUMBERS).first()).toBeVisible(); console.log(`REQ was "${line}" now "${await page.locator('[data-host="ticket-status"]').innerText()}"`);
  await page.waitForTimeout(5000); expect(await screen(page)).toBe('help'); expect(new Set(sent.map((s) => s.clientRef)).size, 'one request').toBe(1); expect(JSON.stringify(sent)).not.toContain(h); expect(new Set(sent.map((s) => s.pageHandle ?? s.queuedBy)).size).toBeLessThanOrEqual(1); void h1;
});

test('recovery codes just made stay until they are put away', async ({ page, context }) => {
  await page.goto('/?screen=popia'); const all = page.locator('[role=checkbox]'); await expect(all.first()).toBeEnabled(); for (const b of await all.all()) await b.click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const sheet = page.locator('[data-host-screen="join"]'), h1 = name(); await sheet.locator('input').first().fill(h1); await sheet.locator('input[type=password]').fill('correct horse battery'); await sheet.locator('input[type=password]').press('Enter'); const codes = page.locator('[data-host-screen="codes"]'); await expect(codes).toBeVisible({ timeout: 15_000 });
  const was = await codes.locator('li').allInnerTexts(); await next(context); await page.bringToFront(); await keptWhole(page); await page.waitForTimeout(1200); await expect(codes).toBeVisible(); expect(await codes.locator('li').allInnerTexts()).toEqual(was);
  await codes.locator('input[type=checkbox]').check(); await codes.locator('button.primary').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
});

for (const signal of [true, false]) test(`the same man sees no difference${signal ? ', also when he signs in again in another tab' : ', no signal'}`, async ({ page, context }) => {
  const h1 = await first(page); await open(page, 'profile'); let loads = 0; page.on('framenavigated', () => loads++);
  if (signal) { await context.clearCookies({ name: 'mcsa_session' }); const two = await context.newPage(); await two.goto('/signin'); await two.locator('input[name=handle]').fill(h1); await two.locator('input[name=passphrase]').fill('correct horse battery'); await Promise.all([two.waitForURL((u) => u.pathname !== '/signin'), two.locator('form button', { hasText: 'Sign in' }).click()]); await two.waitForTimeout(1200); await two.close(); } else await context.setOffline(true);
  await page.bringToFront(); await keptWhole(page); await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await page.waitForTimeout(1200); await expect(covered(page)).toHaveCount(0); expect(loads).toBe(0); await expect(page.locator('.phone')).toContainText(h1, { ignoreCase: true });
});

/** another man's sign-in that this phone has not written down: only the server knows */
async function unseen(page: Page, context: BrowserContext) {
  const h = name(); await context.clearCookies({ name: 'mcsa_session' }); expect((await context.request.post('/api/auth/signup', { data: account(h), headers: { origin: new URL(page.url()).origin } })).ok()).toBe(true); await context.clearCookies({ name: 'mcsa_named' }); return h;
}
test('the server check only refuses: it never says who he is, and a write that names no page is as before', async ({ page, context }) => {
  const h1 = await signUp(page), origin = new URL(page.url()).origin; const h2 = await unseen(page, context), write = (headers: Record<string, string>) => context.request.post('/api/rooms/prefs', { data: { roomId: 'father', key: 'notify', on: false }, headers: { origin, ...headers } });
  const no = await write({ 'x-page-man': h1 }); expect(no.status()).toBe(409); const said = (await no.text()) + JSON.stringify(no.headers()); for (const h of [h1, h2]) expect(said).not.toContain(h); expect((await stored(h2))[0].prefs).toBe(0); expect((await stored(h1))[0].prefs).toBe(0);
  expect((await write({ 'x-page-man': h2.toUpperCase() })).status(), 'his own, in capitals').toBe(200); expect((await write({})).status(), 'names no page').toBe(200); expect((await stored(h2))[0].prefs).toBe(1);
  const consent = await context.request.post('/api/consent', { data: { purpose: 'messages', granted: false, clientRef: crypto.randomUUID() }, headers: { origin, 'x-page-man': h2 } }); expect(consent.status(), 'his own page: he may always take a consent back').not.toBe(409);
  const help = await context.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe', clientRef: crypto.randomUUID(), consented: true, attemptedSeconds: 0, pageHandle: h1 }, headers: { origin, 'x-page-man': h1 } }); expect(help.status(), 'a request for a person is never refused').toBe(200);
  await context.clearCookies({ name: 'mcsa_session' }); expect((await write({ 'x-page-man': h1 })).status(), 'naming a man signs nobody in').toBe(401);
});

test('a request that waits goes once when signal is back: without a name, not as the next man\'s, and not lost', async ({ page, context }) => {
  await first(page); const refs = new Set<string>(); let through = false; await context.route('**/api/crisis/tickets', (r) => { if (r.request().method() === 'POST') refs.add(r.request().postDataJSON().clientRef); return through ? r.continue() : r.abort(); });
  await open(page, 'crisis'); await page.locator('[data-action="crisisNotSafe"]').click(); await page.locator('[data-action="askNowYes"]').click({ timeout: 2000 }).catch(() => {}); await expect.poll(() => refs.size).toBe(1); await page.waitForTimeout(800);
  const { h } = await next(context); await page.bringToFront(); await keptWhole(page); await page.waitForTimeout(500); through = true; await page.evaluate(() => window.dispatchEvent(new Event('online')));
  const said = page.locator('[data-host="ticket-status"]'); await expect(said).toContainText(/Sent/, { timeout: 40_000 }); const ref = [...refs][0]; expect(refs.size).toBe(1);
  const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); const { rows } = await c.query('SELECT to_jsonb(t) AS t FROM clinical.crisis_tickets t WHERE to_jsonb(t)::text LIKE $1', ['%' + ref + '%']); const ids = (await c.query('SELECT id::text FROM operational.accounts WHERE handle = $1', [h])).rows; await c.end();
  expect(rows, 'one request').toHaveLength(1); expect(JSON.stringify(rows)).not.toContain(ids[0].id); console.log(`WAITED "${await said.innerText()}" ${Object.entries(rows[0].t).filter(([k]) => /member|account|subject|person/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ')}`);
});

for (const who of ['the next man', 'the same man']) test(`words he typed in a room and sent when his sign-in had ended: ${who} afterwards`, async ({ page, context }) => {
  const h1 = await first(page), TYPED = 'TYPED BY THE FIRST MAN'; await open(page, 'room'); await page.locator('.compose input').fill(TYPED);
  if (who === 'the next man') {
    const h2 = await unseen(page, context); const got = page.waitForResponse((r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST'); await page.locator('[data-action="sendRoomMsg"]').click(); expect((await got).status()).toBe(409); await told(page);
    expect((await stored(h2))[0].posts).toBe(0); await open(page, 'room'); await expect(page.locator('.compose input')).toHaveValue(''); await page.goto('/?screen=composer'); await page.waitForTimeout(1000); expect(await page.content()).not.toContain(TYPED); expect(await page.locator('textarea').first().inputValue()).not.toContain(TYPED);
  } else {
    await context.clearCookies({ name: 'mcsa_session' }); const two = await context.newPage(); await two.goto('/signin'); await two.locator('input[name=handle]').fill(h1.toUpperCase()); await two.locator('input[name=passphrase]').fill('correct horse battery'); await Promise.all([two.waitForURL((u) => u.pathname !== '/signin'), two.locator('form button', { hasText: 'Sign in' }).click()]); await two.goto('/?screen=home'); await two.waitForTimeout(1000); await two.close();
    await page.bringToFront(); await keptWhole(page); await page.waitForTimeout(800); await expect(covered(page)).toHaveCount(0); await expect(page.locator('.compose input')).toHaveValue(TYPED); await page.locator('[data-action="sendRoomMsg"]').click(); await expect.poll(async () => (await stored(h1))[0].posts).toBe(2);
  }
});

test('choosing a picture on the first man\'s page is not saved as the next man\'s', async ({ page, context }) => {
  await first(page); await page.goto('/?screen=avatar'); await page.locator('#describe-text').fill('dreads and a beard'); await page.getByRole('button', { name: 'Find my avatar' }).click(); await page.locator('input[name=avatar]').first().check();
  const h2 = await unseen(page, context), was = await stored(h2), got = page.waitForResponse((r) => r.url().endsWith('/api/profile/avatar')); await page.getByRole('button', { name: "That's me" }).click(); expect((await got).status()).toBe(409); expect(await stored(h2)).toEqual(was); await told(page);
});

test.describe('with the copy of the app this phone keeps', () => {
  test.use({ serviceWorkers: 'allow' });
  test('no signal: MCSA opens again from that copy, without anything of the first man\'s, and the numbers are there', async ({ page, context, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit here completes no page load without signal: on the real-phone list');
    const h1 = await first(page); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 20_000 }).toBe(true); await page.waitForTimeout(3000); await open(page, 'profile'); await expect(page.locator('.phone')).toContainText(h1, { ignoreCase: true });
    await page.evaluate(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true)); const { two } = await next(context); await two.close(); await context.setOffline(true); await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await page.waitForURL((u) => u.pathname === '/' && !u.search); await page.waitForTimeout(1500); const said = await page.locator('body').innerText(); console.log(`COPY ${browserName} ${said.replace(/\n+/g, ' / ').slice(0, 300)}`); expect(said).not.toContain(NOTICE);
    // his post is public, so it may stand in the next man's own kept Home; never as "You", as it stood for the first man
    expect(said).not.toMatch(/You\s+·\s+Fatherhood/);
    await page.locator('[form="help-now"]:visible').first().click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  });
});
