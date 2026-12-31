import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { openGate } from './gate';
import pg from 'pg';
import { homeStillNaming, homeThatKnowsHim, naming, phoneHas, slowNaming } from './phone-has';
import { keptOnPhone } from './kept-on-phone';

/**
 * F30 (N9, N10, N37, MS-12, MS-14): with no signal a man can still block, mute and report. It is kept on his phone, says it
 * waits, hides the man there at once, stops what was still going to him, and goes by itself. Needs the database.
 */
let sql: pg.Pool;
test.beforeAll(() => { sql = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
test.afterAll(async () => { await sql.end(); });
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const send = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; }, [url, body] as const);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect((await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
}
const clean = async (page: Page) => {
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const blocks = async (me: string, him: string) => (await sql.query(`SELECT 1 FROM operational.dm_blocks b JOIN operational.accounts x ON x.id = b.blocker_id JOIN operational.accounts y ON y.id = b.blocked_id WHERE x.handle = $1 AND y.handle = $2`, [me, him])).rowCount;
const reports = async (me: string) => (await sql.query(`SELECT r.target_kind, r.target_ref, r.reason FROM operational.reports r JOIN operational.accounts a ON a.id = r.reporter_account_id WHERE a.handle = $1 ORDER BY r.created_at`, [me])).rows;

test('he blocks, mutes and reports with no signal; it all goes by itself, once, and nothing he wrote to a blocked man goes', async ({ page: probe, browser, browserName }) => {
  test.skip(!(await db(probe)), 'NO DATABASE — this leg DID NOT RUN');
  test.setTimeout(120_000);
  const gate = await openGate(), chromium = browserName === 'chromium';
  const mine = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 700 } }); const page = await mine.newPage();
  const lose = async () => { gate.cut(); if (chromium) await mine.setOffline(true); };
  const back = async () => { gate.restore(); if (chromium) await mine.setOffline(false); else await page.evaluate(() => { window.dispatchEvent(new Event('online')); }); };
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const me = name('pr_'), bro = name('pb_'), loud = name('pl_');
  await signup(page, me); await signup(b, bro);
  await send(page, '/api/posts', { roomId: 'father', body: 'me one' });
  const top = await send(page, '/api/posts', { roomId: 'father', body: 'me two' });
  const his = (await send(b, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.body.postId })).body.postId as string;
  const ask = await send(page, '/api/dm/requests', { handle: bro, note: '' });
  await send(b, '/api/dm/requests/' + (await sql.query(`SELECT t.id FROM operational.talk_requests t JOIN operational.accounts a ON a.id = t.from_id WHERE a.handle = $1`, [me])).rows[0].id, { say: 'yes' });
  expect(ask.status).toBe(200);
  const open = await send(page, '/api/dm', { handle: bro });
  expect(open.status).toBe(200);
  const c = await browser.newContext(); const l = await c.newPage(); await signup(l, loud); await c.close();

  await page.goto('/messages');
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => Boolean(navigator.serviceWorker.controller) && Boolean(await caches.match('/safety/block')) && Boolean(await caches.match('/settings/blocked/unblock'))), { timeout: 30_000 }).toBe(true); // G63: saved after the help card
  // a page opened with a man's name is never kept: the phone would then say who
  await page.goto('/safety/block?handle=' + bro); await expect(page.getByRole('heading', { name: `Block @${bro}?` })).toBeVisible();
  expect(await page.evaluate(async () => (await (await caches.match('/safety/block'))!.text()))).not.toContain(bro);
  await page.goto('/messages'); await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();

  await lose();
  // something is on its way to him
  await page.getByRole('link', { name: new RegExp(bro) }).click();
  await page.getByLabel(`Message ${bro}`).fill('this must not reach him');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'this must not reach him' })).toContainText('Not sent yet');
  // report his answer, opened cold
  await page.goto(`/posts/report?post=${his}&room=father&handle=${bro}`);
  await page.getByRole('button', { name: /Harassment/ }).click();
  await page.getByRole('button', { name: /Send|report/i }).last().click();
  await expect(page.locator('[data-report-state="waits"]')).toContainText('It is kept on this phone');
  await clean(page);
  // block him
  await page.getByRole('link', { name: `Also block ${bro}?` }).click();
  await page.locator('[data-action="n10.block"]').click();
  await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.getByRole('heading', { name: `The block on @${bro} is waiting` })).toBeFocused();
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
  await clean(page);
  // mute another
  await page.goto('/safety/mute?handle=' + loud);
  await page.getByRole('button', { name: `Mute ${loud}` }).click();
  await expect(page.getByText(`${loud} will be muted then.`)).toBeVisible();
  // his phone hides the blocked man at once, and the list says what waits
  await page.goto('/messages');
  await expect(page.getByText(/This is your inbox as this phone last saw it/)).toBeVisible();
  await expect(page.locator('main a', { hasText: bro })).toHaveCount(0);
  await page.goto('/settings/blocked');
  await expect(page.getByRole('listitem').filter({ hasText: bro })).toContainText('Block waiting to go');
  await clean(page);
  expect([await blocks(me, bro), (await reports(me)).length]).toEqual([0, 0]);

  await back();
  await expect.poll(() => blocks(me, bro), { timeout: 20_000 }).toBe(1);
  await expect.poll(async () => (await reports(me)).length).toBe(1);
  expect((await reports(me))[0]).toMatchObject({ target_kind: 'post', target_ref: his });
  await expect.poll(() => page.evaluate(async () => (await (await fetch('/api/mutes')).json()).muted)).toEqual([loud]);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull();
  await page.goto('/messages'); await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
  await page.waitForTimeout(1500);
  expect((await sql.query(`SELECT count(*)::int AS n FROM operational.dm_messages m JOIN operational.accounts a ON a.id = m.sender_id WHERE a.handle = $1`, [me])).rows[0].n).toBe(0);
  await page.goto('/settings/blocked');
  await expect(page.getByRole('listitem').filter({ hasText: bro })).not.toContainText('waiting');
  // the same report again: thanked, not filed twice
  await page.goto(`/posts/report?post=${his}&room=father`);
  await page.getByRole('button', { name: /Harassment/ }).click();
  await page.getByRole('button', { name: /Send|report/i }).last().click();
  await expect(page.getByText('Already reported, thanks. A moderator still has it.')).toBeVisible();
  expect(await reports(me)).toHaveLength(1);
  await mine.close(); await ctx.close(); await gate.close();
});

test('he changes his mind before it goes: only the last choice counts; another man on this phone never sends it', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pc_'), bro = name('pd_'), other = name('pe_');
  const c = await browser.newContext(); await signup(await c.newPage(), bro); await c.close();
  await signup(page, me);
  await page.goto('/safety/block?handle=' + bro); await expect(page.locator('[data-action="n10.block"]')).toBeEnabled();
  await page.waitForLoadState('networkidle');
  await page.route('**/api/dm', (r) => r.abort());
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
  await page.getByRole('link', { name: 'blocked list' }).click();
  await page.getByRole('link', { name: `Unblock ${bro}` }).click();
  await page.locator('[data-action="ms14.unblock"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'waits');
  await page.goto('/safety/block?handle=' + bro); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
  // he never logged out, and another man joins on the same phone
  expect((await send(page, '/api/auth/signup', { handle: other, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  await page.unroute('**/api/dm');
  await page.goto('/goals');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1'))).toBeNull();
  expect([await blocks(other, bro), await blocks(me, bro)]).toEqual([0, 0]);
});

test('the first time on this phone, he reports a post from Home with no signal: it is kept, and goes', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pf_'), bro = name('pg_'), words = 'to report ' + name('');
  const c = await browser.newContext(); const b = await c.newPage(); await signup(b, bro);
  const id = (await send(b, '/api/posts', { roomId: 'father', body: words })).body.postId as string; await c.close();
  await signup(page, me);
  await homeThatKnowsHim(page);
  const post = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: words });
  await expect(post).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort());
  await post.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Kept on this phone.');
  expect(await reports(me)).toHaveLength(0);
  await page.unroute('**/api/**');
  await page.goto('/goals');
  await expect.poll(async () => (await reports(me)).map((r) => r.target_ref)).toEqual([id]);
});

// F77: the first time on a phone there is a moment before it has recorded who he is. Slow Firefox on CI hit it (this file's
// two reports said "not kept"). Here that moment is held open, so any browser shows the fault.
test('F77: a report sent in the phone\'s first moment, before it knows who he is, waits for that and is kept', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pr_'), bro = name('ps_'), words = 'first moment ' + name('');
  const c = await browser.newContext(); const b = await c.newPage(); await signup(b, bro);
  const id = (await send(b, '/api/posts', { roomId: 'father', body: words })).body.postId as string; await c.close();
  await signup(page, me);
  // Home gets his name with its first answer now (L795): the moment left is the phone working out which man's store is his
  await page.addInitScript(() => { const w = window as unknown as { __asked: number; __go: () => void }, real = crypto.subtle.digest.bind(crypto.subtle), held = new Promise<void>((r) => { w.__go = r; }); w.__asked = 0;
    crypto.subtle.digest = async (...a: Parameters<typeof real>) => { w.__asked++; await held; return real(...a); }; });
  await page.goto('/?screen=home');
  const post = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: words });
  await expect(post).toBeVisible();
  await page.waitForFunction(() => (window as unknown as { __asked: number }).__asked > 0); // it is finding out, and does not know yet
  await page.route('**/api/reports', (r) => r.abort());
  await post.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await page.waitForTimeout(300); // he has pressed; only now does the answer come
  await page.evaluate(() => (window as unknown as { __go: () => void }).__go());
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Kept on this phone.');
  expect(await reports(me)).toHaveLength(0);
  await page.unroute('**/api/reports');
});

for (const before of ['nobody else', 'another man'] as const) test(`G81: the same on a slow phone that is still finding out whose it is, with ${before} on it before: it is kept as his, and goes as his`, async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pf_'), bro = name('pg_'), last = name('pl_'), words = 'to report ' + name('');
  const c = await browser.newContext(); const b = await c.newPage(); await signup(b, bro);
  const id = (await send(b, '/api/posts', { roomId: 'father', body: words })).body.postId as string; await c.close();
  // his own copy of Home is still here, and he never logged out. (With a report of his waiting, Home shows nothing until the phone knows who is here.)
  if (before === 'another man') { await signup(page, last); await homeThatKnowsHim(page); await page.goto('about:blank'); await page.context().clearCookies(); }
  await signup(page, me);
  await slowNaming(page, 6000);
  await homeStillNaming(page);
  const post = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: words });
  await expect(post).toBeVisible();
  await page.route('**/api/**', (r) => r.abort());
  await post.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Kept on this phone.');
  expect(await naming(page), 'the phone was still finding out whose it is when it kept the report').toBeGreaterThan(0);
  const then = await phoneHas(page);
  expect(then.filter((r) => r.kind === 'report')).toEqual([{ kind: 'report', who: me }]);
  expect(then.some((r) => r.who === last), 'what the other man left is still here at that moment').toBe(before === 'another man');
  expect(await reports(me)).toHaveLength(0);
  // once it knows, his is still there and the other man's things are not
  await expect.poll(() => naming(page), { timeout: 30_000 }).toBe(0);
  await expect.poll(async () => (await phoneHas(page)).filter((r) => r.who !== me)).toEqual([]);
  expect((await phoneHas(page)).filter((r) => r.kind === 'report')).toEqual([{ kind: 'report', who: me }]);
  await page.unroute('**/api/**');
  await page.goto('/goals');
  await expect.poll(async () => (await reports(me)).map((r) => r.target_ref), { timeout: 30_000 }).toEqual([id]);
  expect(await reports(last), 'nothing goes as the man before him').toHaveLength(0);
});

// G94: the first time on a phone, Home knows his name, but the signal goes before the app has asked for it once more.
for (const what of ['report', 'block', 'mute'] as const) test(`G94: ${what} on a phone he is new on, and the signal goes just after Home shows: it is kept, and goes`, async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pn_'), bro = name('po_'), words = 'just now ' + name('');
  const c = await browser.newContext(); const b = await c.newPage(); await signup(b, bro);
  await send(b, '/api/posts', { roomId: 'father', body: words }); await c.close();
  await signup(page, me);
  await page.route('**/api/dm/receipts', (r) => r.abort());
  await page.goto('/?screen=home');
  const post = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: words });
  await expect(post).toBeVisible(); await page.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort());
  if (what === 'report') {
    await post.getByRole('button', { name: 'Report', exact: true }).click();
    await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.locator('[data-host-screen="report"]')).toContainText('Kept on this phone.');
  } else {
    await page.goto(`/safety/${what}?handle=${bro}`);
    if (what === 'mute') { await page.getByRole('button', { name: `Mute ${bro}` }).click(); await expect(page.getByText(`${bro} will be muted then.`)).toBeVisible(); } else {
      await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
      await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
    }
  }
  await page.unroute('**/api/**'); await page.unroute('**/api/dm/receipts');
  await page.goto('/goals');
  const landed = async () => what === 'report' ? (await reports(me)).length : what === 'block' ? blocks(me, bro)
    : (await sql.query(`SELECT 1 FROM operational.mutes m JOIN operational.accounts x ON x.id = m.muter_id JOIN operational.accounts y ON y.id = m.muted_id WHERE x.handle = $1 AND y.handle = $2`, [me, bro])).rowCount;
  await expect.poll(landed).toBe(1);
});

test('G94: the phone is logged out in another tab while Home is still asking who he is: nothing is kept on that late answer', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pq_'), bro = name('pr_'), words = 'too late ' + name('');
  const c = await browser.newContext(); const b = await c.newPage(); await signup(b, bro);
  await send(b, '/api/posts', { roomId: 'father', body: words }); await c.close();
  await signup(page, me);
  await page.route('**/api/dm/receipts', (r) => r.abort());
  let answer = () => {}; const held = new Promise<void>((ok) => { answer = ok; });
  let asked = 0; await page.route('**/api/me', async (r) => { if (++asked > 1) return r.fulfill({ json: { signedIn: false } }); const got = await r.fetch(); await held; await r.fulfill({ response: got }); }); // asked again after the log-out, MCSA says nobody
  await page.goto('/?screen=home'); await expect.poll(() => asked).toBe(1);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mcsa.journal.mark.v1', 'made for the next man'); }); // what the log-out and the next sign-in leave
  answer(); await expect.poll(() => asked).toBeGreaterThan(1);
  await expect(page.locator('[data-screen-label="A4 Home feed"] .post').first()).toBeVisible(); // signed out, Home shows its samples
  await page.waitForTimeout(500);
  await expect(page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: words })).toHaveCount(0); // the late answer opened nothing as him
  expect(await page.evaluate(async () => [(await indexedDB.databases()).map((d) => d.name).filter((n) => n === 'mcsa-messages'), localStorage.getItem('mcsa.journal.mark.v1')])).toEqual([[], 'made for the next man']);
});

test('G94: a phone nobody is signed in on keeps no mark of any kind, not even while the server is slow or gone', async ({ page }) => {
  const kept = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'mcsa.kept.v1'));
  let asked = 0; await page.route('**/api/me', async (r) => { asked++; await new Promise((ok) => setTimeout(ok, 400)); if (asked === 1) await r.continue(); else await r.abort(); });
  await page.goto('/'); await expect.poll(() => asked).toBe(1); await expect.poll(kept).toEqual([]); // answered: nobody
  await page.goto('/'); await expect.poll(() => asked).toBeGreaterThan(1); await expect.poll(kept).toEqual([]); // never answered
});

test('the block can not go yet but messages can: what he wrote to that man never goes, not even after he unblocks him; his last choice is the one that counts', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  test.setTimeout(90_000);
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const me = name('ph_'), bro = name('pi_');
  await signup(page, me); await signup(b, bro);
  await send(page, '/api/posts', { roomId: 'father', body: 'me one' });
  const top = await send(page, '/api/posts', { roomId: 'father', body: 'me two' });
  await send(b, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.body.postId });
  const { requestId } = (await send(page, '/api/dm/requests', { handle: bro, note: '' })).body;
  const { threadId } = (await send(b, '/api/dm/requests/' + requestId, { say: 'yes' })).body;
  await page.goto('/messages/' + threadId);
  await page.route('**/api/dm/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByLabel(`Message ${bro}`).fill('this must not reach him');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'this must not reach him' })).toContainText('Not sent yet');
  await page.unroute('**/api/dm/**');
  let calls = 0;
  await page.route('**/api/dm', (r) => { if (r.request().method() !== 'POST') return r.continue(); calls++; return r.fulfill({ status: 500, body: '{}' }); });
  await page.route('**/api/dm/*/info', (r) => r.abort());
  // from the conversation's own details page, which gets no answer
  await page.goto(`/messages/${threadId}/info`);
  await page.getByRole('link', { name: `Block ${bro}` }).click();
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toContainText("MCSA couldn't do it yet.");
  await page.goto('/messages');
  await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
  await expect.poll(() => calls, { timeout: 15_000 }).toBeGreaterThan(1); // L850: the block was tried again; then time enough for his message to slip out
  await page.waitForTimeout(1500);
  const landed = async () => (await sql.query(`SELECT count(*)::int AS n FROM operational.dm_messages m JOIN operational.accounts a ON a.id = m.sender_id WHERE a.handle = $1`, [me])).rows[0].n;
  expect(calls).toBeGreaterThan(1);
  expect(await landed()).toBe(0);
  // he unblocks and blocks again while nothing goes: only the last one is sent
  await page.goto('/settings/blocked/unblock?handle=' + bro);
  await page.locator('[data-action="ms14.unblock"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'waits');
  await page.goto('/safety/block?handle=' + bro);
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
  await page.unroute('**/api/dm');
  const went: unknown[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/dm')) went.push(r.postDataJSON()); });
  await page.goto('/goals');
  await expect.poll(() => blocks(me, bro)).toBe(1);
  expect(went).toEqual([{ block: bro, on: true, as: me }]);
  await page.goto('/settings/blocked/unblock?handle=' + bro);
  await page.locator('[data-action="ms14.unblock"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'done');
  await page.goto('/messages');
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await landed()).toBe(0);
  await ctx.close();
});

test('what the server refuses later is said once, on whatever page he is; a man whose block still waits is not on Home', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pj_'), bro = name('pk_'), words = 'gone soon ' + name(''), more = 'still here ' + name('');
  const ctx = await browser.newContext(); const b = await ctx.newPage(); await signup(b, bro);
  const id = (await send(b, '/api/posts', { roomId: 'father', body: words })).body.postId as string;
  await send(b, '/api/posts', { roomId: 'father', body: more });
  await signup(page, me);
  await homeThatKnowsHim(page);
  const home = page.locator('[data-screen-label="A4 Home feed"]');
  const post = home.locator('.post', { hasText: words });
  await expect(post).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort());
  await post.getByRole('button', { name: 'Report', exact: true }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Kept on this phone.');
  await page.goto('/safety/block?handle=' + bro);
  await page.locator('[data-action="n10.block"]').click(); await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'waits');
  await sql.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [id]);
  await ctx.close();
  // Home opens with signal again, on a line where the block is slow: that man is not shown first and then taken away
  await page.unroute('**/api/**');
  await page.route('**/api/dm', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
  await page.goto('/?screen=home');
  const bar = page.locator('[data-notice="refused"]');
  await expect(bar).toContainText('did not go through');
  await expect.poll(() => blocks(me, bro)).toBe(1);
  await expect(home).not.toContainText('Getting the posts…');
  await expect(home).not.toContainText(more);
  expect(await reports(me)).toHaveLength(0);
  await bar.getByRole('button', { name: 'Close' }).click();
  await expect.poll(async () => (await keptOnPhone(page, 'mcsa-messages')).filter((v) => v.no).length, { timeout: 15_000 }).toBe(0); // L850: the phone has crossed it off: only then is it said once
  await page.goto('/goals');
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-notice]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.later.v1')), { timeout: 15_000 }).toBeNull(); // L850: worked out behind the page
});
