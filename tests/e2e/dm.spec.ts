import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const lexicon = JSON.parse(fs.readFileSync(new URL('../../config/lexicon.v1.json', import.meta.url), 'utf8'));

/**
 * M5.4, F17 (A19, A20, A21, MS-01..MS-04) through the real screens: a locked inbox for a new man; after two posts it opens;
 * two men who answered each other: one asks "Can we talk?", nothing opens until the other says yes; they write; block stops
 * it and says nothing to the man who was blocked. Needs the database. Synthetic accounts only.
 */
const heavyTerm = (lexicon as { categories: Record<string, { en?: string[] }> }).categories.distress.en![0];
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}
const send = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; }, [url, body] as const);
/** me: unlocked; bro answered my post */
async function met(page: Page, b: Page) {
  const me = name('dm_'), bro = name('db_');
  await signup(page, me); await signup(b, bro);
  await send(page, '/api/posts', { roomId: 'father', body: 'me one' });
  const top = await send(page, '/api/posts', { roomId: 'father', body: 'me two' });
  expect((await send(b, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.body.postId })).status).toBe(200);
  return { me, bro, postId: top.body.postId as string };
}

test('A21 → A19: a new man is locked out of starting, not of help; the old address leads to the new page', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await signup(page, name('dl_'));
  await page.goto('/?screen=dms');
  await expect(page).toHaveURL(/\/messages$/);
  await expect(page.getByRole('heading', { name: "Inbox opens once you've been in the Firesides a bit." })).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await page.getByRole('button', { name: 'MCSA & experts' }).click();
  await expect(page.getByRole('link', { name: /Staff notices/ })).toBeVisible();
  await page.goto('/?screen=home');
  await page.getByRole('button', { name: 'Inbox' }).click();
  await expect(page).toHaveURL(/\/messages$/);
});

test('ask, yes, write, block: the whole way on two phones', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const b = await ctx.newPage();
  const { me, bro } = await met(page, b);
  await page.goto('/messages/ask?handle=' + bro);
  await expect(page.getByText("Nothing opens until he says yes.")).toBeVisible();
  await page.getByLabel('A short line (optional)').fill('That helped me. Can we talk?');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page).toHaveURL(/\/messages\/requests\//);
  await expect(page.getByText(`Request sent to ${bro}.`)).toBeVisible();
  // he hears of it by name only, answers from the notification's own link
  await expect.poll(async () => (await (await b.request.get('/api/notifications')).json()).notifications.map((n: { text: string }) => n.text)).toContain(`${me} asked if you can talk.`);
  await b.goto('/messages');
  await b.getByRole('link', { name: new RegExp(me) }).click();
  await expect(b.getByText(`${me} would like to talk privately. Met in a Fireside.`)).toBeVisible();
  await expect(b.locator('main')).not.toContainText('Fatherhood');
  await expect(b.locator('blockquote')).toHaveText('That helped me. Can we talk?');
  expect(await b.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await b.getByRole('button', { name: 'Block or report' }).click();
  await expect(b.getByRole('link', { name: 'Block', exact: true })).toBeVisible();
  await b.getByRole('button', { name: "Yes, let's talk" }).click();
  await expect(b).toHaveURL(/\/messages\/[0-9a-f-]{36}$/);
  await expect(b.getByRole('list', { name: 'Messages' })).toContainText('That helped me. Can we talk?');
  await b.getByLabel(`Message ${me}`).fill('Sharp. Tonight?');
  await b.getByRole('button', { name: 'Send' }).click();
  await expect(b.getByRole('status').filter({ hasText: 'Sent.' })).toBeVisible();
  // the man who asked: his request's page leads in, and the message is there
  await page.reload();
  await page.getByRole('link', { name: 'Open the conversation' }).click();
  await expect(page.getByRole('list', { name: 'Messages' })).toContainText('Sharp. Tonight?');
  // his words stay in the box when nothing answers, and land once when he tries again
  const url = page.url().replace(/.*\/messages\//, '**/api/dm/');
  let first = true;
  await page.route(url, async (r) => { if (r.request().method() === 'POST' && first) { first = false; await r.fetch(); return r.abort(); } return r.continue(); }); // it arrived; the answer was lost
  const box = page.getByLabel(`Message ${bro}`);
  await box.fill('Yes, at eight');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/we can't say if that went through/)).toBeVisible();
  await expect(box).toHaveValue('Yes, at eight');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(box).toHaveValue('');
  await expect(page.getByRole('listitem').filter({ hasText: 'Yes, at eight' })).toHaveCount(1);
  // heavy words: offered on the phone, nobody told
  await box.fill(`Today ${heavyTerm}.`);
  await expect(page.getByRole('complementary', { name: 'Someone to talk to' }).getByRole('link')).toHaveAttribute('href', '/help');
  await box.fill('');
  // he blocks: nothing gets through, and nothing says he was blocked
  await b.getByRole('button', { name: 'Check for new messages' }).click();
  await expect(b.getByRole('list', { name: 'Messages' })).toContainText('Yes, at eight');
  await b.getByRole('link', { name: /Report, block and more/ }).click();
  await b.getByRole('link', { name: `Block ${me}` }).click();
  expect((await send(b, '/api/dm', { block: me, on: true })).status).toBe(200);
  await box.fill('you there?');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText("Not sent. You can't message this person now.")).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/blocked/i);
  await page.goto('/messages');
  await expect(page.getByText('No conversations yet.')).toBeVisible();
  await ctx.close();
});

test('Not now tells the man who asked nothing, and may become a yes; Withdraw takes it back', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { me, bro, postId } = await met(page, b);
  // from his reply on the post itself
  await page.goto('/posts/' + postId);
  await page.getByRole('button', { name: `Options for ${bro}'s reply` }).click();
  await page.getByRole('link', { name: 'Ask if you can talk' }).click();
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText(`Request sent to ${bro}.`)).toBeVisible();
  const words = await page.locator('main').innerText();
  await b.goto('/messages');
  await b.getByRole('link', { name: new RegExp(me) }).click();
  await expect(b).toHaveURL(/\/messages\/requests\//);
  const request = b.url();
  await b.getByRole('button', { name: 'Not now' }).click();
  await expect(b.locator('#req-said')).toBeFocused();
  await expect(b.locator('#req-said')).toContainText('He is not told.');
  await page.reload();
  await expect(page.getByText(`Request sent to ${bro}.`)).toBeVisible();
  expect(await page.locator('main').innerText()).toBe(words); // not one letter different
  // he changes his mind
  await b.goto(request);
  await expect(b.getByText(`You said not now. ${me} is not told.`)).toBeVisible();
  await b.getByRole('button', { name: "Yes, let's talk" }).click();
  await expect(b).toHaveURL(/\/messages\/[0-9a-f-]{36}$/);
  // what he was writing is still there after a look at another page
  await b.getByLabel(`Message ${me}`).fill('half a thought');
  await b.getByRole('link', { name: 'Inbox' }).click();
  await b.getByRole('link', { name: new RegExp(me) }).click();
  await expect(b.getByLabel(`Message ${me}`)).toHaveValue('half a thought');
  await ctx.close();

  const two = await browser.newContext(); const c = await two.newPage();
  const next = await met(page, c);
  await page.goto('/messages/ask?handle=' + next.bro);
  await page.getByRole('button', { name: 'Send request' }).click();
  await page.getByRole('button', { name: 'Withdraw' }).click();
  await expect(page.locator('#req-said')).toBeFocused();
  await expect(page.getByText('Taken back. He no longer sees it.')).toBeVisible();
  expect((await (await c.request.get('/api/dm')).json()).requests).toEqual([]);
  await page.goto('/messages/ask?handle=' + next.bro);
  await expect(page.getByText("You can't ask him again yet.")).toBeVisible();
  await page.goto('/messages/ask?handle=nobody_here_zz');
  await expect(page.getByText("We can't find him.")).toBeVisible();
  await two.close();
});

const clean = async (page: Page) => {
  await page.waitForTimeout(400); // a sheet has finished coming in: axe reads its real colours
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const opts = (p: Page, words: string) => p.getByRole('listitem').filter({ hasText: words }).getByRole('button', { name: /^Options for/ });
/** two men with an open conversation, both on its page; `a` wrote the first line */
async function talking(a: Page, b: Page) {
  const { me, bro } = await met(a, b);
  const asked = await (await a.request.post('/api/dm/requests', { data: { handle: bro, note: 'first line' }, headers: { origin: new URL(a.url()).origin } })).json();
  const { threadId } = await (await b.request.post('/api/dm/requests/' + asked.requestId, { data: { say: 'yes' }, headers: { origin: new URL(b.url()).origin } })).json();
  return { me, bro, url: '/messages/' + threadId };
}

test('MS-06, MS-07, MS-08: change a message, then delete it for both; the other man sees Edited, then that it is gone', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  await page.goto(url);
  await page.getByLabel(`Message ${bro}`).fill('not sent yet');
  await opts(page, 'first line').click();
  await clean(page);
  await page.getByRole('button', { name: 'Edit message' }).click();
  await expect(page.getByLabel('Change your message')).toBeFocused();
  await clean(page);
  await page.getByLabel('Change your message').fill('better line');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Changed. It now says Edited.')).toBeVisible();
  await expect(page.getByLabel(`Message ${bro}`)).toHaveValue('not sent yet'); // his other words are untouched
  await b.goto(url);
  await expect(b.getByRole('listitem').filter({ hasText: 'better line' })).toContainText('Edited');
  await expect(b.locator('.words', { hasText: 'first line' })).toHaveCount(0);
  // the other man's sheet has no Edit or Delete
  await opts(b, 'better line').click();
  await expect(b.getByRole('button', { name: 'Report a rule break' })).toBeVisible();
  await expect(b.getByRole('button', { name: /Edit message|Delete message/ })).toHaveCount(0);
  await b.keyboard.press('Escape');

  await opts(page, 'better line').click();
  await page.getByRole('button', { name: 'Delete message' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(opts(page, 'better line')).toBeFocused();
  await expect(page.locator('.words', { hasText: 'better line' })).toBeVisible();
  await opts(page, 'better line').click();
  await page.getByRole('button', { name: 'Delete message' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete message' }).click();
  await expect(page.getByText('Deleted for both of you.')).toBeVisible();
  await expect(page.locator('.words', { hasText: 'better line' })).toHaveCount(0);
  await b.reload();
  await expect(b.getByText('Message deleted')).toBeVisible();
  await expect(b.locator('.words', { hasText: 'better line' })).toHaveCount(0);
  await clean(b);
  await ctx.close();
});

test('MS-07, MS-08: a changed or deleted message changes on his own screen even when the page can not load again', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { url } = await talking(page, b);
  await page.goto(url);
  await expect(page.locator('.words', { hasText: 'first line' })).toBeVisible();
  await page.route('**/api/dm/*', (r) => (r.request().method() === 'GET' ? r.abort() : r.continue()));
  await opts(page, 'first line').click();
  await page.getByRole('button', { name: 'Edit message' }).click();
  await page.getByLabel('Change your message').fill('second thoughts');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'second thoughts' })).toContainText('Edited');
  await opts(page, 'second thoughts').click();
  await page.getByRole('button', { name: 'Delete message' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete message' }).click();
  await expect(page.getByText('Message deleted')).toBeVisible();
  await expect(page.locator('.words', { hasText: 'second thoughts' })).toHaveCount(0);
  await ctx.close();
});

test('MS-07: when the time to change it runs out while he types, his words are kept, ready to send as a new message', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  await page.goto(url);
  await page.route('**/api/dm/*/messages/*', (r) => r.fulfill({ status: 400, json: { ok: false, reason: 'window_closed' } }));
  await page.getByRole('button', { name: /^Options for your message/ }).click();
  await page.getByRole('button', { name: 'Edit message' }).click();
  await page.getByLabel('Change your message').fill('what I meant');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByLabel(`Message ${bro}`)).toHaveValue('what I meant');
  await expect(page.getByText(/The time to change it has passed/)).toBeVisible();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'what I meant' })).toContainText('Sent');
  await ctx.close();
});

test('MS-09, ST-07: Sent, Delivered, Read; turning receipts off asks first, is saved, and hides Read both ways', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  await page.goto(url);
  await expect(page.getByRole('listitem').first()).toContainText('Read'); // he read the first line on the request
  await page.getByLabel(`Message ${bro}`).fill('second line');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('.words', { hasText: 'second line' })).toBeVisible();
  const mark = async (word: string) => { await page.goto(url); await expect(page.getByRole('listitem').last().locator('.mark')).toHaveText(new RegExp(`^\\s*${word}$`)); };
  await mark('Sent');
  await b.goto('/messages'); await expect(b.getByRole('heading', { name: 'Conversations' })).toBeVisible();
  await mark('Delivered');
  await b.goto(url); await expect(b.locator('.words', { hasText: 'first line' })).toBeVisible();
  await mark('Read');
  await b.goto('/messages/receipts');
  const flip = b.getByRole('switch', { name: "Show when I've read messages" });
  await expect(flip).toBeChecked();
  await clean(b);
  await flip.click();
  await b.getByRole('button', { name: 'Keep on' }).click();
  await expect(flip).toBeChecked();
  await flip.click();
  await b.getByRole('button', { name: 'Turn off' }).click();
  await expect(b.getByText('Saved. Read receipts are off.')).toBeVisible();
  await b.reload();
  await expect(flip).not.toBeChecked();
  await mark('Delivered');
  // saved, but the answer was lost: the switch shows what the server holds, not a guess
  await b.route('**/api/dm/receipts', async (r) => { if (r.request().method() === 'PATCH') { await r.fetch(); await r.abort(); } else await r.continue(); });
  await flip.click();
  await expect(b.getByText(/didn't answer/)).toBeVisible();
  await expect(flip).toBeChecked();
  await b.unrouteAll();
  await flip.click(); await b.getByRole('button', { name: 'Turn off' }).click();
  await expect(b.getByText('Saved. Read receipts are off.')).toBeVisible();
  // a change that did not reach the server moves the switch back and says so
  await b.route('**/api/dm/receipts', (r) => (r.request().method() === 'PATCH' ? r.abort() : r.continue()));
  await flip.click();
  await expect(b.getByText(/didn't answer/)).toBeVisible();
  await expect(flip).not.toBeChecked();
  await ctx.close();
});

test('MS-25: removing a conversation takes it out of his inbox only', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { me, bro, url } = await talking(page, b);
  await page.goto(url + '/info');
  await page.getByRole('button', { name: 'Remove from my inbox' }).click();
  await clean(page);
  await page.getByRole('button', { name: 'Remove conversation' }).click();
  await expect(page.getByText('Removed from your inbox. He is not told.')).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toHaveCount(0);
  await expect(page).toHaveURL(/\/messages$/);
  await b.goto(url);
  await expect(b.locator('.words', { hasText: 'first line' })).toBeVisible();
  await b.getByLabel(`Message ${me}`).fill('are you there?');
  await b.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(b.locator('.words', { hasText: 'are you there?' })).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: new RegExp(bro) }).click();
  await expect(page.locator('.words', { hasText: 'are you there?' })).toBeVisible();
  await expect(page.locator('.words', { hasText: 'first line' })).toHaveCount(0);
  await ctx.close();
});
