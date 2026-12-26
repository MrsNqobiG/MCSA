import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { settled } from './targets';

/** F260 (X-11): one man, two phones, the same thing open on both. What he saves on one is never written over by the other in silence. Synthetic men. */
const PASS = 'correct horse battery';
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
const sql = async (q: string, args: unknown[]) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query(q, args)).rows; } finally { await db.end(); } };
const phone = async (browser: Browser, baseURL: string) => { const page = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } })).newPage(); await page.goto('/help'); return page; };
async function two(browser: Browser, baseURL: string) {
  const a = await phone(browser, baseURL), handle = 'tw_' + randomBytes(5).toString('hex');
  expect((await send(a, 'POST', '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  const b = await phone(browser, baseURL); await b.goto('/signin');
  await b.getByLabel('Handle').fill(handle); await b.getByLabel('Passphrase').fill(PASS); await b.getByRole('button', { name: 'Sign in' }).click(); await expect(b).not.toHaveURL(/signin/);
  const id = (await sql('SELECT id FROM operational.accounts WHERE handle = $1', [handle]))[0].id as string;
  return { a, b, id, handle };
}
async function clean(page: Page) {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
test.beforeEach(async ({ request }) => { test.setTimeout(90_000); test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN'); });

test('his post: the second phone shows both, and his words there go only when he says so', async ({ browser, baseURL }) => {
  const { a, b } = await two(browser, baseURL!);
  const made = await send(a, 'POST', '/api/posts', { roomId: 'father', body: 'The first words' }); expect(made.status).toBe(200);
  const id = made.body.postId as string, stands = async () => (await sql('SELECT body FROM operational.posts WHERE id = $1', [id]))[0].body;
  for (const p of [a, b]) { await p.goto(`/posts/${id}/edit`); await expect(p.getByLabel('Your words')).toHaveValue('The first words'); }
  await a.getByLabel('Your words').fill('Words from the first phone'); await a.getByRole('button', { name: 'Save' }).click(); await expect(a.getByRole('status').first()).toContainText('Saved.');
  await b.getByLabel('Your words').fill('Words from the second phone'); await b.getByRole('button', { name: 'Save' }).click();
  const note = b.locator('[data-screen-code="X-11"]'); await expect(note.locator('blockquote')).toHaveText('Words from the first phone'); await expect(b.locator('#other-words')).toBeFocused();
  await expect(b.getByLabel('Your words')).toHaveValue('Words from the second phone'); expect(await stands()).toBe('Words from the first phone'); await clean(b);
  await b.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); // his choice, in the dark too
  await b.getByRole('button', { name: 'Use my words here instead' }).click(); await expect(b.getByText('Saved.')).toBeVisible(); expect(await stands()).toBe('Words from the second phone');
});

test('a private message: the thread shows what stands, and Save again sends his', async ({ browser, baseURL }) => {
  const { a, b, id } = await two(browser, baseURL!), other = await two(browser, baseURL!);
  const [x, y] = [id, other.id].sort(), t = (await sql('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $1) RETURNING id', [x, y]))[0].id;
  const m = (await sql(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) VALUES ($1, $2, 'See you Friday') RETURNING id`, [t, id]))[0].id, stands = async () => (await sql('SELECT body FROM operational.dm_messages WHERE id = $1', [m]))[0].body;
  await b.goto(`/messages/${t}`); await b.locator(`#o-${m}`).click(); await b.getByRole('button', { name: /^(Edit|Change)/ }).click(); await expect(b.locator('#dm-edit')).toHaveValue('See you Friday');
  expect((await send(a, 'PATCH', `/api/dm/${t}/messages/${m}`, { body: 'See you Saturday', was: 'See you Friday' })).status).toBe(200);
  await b.locator('#dm-edit').fill('See you Sunday'); await b.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(b.getByText('This message has other words now')).toBeVisible(); await expect(b.locator(`#m-${m}`)).toContainText('See you Saturday'); expect(await stands()).toBe('See you Saturday'); await clean(b);
  await b.getByRole('button', { name: 'Save', exact: true }).click(); await expect(b.locator('#dm-edit')).toHaveCount(0); expect(await stands()).toBe('See you Sunday');
});

test('his picks: both phones\' languages are kept, and two provinces are his to choose', async ({ browser, baseURL }) => {
  const { a, b, id } = await two(browser, baseURL!), form = (p: Page) => p.locator('[data-part="details"]');
  const stands = async () => (await sql('SELECT shown_province AS p, languages AS l FROM operational.profiles WHERE account_id = $1', [id]))[0], save = (p: Page) => form(p).getByRole('button', { name: 'Save' }).click(), said = (p: Page) => form(p).getByRole('status');
  for (const p of [a, b]) { await p.goto('/profile/edit'); await expect(form(p).getByLabel('Province')).toBeVisible(); }
  await form(a).getByLabel('isiZulu').check(); await save(a); await expect(said(a)).toHaveText('Saved. Other men see this now.');
  await form(b).getByLabel('English').check(); await form(b).getByLabel('Province').selectOption('Gauteng'); await save(b);
  await expect(said(b)).toHaveText('Saved, together with the changes from your other phone. Other men see this now.'); await expect(form(b).getByLabel('isiZulu')).toBeChecked(); expect(await stands()).toEqual({ p: 'Gauteng', l: ['English', 'isiZulu'] });

  await form(a).getByLabel('Province').selectOption('Limpopo'); await save(a);
  await expect(said(a)).toHaveText('Not saved yet. On your other phone you picked Gauteng. Here you picked Limpopo. Tap Save to use the one from here.'); await expect(form(a).getByLabel('English')).toBeChecked(); expect((await stands()).p).toBe('Gauteng'); await clean(a);
  await form(a).getByRole('button', { name: 'Use Gauteng' }).click(); await expect(said(a)).toHaveText('Kept as it is on your other phone.'); await expect(form(a).getByLabel('Province')).toHaveValue('Gauteng');
  await form(b).getByLabel('Province').selectOption('Limpopo'); await save(b); await expect(said(b)).toContainText('Saved.');
  await form(a).getByLabel('Province').selectOption('Free State'); await save(a); await expect(said(a)).toContainText('Not saved yet.'); await save(a); await expect(said(a)).toHaveText('Saved. Other men see this now.'); expect(await stands()).toEqual({ p: 'Free State', l: ['English', 'isiZulu'] });
});
