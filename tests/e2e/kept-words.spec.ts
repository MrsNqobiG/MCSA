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
