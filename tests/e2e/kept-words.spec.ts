import { test, expect, type Page, type Browser } from '@playwright/test';
import pg from 'pg';
import { signedInNoted } from './signed-in-noted';

/**
 * F124, X-02: going back never loses his words. What he was writing in "Post a win", "Send a shoutout" and a reply is
 * kept encrypted on his phone until it is sent or he clears the box; once sent it does not come back.
 */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'kw_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  await page.goto('/'); // the phone learns who is signed in, so his private stores are his
  await signedInNoted(page);
  return { page, handle, ctx };
}
const kept = (page: Page) => expect(page.locator('[data-kept]')).toHaveAttribute('data-kept', 'kept');
test.beforeEach(async ({ request }) => {
  const health = await (await request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('a win he was writing is still there after he goes away and comes back; once posted it is gone', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new');
  const box = a.page.getByLabel(/win/i).first();
  await expect(a.page.getByRole('button', { name: /^Post/ })).toBeEnabled();
  await box.fill('synthetic: walked 5 km before work');
  await kept(a.page);
  await a.page.goto('/wins'); // away, the hard way: a full page load
  await a.page.goto('/wins/new');
  await expect(box).toHaveValue('synthetic: walked 5 km before work');
  await expect(a.page.getByText('Your unfinished words were still on this phone.')).toBeVisible();

  await box.fill(''); // he clears the box himself: nothing is kept
  await kept(a.page);
  await a.page.reload();
  await expect(a.page.getByRole('button', { name: /^Post/ })).toBeEnabled();
  await expect(box).toHaveValue('');
  await expect(a.page.getByText('Your unfinished words were still on this phone.')).toHaveCount(0);

  await box.fill('synthetic: fixed the gate');
  await kept(a.page);
  await a.page.locator('fieldset button.chip').first().click(); // what it is about
  await a.page.getByRole('button', { name: /^Post/ }).click();
  await expect(a.page).toHaveURL(/\/wins$/);
  await expect(a.page.locator('main')).toContainText('synthetic: fixed the gate'); // the saved result, read back from the server
  await a.page.goto('/wins/new');
  await expect(a.page.getByRole('button', { name: /^Post/ })).toBeEnabled();
  await expect(box).toHaveValue(''); // what is posted never comes back as unfinished words
  await a.ctx.close();
});

test('a shoutout line and a reply are kept the same way, each in its own place', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const one = (await send(b.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic post one' })).body.postId as string;
  const two = (await send(b.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic post two' })).body.postId as string;

  // a shoutout needs someone to thank: b is a's grootman (set in the database; pairing has its own tests)
  const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  try {
    const id = async (h: string) => (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0].id as string;
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [await id(a.handle), await id(b.handle)]);
  } finally { await op.end(); }

  await a.page.goto('/shoutouts/new');
  const line = a.page.locator('textarea[name="shoutoutLine"]');
  await line.fill('synthetic: he showed up early');
  await kept(a.page);

  await a.page.goto('/posts/' + one);
  const reply = a.page.locator('textarea[name="replyBody"]');
  await reply.fill('synthetic: a reply not sent yet');
  await kept(a.page);

  await a.page.goto('/posts/' + two);
  await expect(reply).toBeVisible();
  await expect(reply).toHaveValue(''); // another post's reply box does not get these words
  await a.page.goto('/posts/' + one);
  await expect(reply).toHaveValue('synthetic: a reply not sent yet');
  await a.page.getByRole('button', { name: /^(Send|Reply|Post)/ }).first().click();
  await expect(a.page.locator('main')).toContainText('synthetic: a reply not sent yet');
  await expect(reply).toHaveValue('');
  await a.page.reload();
  await expect(reply).toBeVisible();
  await expect(reply).toHaveValue(''); // sent: not offered again

  await a.page.goto('/shoutouts/new');
  await expect(line).toHaveValue('synthetic: he showed up early');

  // they sit in one private store of their own; Log out wipes every store in PRIVATE_DBS (tests/unit/box-drafts.test.ts holds it on that list)
  expect(await a.page.evaluate(() => indexedDB.databases().then((d) => d.some((x) => (x.name ?? '').startsWith('mcsa-drafts'))))).toBe(true);
  await a.ctx.close(); await b.ctx.close();
});

test('a report note is kept for that post only, and not once the report has gone', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const one = (await send(b.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic post to report' })).body.postId as string;
  const two = (await send(b.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic other post' })).body.postId as string;
  const note = a.page.locator('main[data-screen-code="N9"] textarea, main[data-screen-code="N9"] input[type="text"]').first();
  await a.page.goto(`/posts/report?post=${one}&room=father`);
  await note.fill('synthetic note: he keeps posting the same advert');
  await kept(a.page);
  await a.page.goto(`/posts/report?post=${two}&room=father`);
  await expect(note).toBeVisible();
  await expect(note).toHaveValue('');
  await a.page.goto(`/posts/report?post=${one}&room=father`);
  await expect(note).toHaveValue('synthetic note: he keeps posting the same advert');
  await a.page.locator('fieldset button').first().click(); // the rule break that fits
  await a.page.getByRole('button', { name: /report/i }).last().click();
  await expect(a.page.locator('main[data-screen-code="N9"] strong').first()).toBeVisible(); // the page says it went (or waits)
  await a.page.goto(`/posts/report?post=${one}&room=father`);
  await expect(note).toBeVisible();
  await expect(note).toHaveValue(''); // the report went: the note is not offered again
  await a.ctx.close(); await b.ctx.close();
});

test('a man who is not signed in loses nothing on the page, and nothing is kept on the phone', async ({ page }) => {
  await page.goto('/wins/new');
  await page.getByLabel(/win/i).first().fill('synthetic words, signed out');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => indexedDB.databases().then((d) => d.filter((x) => (x.name ?? '').startsWith('mcsa-drafts')).length))).toBe(0);
});

// F141 (the supervisor's review of PR 81): his unsent words are his alone
const OLD = 'Your unfinished words were still on this phone.';
const winBox = (page: Page) => page.getByLabel(/win/i).first();
const post = (page: Page) => page.getByRole('button', { name: /^Post/ });
const asked = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/api/dm/receipts'));

test('his sign-in ended by itself: whoever opens the page next never sees his words, and theirs never join his', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled();
  await winBox(a.page).fill('synthetic: only his'); await kept(a.page);
  const cookies = await a.ctx.cookies();
  await a.ctx.clearCookies(); // his session is over; nothing on the phone was cleared
  const [first] = await Promise.all([asked(a.page), a.page.goto('/wins/new')]);
  expect(first.status()).toBe(401);
  await a.page.waitForTimeout(700);
  await expect(winBox(a.page)).toHaveValue(''); await expect(a.page.getByText(OLD)).toHaveCount(0);
  await winBox(a.page).fill('synthetic: a visitor wrote this'); await a.page.waitForTimeout(700);
  // and with no signal after that answer: the last real answer was that nobody is signed in
  await a.page.route('**/api/**', (r) => r.abort());
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled(); await a.page.waitForTimeout(700);
  await expect(winBox(a.page)).toHaveValue('');
  await a.page.unrouteAll();
  // he signs in again: his own words, and only his
  await a.ctx.addCookies(cookies);
  await a.page.goto('/'); await signedInNoted(a.page);
  await a.page.goto('/wins/new');
  await expect(winBox(a.page)).toHaveValue('synthetic: only his');
  await a.ctx.close();
});

test('nothing is shown or written while the phone does not know yet who is here', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled();
  await winBox(a.page).fill('synthetic: before the answer'); await kept(a.page);
  await a.ctx.clearCookies();
  let answer!: () => void; const held = new Promise<void>((r) => { answer = r; });
  await a.page.route('**/api/dm/receipts', async (r) => { await held; await r.continue(); });
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled(); await a.page.waitForTimeout(700);
  await expect(winBox(a.page)).toHaveValue('');
  await winBox(a.page).fill('synthetic: typed by a visitor');
  await Promise.all([asked(a.page), Promise.resolve(answer())]); await a.page.waitForTimeout(700);
  await expect(winBox(a.page)).toHaveValue('synthetic: typed by a visitor');
  await expect(a.page.getByText(OLD)).toHaveCount(0);
  await a.ctx.close();
});

test('with no signal, on the phone where he is signed in, his words are there', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled();
  await winBox(a.page).fill('synthetic: written on the train'); await kept(a.page);
  await a.page.route('**/api/**', (r) => r.abort());
  await a.page.goto('/wins'); await a.page.goto('/wins/new');
  await expect(winBox(a.page)).toHaveValue('synthetic: written on the train');
  await winBox(a.page).fill('synthetic: written on the train, and more'); await kept(a.page);
  await a.page.reload();
  await expect(winBox(a.page)).toHaveValue('synthetic: written on the train, and more');
  await a.ctx.close();
});

test('a win that landed while its answer was lost is not on the wall twice when he comes back and posts it again', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), words = 'synthetic: once only ' + Math.random().toString(36).slice(2, 10);
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled();
  await winBox(a.page).fill(words); await kept(a.page);
  await a.page.locator('fieldset button.chip').first().click();
  await a.page.route('**/api/wins', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch(); return r.abort(); });
  await post(a.page).click();
  await expect(a.page.locator('main')).toContainText("MCSA didn't answer");
  await a.page.unrouteAll();
  await a.page.goto('/wins'); await expect(a.page.getByText(words)).toHaveCount(1); // it had landed
  await a.page.goto('/wins/new'); await expect(winBox(a.page)).toHaveValue(words);
  await a.page.locator('fieldset button.chip').first().click(); await post(a.page).click();
  await expect(a.page).toHaveURL(/\/wins$/);
  await expect(a.page.getByText(words)).toHaveCount(1);
  await a.ctx.close();
});

test('words brought from a milestone are not joined to a win he had not finished, and that one is still his', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new'); await expect(post(a.page)).toBeEnabled();
  await winBox(a.page).fill('synthetic: my own half win'); await kept(a.page);
  expect((await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic: here today' })).status).toBe(200); // his first Fireside
  await a.page.goto('/milestones/first-fireside');
  await a.page.locator('[data-action="n101.wins"]').click();
  await expect(post(a.page)).toBeEnabled();
  await expect(a.page.getByText('Your other unfinished win is still on this phone.')).toBeVisible();
  const brought = await winBox(a.page).inputValue();
  expect(brought).not.toBe(''); expect(brought).not.toContain('my own half win');
  await a.page.locator('fieldset button.chip').first().click(); await post(a.page).click();
  await expect(a.page).toHaveURL(/\/wins$/); await expect(a.page.getByText(brought)).toHaveCount(1);
  await a.page.goto('/wins/new'); await expect(winBox(a.page)).toHaveValue('synthetic: my own half win');
  await a.ctx.close();
});
