import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/** F32 (A5): a post that got no answer waits on his phone and goes by itself, once; what he has not finished is never lost. Needs the database. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
let sql: pg.Client;
test.beforeAll(async () => { if (process.env.PG_URL_OWNER) { sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect(); } });
test.afterAll(async () => { await sql?.end(); });
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const send = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; }, [url, body] as const);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect((await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
}
const landed = async (body: string) => (await sql.query('SELECT a.handle, p.visibility FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id WHERE p.body = $1', [body])).rows;
const home = (page: Page) => page.locator('[data-screen-label="A4 Home feed"]');
const composer = (page: Page) => page.locator('[data-screen-label="A5 Composer + routing"]');
const later = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.later.v1'));
async function toHome(page: Page) {
  await page.goto('/?screen=home');
  await expect(home(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
}
async function write(page: Page, words: string) {
  await home(page).locator('[data-action="goComposer"]').click();
  await composer(page).getByRole('textbox').fill(words);
  await composer(page).locator('[data-action="r.pick"]').first().click();
  await composer(page).locator('[data-action="v.pick"]', { hasText: 'Trusted' }).click();
}
const share = async (page: Page) => {
  await composer(page).locator('[data-action="share"]').click();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet');
  await page.getByRole('button', { name: 'Sharp', exact: true }).click();
};

test('posted with no signal: Home says it waits, also after the app is closed, and it goes by itself, once, as he set it', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('po_'), words = 'waits ' + name('');
  await signup(page, me); await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  const post = home(page).locator('.post', { hasText: words });
  await expect(post).toContainText('MCSA has not answered yet. It is kept on this phone');
  await expect(post.getByRole('button', { name: 'Take it back' })).toBeVisible();
  await expect(post.getByRole('button', { name: 'Report' })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include('[data-screen-label="A4 Home feed"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  // the app is closed and opened, still no signal
  await page.goto('/?screen=home');
  await expect(post).toContainText('MCSA has not answered yet.');
  expect(await landed(words)).toEqual([]);
  // signal is back while he looks at Home. The first answer gets lost on the way: it is sent again, and lands once
  let lost = 0;
  await page.route('**/api/posts', async (r) => { if (lost++) return r.continue(); await r.fetch(); return r.abort(); }); // first, so no try slips between the two
  await page.unroute('**/api/**');
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect.poll(() => lost).toBeGreaterThan(0);
  await expect.poll(async () => (await landed(words)).length).toBe(1);
  await page.waitForTimeout(500);
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(post.getByRole('button', { name: 'Report' })).toBeVisible({ timeout: 15_000 });
  await expect(post).toHaveCount(1);
  expect(lost).toBeGreaterThan(1);
  expect((await landed(words)).map((r) => [r.handle, r.visibility])).toEqual([[me, 'trusted']]);
  expect(await later(page)).toBeNull();
});

test('he takes a waiting post back: the words are in the box again and nothing is sent; a refused one says why', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pq_'), words = 'back ' + name(''), second = 'refused ' + name('');
  await signup(page, me); await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  await home(page).locator('.post', { hasText: words }).getByRole('button', { name: 'Take it back' }).click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(words);
  await composer(page).getByRole('textbox').fill(second);
  await share(page);
  await page.unroute('**/api/**');
  await page.route('**/api/posts', (r) => r.fulfill({ status: 403, json: { ok: false, reason: 'paused' } }));
  await page.goto('/?screen=home');
  const post = home(page).locator('.post', { hasText: second });
  await expect(post).toContainText('Not posted. A moderator paused your posting in this room for now.');
  expect(await later(page)).toBeNull();
  expect(await landed(words)).toEqual([]);
});

test('an unfinished post is in the box again after the app was closed, with its room; sealed on the phone; gone once posted', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('pr_'), words = 'half a post ' + name('');
  await signup(page, me); await toHome(page);
  await write(page, words);
  const room = (await composer(page).locator('[data-action="r.pick"][aria-pressed="true"]').innerText()).trim();
  await page.waitForTimeout(900);
  expect(await page.evaluate(async () => { const d = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('mcsa-messages'); r.onsuccess = () => ok(r.result); });
    const all: { ct: Uint8Array }[] = await new Promise((ok) => { const r = d.transaction('entries').objectStore('entries').getAll(); r.onsuccess = () => ok(r.result); }); d.close(); return all.map((x) => new TextDecoder('latin1').decode(x.ct)).join(''); })).not.toContain('half a post');
  await toHome(page);
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(words);
  await expect(composer(page).locator('[data-action="r.pick"][aria-pressed="true"]')).toHaveText(new RegExp(room));
  await composer(page).locator('[data-action="share"]').click();
  await expect.poll(async () => (await landed(words)).length).toBe(1);
  await page.waitForTimeout(900);
  await toHome(page);
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue('');
});

test('another man on this phone sees neither the waiting post nor the draft, and nothing goes as his', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'only mine ' + name(''), half = 'my half ' + name('');
  await signup(page, name('ps_')); await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  await write(page, half); await page.waitForTimeout(900);
  await page.unroute('**/api/**');
  await page.route('**/api/posts', async (r) => { expect(r.request().postDataJSON().as).toBeTruthy(); await r.continue(); });
  await signup(page, name('pt_'));
  await toHome(page);
  await expect(page.locator('body')).not.toContainText(words);
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue('');
  expect(await landed(words)).toEqual([]);
  expect(await later(page)).toBeNull();
});

test('the app is closed while it says Sending: the post is still on its way when he comes back; another post in the box is never lost to a take-back', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'closed early ' + name(''), other = 'second one ' + name('');
  await signup(page, name('pu_')); await toHome(page);
  await page.route('**/api/posts', () => { /* never answers */ });
  await write(page, words);
  await composer(page).locator('[data-action="share"]').click();
  const post = home(page).locator('.post', { hasText: words });
  await expect(post).toContainText('Sending…');
  await page.waitForTimeout(500);
  await page.route('**/api/**', (r) => r.abort());
  await page.goto('/?screen=home');
  await expect(post).toContainText('MCSA has not answered yet.');
  await write(page, other);
  await composer(page).locator('[data-action="back"]').click();
  await post.getByRole('button', { name: 'Take it back' }).click();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Not taken back. You are writing another post');
  await page.getByRole('button', { name: 'Sharp', exact: true }).click();
  await expect(post).toContainText('MCSA has not answered yet.');
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(other);
  await page.waitForTimeout(900);
  await page.unrouteAll();
  await toHome(page);
  await expect.poll(async () => (await landed(words)).length).toBe(1);
  expect(await landed(other)).toEqual([]);
});

test('it had landed but the answer got lost: taking it back takes it down for everyone, and sharing the words again makes one post, not two', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'landed ' + name('');
  const up = async () => (await sql.query('SELECT count(*)::int AS n FROM operational.posts WHERE body = $1 AND deleted_at IS NULL', [words])).rows[0].n;
  await signup(page, name('pv_')); await toHome(page);
  await page.route('**/api/posts', async (r) => { if (r.request().method() === 'POST') await r.fetch(); return r.abort(); });
  await write(page, words); await share(page);
  expect(await up()).toBe(1);
  const post = home(page).locator('.post', { hasText: words }).filter({ hasText: 'MCSA has not answered yet.' });
  await post.getByRole('button', { name: 'Take it back' }).click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(words);
  await page.unrouteAll();
  await composer(page).locator('[data-action="share"]').click();
  await expect(home(page).locator('.post', { hasText: words }).getByRole('button', { name: 'Report', exact: true })).toBeVisible();
  await expect.poll(up).toBe(1);
  expect(await later(page)).toBeNull();
  // nobody else can take a post down by its reference, and a made-up one is no fault
  expect(await page.evaluate(async () => (await fetch('/api/posts', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientRef: crypto.randomUUID(), roomId: 'father', as: 'someone_else' }) })).status)).toBe(409);
});

test('his session ended while there was no signal: his draft and his waiting post leave the screen, and are there again when he signs in', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'waiting ' + name(''), half = 'draft ' + name('');
  await signup(page, name('pw_')); await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  await write(page, half); await page.waitForTimeout(900);
  await page.goto('/?screen=home');
  await expect(home(page)).toContainText(words);
  const cookies = await page.context().cookies(); await page.context().clearCookies();
  await page.unrouteAll();
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.evaluate(() => dispatchEvent(new Event('online')))]);
  await expect(page.locator('body')).not.toContainText(words);
  await page.goto('/?screen=composer');
  await expect(composer(page).getByRole('textbox')).toHaveValue('');
  await page.waitForTimeout(700);
  await page.context().addCookies(cookies);
  await toHome(page);
  await expect.poll(async () => (await landed(words)).length).toBe(1);
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(half);
});

test('on a slow line: his old draft is in the box before anything is sent, a new post does not wipe it, and both waiting posts stop saying they wait once they went', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const first = 'first ' + name(''), second = 'second ' + name('');
  await signup(page, name('px_')); await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, first); await share(page);
  await write(page, second); await page.waitForTimeout(900);
  await page.unrouteAll();
  await page.route('**/api/posts', () => { /* hangs */ });
  await page.goto('/?screen=home');
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(second); // while the first one still hangs
  await page.unrouteAll();
  await composer(page).locator('[data-action="share"]').click();
  await expect.poll(async () => (await landed(second)).length, { timeout: 25_000 }).toBe(1);
  expect((await landed(first)).length).toBe(1);
  await expect(home(page).locator('.post', { hasText: first })).toHaveCount(1);
  await expect(home(page).locator('.post', { hasText: second })).toHaveCount(1);
  await expect(home(page)).not.toContainText('MCSA has not answered yet.');
});

test('refused while he writes the next one: both are kept, also after the app is closed', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'no to this ' + name(''), next = 'the next ' + name('');
  await signup(page, name('py_')); await toHome(page);
  let answer: (() => void) | undefined;
  await page.route('**/api/posts', async (r) => { await new Promise<void>((ok) => { answer = ok; }); await r.fulfill({ status: 403, json: { ok: false, reason: 'paused', message: 'Not posted: a moderator paused your posting in this room for now.' } }); });
  await write(page, words);
  await composer(page).locator('[data-action="share"]').click();
  await write(page, next);
  await expect.poll(() => !!answer, { message: 'his post has reached MCSA' }).toBe(true); answer!(); // on a slow phone it is still being kept first: answered before it asks, it never gets one
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('a moderator paused your posting');
  await page.locator('[data-host-screen="queued"]').getByRole('button', { name: 'Sharp', exact: true }).click();
  await page.waitForTimeout(900);
  await page.goto('/?screen=home');
  await expect(home(page).locator('.post', { hasText: words })).toContainText('Not posted. A moderator paused');
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(next);
});

test('this phone can keep nothing and the answer got lost: sharing the same words again makes one post', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'once only ' + name('');
  await signup(page, name('pz_'));
  await page.addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('blocked'); }; });
  await toHome(page);
  await page.route('**/api/posts', async (r) => { await r.fetch(); await r.abort(); });
  await write(page, words);
  await composer(page).locator('[data-action="share"]').click();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Not posted.');
  await page.getByRole('button', { name: 'Sharp', exact: true }).click();
  await page.unrouteAll();
  await home(page).locator('[data-action="goComposer"]').click();
  await expect(composer(page).getByRole('textbox')).toHaveValue(words);
  await composer(page).locator('[data-action="share"]').click();
  await expect(home(page).locator('.post', { hasText: words }).getByRole('button', { name: 'Report', exact: true })).toBeVisible();
  expect((await landed(words)).length).toBe(1);
});

test('with no signal the app never tries for ever: one new thing gets its few tries', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await page.clock.install();
  await signup(page, name('pn_')); await toHome(page);
  let tries = 0;
  await page.route('**/api/posts', (r) => { tries++; return r.abort(); });
  await write(page, 'few tries ' + name(''));
  await composer(page).locator('[data-action="share"]').click();
  await expect.poll(() => tries).toBe(1);
  for (let i = 0; i < 60; i++) { await page.clock.fastForward(120_000); /* a jump, not a run: a run ends the storage's 2.5 s wait before the phone can answer (WebKit) */ await page.evaluate(() => new Promise((ok) => { const c = new MessageChannel(); let n = 200; c.port1.onmessage = () => (n-- ? c.port2.postMessage(0) : ok(0)); c.port2.postMessage(0); })); await new Promise((ok) => setTimeout(ok, 100)); } // real time for the phone's storage
  expect(tries).toBeGreaterThan(1);
  expect(tries).toBeLessThanOrEqual(6);
});

test('F44: in Battery saver a waiting post does not go the moment signal is back; it goes when he next opens MCSA', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'saver ' + name('');
  await signup(page, name('ps_'));
  await page.evaluate(() => localStorage.setItem('mcsa.mode.v1', 'saver'));
  await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  await page.unroute('**/api/**');
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await page.waitForTimeout(3000); expect(await landed(words)).toEqual([]);
  await page.reload();
  await expect.poll(async () => (await landed(words)).length).toBe(1);
});

test('G81: posted with no signal while a slow phone is still finding out whose it is: it is kept, and goes', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'early ' + name('');
  await signup(page, name('pv_'));
  await page.addInitScript(() => { const real = crypto.subtle.digest.bind(crypto.subtle); crypto.subtle.digest = async (...a: Parameters<typeof real>) => { await new Promise((ok) => setTimeout(ok, 2500)); return real(...a); }; });
  await toHome(page);
  await page.route('**/api/**', (r) => r.abort());
  await write(page, words); await share(page);
  await expect(home(page).locator('.post', { hasText: words })).toContainText('MCSA has not answered yet.');
  expect(await landed(words)).toEqual([]);
  await page.unroute('**/api/**');
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect.poll(async () => (await landed(words)).length, { timeout: 15_000 }).toBe(1);
});

/** what is written to the messages store from now on, counted; the app's own clock stands still, so its half second never ends */
async function frozen(page: Page) {
  await page.clock.install(); await toHome(page); await page.clock.pauseAt(Date.now() + 60_000);
  await page.evaluate(() => { const g = globalThis as unknown as { wrote: number }, real = IDBObjectStore.prototype.put, add = IDBObjectStore.prototype.add; g.wrote = 0;
    IDBObjectStore.prototype.put = function (...x: Parameters<typeof real>) { if (this.transaction.db.name === 'mcsa-messages') g.wrote++; return real.apply(this, x); };
    IDBObjectStore.prototype.add = function (...x: Parameters<typeof add>) { if (this.transaction.db.name === 'mcsa-messages') g.wrote++; return add.apply(this, x); }; });
}
const wrote = (page: Page) => page.evaluate(() => (globalThis as unknown as { wrote: number }).wrote);
/** he switches to another app: what the browser itself tells the page then */
const putAway = (page: Page) => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
test('he puts the phone away straight after his last word: it is kept, before the half second is over', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const words = 'last words ' + name(''); await signup(page, name('pw_')); await frozen(page); await write(page, words); expect(await wrote(page), 'the half second is not over').toBe(0);
  await putAway(page); await expect.poll(() => wrote(page)).toBeGreaterThan(0); await page.waitForTimeout(500);
  await page.clock.resume(); await toHome(page); await home(page).locator('[data-action="goComposer"]').click(); await expect(composer(page).getByRole('textbox')).toHaveValue(words);
});
test('he has logged out in another tab, and then this page with an unfinished post is put away: nothing is written', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await signup(page, name('px_')); await frozen(page); await write(page, 'late words ' + name(''));
  await page.evaluate(() => localStorage.removeItem('mcsa.journal.mark.v1')); // the first thing every log-out does
  await putAway(page); await page.waitForTimeout(1000); expect(await wrote(page)).toBe(0);
});
