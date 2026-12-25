import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';
import { openGate } from './gate';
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
  // F20: it arrived but the answer was lost: it waits on the phone, and is on the server once when he checks again
  const url = page.url().replace(/.*\/messages\//, '**/api/dm/');
  let first = true;
  await page.route(url, async (r) => { if (r.request().method() === 'POST' && first) { first = false; await r.fetch(); return r.abort(); } return r.continue(); }); // it arrived; the answer was lost
  const box = page.getByLabel(`Message ${bro}`);
  await box.fill('Yes, at eight');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Not sent yet. It is kept on this phone.')).toBeVisible();
  await expect(box).toHaveValue('');
  await page.getByRole('button', { name: 'Check for new messages' }).click();
  await expect(page.getByText('Your waiting message is sent.')).toBeVisible();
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
  await settled(page); // F94: a sheet has finished coming in, however slow the machine: axe reads its real colours (a fixed 0.4 s was not always enough in CI)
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
  // F20: no answer: his choice waits on this phone, says so, also after he comes back, and is saved when there is signal
  await b.route('**/api/dm/receipts', (r) => (r.request().method() === 'PATCH' ? r.abort() : r.continue()));
  await flip.click();
  await expect(b.getByText('Not saved yet. It goes the next time you open your messages with signal.')).toBeVisible();
  await expect(flip).toBeChecked();
  expect((await (await b.request.get('/api/dm/receipts')).json()).on).toBe(false);
  await b.reload();
  await expect(b.getByText('Your last change is not saved yet.', { exact: false })).toBeVisible();
  await expect(flip).toBeChecked();
  await clean(b);
  // he changes his mind, still with no signal: only the last choice counts
  await flip.click(); await b.getByRole('button', { name: 'Turn off' }).click();
  await expect(b.getByText('Not saved yet. It goes the next time you open your messages with signal.')).toBeVisible();
  await expect(flip).not.toBeChecked();
  // the server has him "on" (put there from another phone); a conversation stays closed until "off" is saved, or the other man would see Read
  expect((await b.request.patch('/api/dm/receipts', { data: { on: true }, headers: { origin: new URL(b.url()).origin } })).status()).toBe(200);
  await page.goto(url); await page.getByLabel(`Message ${bro}`).fill('third line'); await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await b.goto('/messages'); await expect(b.getByRole('heading', { name: 'Conversations' })).toBeVisible(); // the phone knows the conversation
  await b.goto(url);
  await expect(b.getByText(/Your change to read receipts isn't saved yet/)).toBeVisible();
  await expect(b.locator('.words')).toHaveCount(0);
  await mark('Delivered');
  // with no answer at all he still sees his switch and can move it
  await b.unrouteAll(); await b.route('**/api/dm/receipts', (r) => r.abort());
  await b.goto('/messages/receipts'); await expect(flip).not.toBeChecked();
  await b.unrouteAll(); await b.goto(url);
  await expect(b.locator('.words', { hasText: 'third line' })).toBeVisible();
  expect((await (await b.request.get('/api/dm/receipts')).json()).on).toBe(false);
  await mark('Delivered');
  await ctx.close();
});

test('MS-25: removing a conversation takes it out of his inbox only', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { me, bro, url } = await talking(page, b);
  await page.goto(url + '/info');
  // F29 (MS-05): his real profile is one tap away
  await page.getByRole('link', { name: 'See his profile' }).click();
  await expect(page.locator('.phone[data-screen="member"]')).toContainText(bro);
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

/** what is in the phone's message store, as stored (sealed), and how many */
const kept = (p: Page) => p.evaluate(async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-messages')) return { n: 0, raw: '' };
  // F81: if the app's store vanished between the look above and this open, the open would MAKE an empty one; it is refused instead
  const d: IDBDatabase | null = await new Promise((ok) => { const r = indexedDB.open('mcsa-messages'); r.onupgradeneeded = () => r.transaction?.abort(); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
  if (!d) return { n: 0, raw: '' };
  const all: { iv: Uint8Array; ct: Uint8Array }[] = await new Promise((ok) => { const r = d.transaction('entries').objectStore('entries').getAll(); r.onsuccess = () => ok(r.result); });
  d.close(); return { n: all.length, raw: all.map((x) => JSON.stringify(x, (_, v) => (v instanceof Uint8Array ? new TextDecoder('latin1').decode(v) : v))).join('') };
});

test('F20, A19, A20: with no signal he sees his last inbox, writes and deletes; it waits sealed on the phone and goes once, in order, when signal is back', async ({ page: probe, browser, browserName }) => {
  test.skip(!(await db(probe)), 'NO DATABASE — this leg DID NOT RUN');
  // a connection the test can really cut (gate.ts): Firefox's worker went past the pretend outage, and WebKit has no worker unless asked (CI, F20)
  const gate = await openGate();
  const mine = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 700 } }); const page = await mine.newPage();
  // offline.ts: "offline" mode as well makes Firefox and WebKit refuse even what the phone has kept, which no real phone does. There the
  // connection is only cut, and the browser's own `online` event, which cannot fire, is announced by hand.
  const chromium = browserName === 'chromium';
  const lose = async () => { gate.cut(); if (chromium) await mine.setOffline(true); };
  const back = async () => { gate.restore(); if (chromium) await mine.setOffline(false); else await page.evaluate(() => { window.dispatchEvent(new Event('online')); }); };
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { me, bro, url } = await talking(page, b);
  await page.goto('/messages');
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await expect.poll(async () => (await kept(page)).n).toBe(1);
  await page.evaluate(() => navigator.serviceWorker.ready); // the app is on the phone
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await lose();
  // the inbox page itself is already open: he goes into the conversation from it
  await page.getByRole('link', { name: new RegExp(bro) }).click();
  await expect(page.getByRole('heading', { name: bro })).toBeVisible();
  await expect(page.getByText(/MCSA didn't answer, so what you two wrote isn't on the screen/)).toBeVisible();
  const box = page.getByLabel(`Message ${bro}`);
  for (const words of ['one with no signal', 'two with no signal', 'three, a mistake']) {
    await box.fill(words); await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: words })).toContainText('Not sent yet');
    await expect(box).toHaveValue('');
  }
  await clean(page);
  const store = await kept(page);
  expect(store.n).toBe(4); expect(store.raw).not.toContain('signal'); expect(store.raw).not.toContain(bro); // sealed, not plain
  await page.getByRole('button', { name: /^Take back three, a mistake/ }).click();
  await expect(box).toHaveValue('three, a mistake'); await box.fill('');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByText(/^Taken back\. It may have got through/)).toBeVisible();
  // back to the inbox: as last seen, and it says so
  await page.getByRole('link', { name: 'Inbox', exact: true }).click();
  await expect(page.getByText(/This is your inbox as this phone last saw it/)).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toContainText('Not sent yet');
  await clean(page);
  expect((await (await b.request.get('/api/dm/' + url.split('/').pop())).json()).messages).toHaveLength(1); // nothing reached the server
  await back();
  await expect(page.getByText('2 waiting messages are sent.')).toBeVisible();
  await expect(page.getByText('Not sent yet')).toHaveCount(0);
  await b.goto(url);
  await expect(b.locator('.words')).toHaveText(['first line', 'one with no signal', 'two with no signal']);
  expect((await kept(page)).n).toBe(1);
  // a delete with no signal
  await page.goto(url);
  await expect(page.locator('.words', { hasText: 'two with no signal' })).toBeVisible();
  await lose();
  await opts(page, 'two with no signal').click();
  await page.getByRole('button', { name: 'Delete message' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete message' }).click();
  await expect(page.getByText('Not deleted yet. It goes the next time you open your messages with signal.')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'two with no signal' })).toContainText('Not deleted yet');
  await back();
  await expect(page.getByText('What you deleted is gone for both of you.')).toBeVisible();
  await b.reload();
  await expect(b.getByText('Message deleted')).toBeVisible();
  expect(me).toBeTruthy(); await ctx.close(); await mine.close(); await gate.close();
});

test('F20: a message that waits goes only as the man who wrote it, a refused one says so, and log-out takes it off the phone', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { me, bro, url } = await talking(page, b);
  await page.goto('/messages'); await expect.poll(async () => (await kept(page)).n).toBe(1);
  await page.goto(url);
  const hold = async (words: string) => {
    await page.route('**/api/dm/*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await page.getByLabel(`Message ${bro}`).fill(words); await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: words })).toContainText('Not sent yet');
    await page.unrouteAll();
  };
  await hold('too late for this'); await hold('and this one');
  // he is blocked before it goes: it is refused, and says no more than any refusal does
  expect((await send(b, '/api/dm', { block: me, on: true })).status).toBe(200);
  await page.getByRole('button', { name: 'Check for new messages' }).click();
  const line = page.getByRole('listitem').filter({ hasText: 'too late for this' });
  await expect(line).toContainText("Not sent. You can't message this person now.");
  await expect(page.locator('body')).not.toContainText(/blocked/i);
  // the inbox shows both, and asks before his words go (F215)
  await page.goto('/messages'); const lost = page.getByRole('region', { name: 'Not sent' }), other1 = lost.getByRole('listitem').filter({ hasText: 'and this one' });
  await other1.getByRole('button', { name: `Remove what you wrote to ${bro}` }).click();
  await expect(other1.getByText("Remove these words from this phone? They can't be brought back.")).toBeFocused();
  await other1.getByRole('button', { name: 'Keep them' }).click(); await expect(lost.getByRole('listitem')).toHaveCount(2);
  await other1.getByRole('button', { name: `Remove what you wrote to ${bro}` }).click(); await other1.getByRole('button', { name: 'Yes, remove them' }).click();
  await expect(lost.getByRole('listitem')).toHaveCount(1); await expect(page.getByText('Gone from this phone.')).toBeVisible();
  await page.goto(url); await line.getByRole('button', { name: /^Take back/ }).click();
  await expect(line).toHaveCount(0);
  expect((await send(b, '/api/dm', { block: me, on: false })).status).toBe(200);
  await hold('mine alone');
  // someone else signs in on this phone without him logging out: nothing of his is shown or sent, and it goes from the phone
  const other = name('dq_');
  await signup(page, other);
  await page.goto('/messages');
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'A21'); // a new man's own inbox
  await expect(page.getByText(bro)).toHaveCount(0);
  await expect.poll(async () => (await kept(page)).n).toBe(1); // the new man's own list
  expect((await (await b.request.get('/api/dm/' + url.split('/').pop())).json()).messages).toHaveLength(1);
  // log-out
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  // Firefox in CI: the database was still listed 5 s after log-out, cause not known (no Firefox here). A failure now says what is in it:
  // an empty one made again by the signed-out page is not the same fault as his messages left behind.
  try { await expect.poll(async () => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'mcsa-messages'))).toBe(false); }
  catch (e) {
    // What the browser lists BEFORE the probe opens it (the open below makes an empty version 1 itself if none is there).
    const listed = await page.evaluate(async () => JSON.stringify((await indexedDB.databases()).filter((d) => d.name?.startsWith('mcsa-messages'))));
    const inside = listed + ' then ' + await page.evaluate(() => new Promise<string>((done) => {
      const r = indexedDB.open('mcsa-messages');
      r.onerror = () => done('could not be opened'); r.onblocked = () => done('blocked');
      r.onsuccess = () => {
        const db = r.result, names = [...db.objectStoreNames];
        if (!names.length) { db.close(); done(`version ${db.version}, no stores`); return; }
        const out: string[] = []; const tx = db.transaction(names);
        for (const n of names) { const c = tx.objectStore(n).count(); c.onsuccess = () => out.push(`${n}: ${c.result} rows`); }
        tx.oncomplete = () => { db.close(); done(`version ${db.version}; ${out.join(', ')}`); };
      };
    }));
    throw new Error(`${(e as Error).message}\nIN THE DATABASE: ${inside}`);
  }
  await ctx.close();
});

test('F20: busy keeps a message waiting; taken back and sent again lands once; a removed conversation stays removed; signed out shows nothing', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  const id = url.split('/').pop()!, his = async () => (await (await b.request.get('/api/dm/' + id)).json()).messages.map((m: { body: string }) => m.body);
  await page.goto('/messages'); await expect.poll(async () => (await kept(page)).n).toBe(1);
  await page.goto(url);
  const box = page.getByLabel(`Message ${bro}`), go = page.getByRole('button', { name: 'Send', exact: true });
  const line = (w: string) => page.getByRole('listitem').filter({ hasText: w });
  const post = (how: (r: import('@playwright/test').Route) => Promise<void>) => page.route('**/api/dm/*', (r) => (r.request().method() === 'POST' ? how(r) : r.continue()));
  // the server is busy: it waits, and goes on his own tap
  await post((r) => r.fulfill({ status: 503, json: { ok: false, reason: 'busy' } }));
  await box.fill('while busy'); await go.click();
  await expect(line('while busy')).toContainText('Not sent yet');
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Try to send it now' }).click();
  await expect(line('while busy')).toContainText('Sent');
  await expect(line('while busy')).toHaveCount(1);
  // it landed, the answer was lost, he takes it back and sends the same words: once on the server
  await post(async (r) => { await r.fetch(); await r.abort(); });
  await box.fill('landed once'); await go.click();
  await expect(line('landed once')).toContainText('Not sent yet');
  await page.getByRole('button', { name: /^Take back landed once/ }).click();
  await expect(box).toHaveValue('landed once');
  await page.unrouteAll(); await go.click();
  await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  expect(await his()).toEqual(['first line', 'while busy', 'landed once']);
  // one waits; he removes the conversation: it never goes and the conversation does not come back
  await post((r) => r.abort());
  await box.fill('never this'); await go.click();
  await expect(line('never this')).toContainText('Not sent yet');
  await page.getByRole('link', { name: /Report, block and more/ }).click();
  await page.getByRole('button', { name: 'Remove from my inbox' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: /Remove/ }).click();
  await expect(page.getByText('Removed from your inbox. He is not told.')).toBeVisible();
  await page.unrouteAll(); await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toHaveCount(0);
  expect(await his()).not.toContain('never this');
  // the wrong man: refused, and nothing changed
  const as = { headers: { origin: new URL(page.url()).origin } };
  expect((await page.request.post('/api/dm/' + id, { ...as, data: { body: 'as another', as: bro } })).status()).toBe(409);
  expect((await page.request.patch('/api/dm/receipts', { ...as, data: { on: false, as: bro } })).status()).toBe(409);
  const own = (await (await b.request.get('/api/dm/' + id)).json()).messages[0].id;
  expect((await page.request.delete(`/api/dm/${id}/messages/${own}?as=${bro}`, as)).status()).toBe(409);
  expect(await his()).toEqual(['first line', 'while busy', 'landed once']);
  await ctx.close();
});

test('F20: another man on this phone, or nobody signed in, never sees the kept inbox, with signal or without', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro } = await talking(page, b);
  const cut = () => page.route('**/api/dm**', (r) => r.abort());
  await page.goto('/messages'); await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await expect.poll(async () => (await kept(page)).n).toBe(1);
  // no answer: his own last inbox. Then a real "signed out" takes it off the screen, and it does not come back without signal
  await cut(); await page.reload();
  await expect(page.getByText(/This is your inbox as this phone last saw it/)).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await page.unrouteAll();
  const cookies = await page.context().cookies(); await page.context().clearCookies();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
  await cut(); await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('body')).not.toContainText(bro);
  // he signs in again: it is his again
  await page.unrouteAll(); await page.context().addCookies(cookies); await page.goto('/messages');
  await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await expect.poll(async () => (await kept(page)).n).toBe(1);
  // someone else signs in, lands on Home, and has no signal when he opens his inbox
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(500); // the page has finished writing
  const his = (await kept(page)).raw;
  await signup(page, name('dz_'));
  await page.goto('/?screen=home'); await expect.poll(async () => (await kept(page)).raw.includes(his)).toBe(false); // F31: only the new man's own last-seen posts may be there
  await cut(); await page.goto('/messages');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('body')).not.toContainText(bro);
  await ctx.close();
});

test('F20: a phone that can not keep things still sends and reads', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  await page.addInitScript(() => { const open = indexedDB.open.bind(indexedDB); IDBFactory.prototype.open = function (n: string, v?: number) { return n === 'mcsa-messages' ? ({} as IDBOpenDBRequest) : open(n, v); }; }); // it never answers
  await page.goto('/messages'); await expect(page.getByRole('link', { name: new RegExp(bro) })).toBeVisible();
  await page.goto(url); await expect(page.locator('.words', { hasText: 'first line' })).toBeVisible();
  const box = page.getByLabel(`Message ${bro}`);
  await box.fill('still goes'); await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Sent.', { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.route('**/api/dm/*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await box.fill('kept in the box'); await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText(/Your words are still in the box. Sending them again is safe/)).toBeVisible();
  await expect(box).toHaveValue('kept in the box');
  await ctx.close();
});

test('F20: after log-out in another tab nothing is written back, and a real "signed out" keeps his words in the box', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  await page.goto('/messages'); await expect.poll(async () => (await kept(page)).n).toBe(1);
  await page.goto(url);
  const box = page.getByLabel(`Message ${bro}`), go = page.getByRole('button', { name: 'Send', exact: true });
  await expect(page.locator('.words', { hasText: 'first line' })).toBeVisible();
  const wipe = async () => { localStorage.clear(); await new Promise((r) => { const d = indexedDB.deleteDatabase('mcsa-messages'); d.onsuccess = d.onerror = r; }); }; // what log-out does on this phone
  const cookies = await page.context().cookies();
  // the page hears it (F156): what he was typing goes off the screen, and nothing is kept
  const two = await page.context().newPage(); await two.goto('/help');
  await box.fill('half a thought'); await page.context().clearCookies(); await two.evaluate(wipe);
  await expect(page.getByText('Sign in to see this conversation.')).toBeVisible(); await expect(page.getByText('half a thought')).toHaveCount(0);
  expect((await kept(page)).n).toBe(0);
  // the page has not heard it yet (it is only told of what ANOTHER tab clears, so the clearing is done in its own)
  await page.context().addCookies(cookies); await page.goto('/messages'); await expect.poll(async () => (await kept(page)).n).toBe(1); await page.goto(url);
  await expect(page.locator('.words', { hasText: 'first line' })).toBeVisible();
  await page.context().clearCookies(); await page.evaluate(wipe);
  await box.fill('after log-out'); await go.click();
  await expect(page.getByText('Not sent. You are signed out. Sign in and try again. Your words are still in the box.')).toBeVisible();
  await expect(box).toHaveValue('after log-out');
  expect((await kept(page)).n).toBe(0);
  // no signal, still the old page: it can't be kept, and he is told
  await page.route('**/api/dm**', (r) => r.abort()); await page.route('**/api/dm/*', (r) => r.abort());
  await go.click(); await expect(page.getByText(/Your words are still in the box. Sending them again is safe/)).toBeVisible();
  expect((await kept(page)).n).toBe(0);
  // signed in again: it goes
  await page.unrouteAll(); await page.context().addCookies(cookies);
  await go.click(); await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await ctx.close();
});

test('F20: a removal with no answer stops what waits; "Keep it" is honest; what he takes back survives a page change', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const { bro, url } = await talking(page, b);
  const id = url.split('/').pop()!, his = async () => (await (await b.request.get('/api/dm/' + id)).json()).messages.map((m: { body: string }) => m.body);
  await page.goto('/messages'); await expect.poll(async () => (await kept(page)).n).toBe(1);
  await page.goto(url);
  const box = page.getByLabel(`Message ${bro}`), go = page.getByRole('button', { name: 'Send', exact: true });
  // the delete lands, its answer is lost, then he taps Keep it
  await box.fill('to delete'); await go.click(); await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await page.route('**/api/dm/*/messages/*', async (r) => { await r.fetch(); await r.abort(); });
  await opts(page, 'to delete').click(); await page.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: /^Delete/ }).click();
  await expect(page.getByText('Not deleted yet', { exact: true })).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0); // it fades out, and has a Keep it of its own
  await page.getByRole('button', { name: /^Keep it/ }).click();
  await expect(page.getByText('Too late: it has been deleted.')).toBeVisible();
  await page.unrouteAll();
  // one waits; the removal gets no answer: it never goes, and he can read it in his inbox
  await page.route('**/api/dm/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await box.fill('stopped one'); await go.click(); await expect(page.getByText('Not sent yet. It is kept on this phone.')).toBeVisible();
  await page.getByRole('link', { name: /Report, block and more/ }).click();
  await page.getByRole('button', { name: 'Remove from my inbox' }).click(); await page.getByRole('alertdialog').getByRole('button', { name: /Remove/ }).click();
  await expect(page.getByText(/MCSA didn't answer/)).toBeVisible();
  await page.unrouteAll(); await page.goto('/messages');
  const not = page.getByRole('region', { name: 'Not sent' });
  await expect(not).toContainText('stopped one'); await expect(not).toContainText('You removed this conversation before it went.');
  expect(await his()).not.toContain('stopped one');
  await clean(page);
  // taken back into the box, and still there after another page
  await page.goto(url); await page.getByRole('button', { name: /^Take back stopped one/ }).click(); await expect(box).toHaveValue('stopped one');
  await page.getByRole('link', { name: /Report, block and more/ }).click(); await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'MS-05'); await page.goBack(); await expect(box).toHaveValue('stopped one');
  // "off" waits and his session ends: the conversation says signed out, not a copy from the phone
  await page.route('**/api/dm/receipts', (r) => (r.request().method() === 'PATCH' ? r.abort() : r.continue()));
  await page.goto('/messages/receipts'); await page.getByRole('switch').click(); await page.getByRole('button', { name: 'Turn off' }).click();
  await expect(page.getByText(/^Not saved yet/)).toBeVisible();
  await page.unrouteAll(); const cookies = await page.context().cookies(); await page.context().clearCookies();
  await page.goto(url); await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out'); await expect(page.locator('body')).not.toContainText(bro);
  // he signs in and opens the conversation first: "off" is saved before anything is marked Read
  await page.context().addCookies(cookies); await page.goto(url);
  await expect(page.locator('.words', { hasText: 'first line' })).toBeVisible();
  expect((await (await page.request.get('/api/dm/receipts')).json()).on).toBe(false);
  await ctx.close();
});
