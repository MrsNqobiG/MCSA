import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { NUMBERS } from './lines';

/** F333: a man writes to the on-call professional on /care and the line is gone, slow, or loses the answer. The numbers and the way to help never leave the
 *  screen, his words stay until the server has them, nothing says "sent" before that, and the same words never land twice. Synthetic words only. */
test.beforeEach(async ({ request }) => { test.skip(!process.env.PG_URL_OWNER || !(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });
const db = async (q: string, a: unknown[]) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(q, a)).rows; } finally { await c.end(); } };
const post = (page: Page, u: string, b: unknown) => page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), [u, b] as const);
async function man(page: Page) {
  await page.goto('/help'); expect((await post(page, '/api/auth/signup', { handle: 'cn' + Math.random().toString(36).slice(2, 11), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).ok).toBe(true);
  const id = (await post(page, '/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() })).ticketId as string; await page.goto('/care'); await expect(box(page)).toBeVisible(); return id;
}
const stored = async (id: string) => (await db('SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1', [id]))[0].n as number;
const box = (page: Page) => page.getByLabel('Write a message');
const send = (page: Page) => page.getByRole('button', { name: 'Send', exact: true });
const said = (page: Page) => page.locator('[data-care-said]');
const messages = (page: Page) => page.locator('main li .msg');
/** the numbers and the way to help are on the page, and nothing lies over them */
async function helpStands(page: Page) {
  expect(new URL(page.url()).pathname).toBe('/care');
  for (const l of [page.locator(NUMBERS).first(), page.getByRole('link', { name: 'I need help now' })]) { await expect(l).toBeVisible(); await l.scrollIntoViewIfNeeded(); expect(await l.evaluate((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === t || e.contains(t); })).toBe(true); }
}
const WORDS = 'synthetic: words of the man';

test('no signal, then Send: he stays, his words stay, nothing says sent; pressed again with signal it lands once', async ({ page, context }) => {
  const id = await man(page); await box(page).fill(WORDS); await context.setOffline(true); await send(page).click();
  await expect(said(page)).toContainText("We can't tell if your message got through"); await expect(said(page)).toContainText('call a number'); await expect(box(page)).toHaveValue(WORDS); await helpStands(page); await expect(page.locator('main')).not.toContainText(/\bSent\b/);
  await said(page).getByRole('link').click(); await expect(page.locator(NUMBERS).first()).toBeInViewport(); await expect(box(page)).toHaveValue(WORDS);
  await context.setOffline(false); expect(await stored(id)).toBe(0); await send(page).click(); await expect(messages(page)).toHaveText([WORDS]); await expect(page.getByRole('status').filter({ hasText: 'Sent.' })).toBeVisible(); await expect(box(page)).toHaveValue(''); await expect(said(page)).toHaveCount(0); expect(await stored(id)).toBe(1); await helpStands(page);
});

test('the answer is lost on its way back: he is not told "not sent", and the same words pressed again are stored once', async ({ page }) => {
  const id = await man(page); await box(page).fill(WORDS); let lose = true; await page.route('**/care?/send*', async (r) => { if (!lose) return r.continue(); await r.fetch(); await r.abort('connectionreset'); });
  await send(page).click(); await expect(said(page)).toContainText("We can't tell"); expect(await stored(id)).toBe(1); await expect(box(page)).toHaveValue(WORDS); await expect(said(page)).not.toContainText(/not sent(?! twice)/i);
  lose = false; await send(page).click(); await expect(messages(page)).toHaveText([WORDS]); expect(await stored(id)).toBe(1); await expect(box(page)).toHaveValue('');
});

test('no answer, then "Check for a reply" shows that it did land: the same words pressed again are still stored once', async ({ page }) => {
  const id = await man(page); await box(page).fill(WORDS); await page.route('**/care?/send*', async (r) => { await r.fetch(); await r.abort('connectionreset'); }); await send(page).click(); await expect(said(page)).toContainText("We can't tell"); await page.unroute('**/care?/send*');
  await page.getByRole('button', { name: 'Check for a reply' }).click(); await expect(messages(page)).toHaveText([WORDS]); await expect(box(page)).toHaveValue(WORDS); await send(page).click(); await expect(box(page)).toHaveValue(''); await expect(messages(page)).toHaveText([WORDS]); expect(await stored(id)).toBe(1);
});

test('an answer that is not ours (a gateway, the Wi-Fi, the busy page, too many messages): never taken for a yes', async ({ page }) => {
  const id = await man(page); for (const status of [502, 200, 503, 429]) { await page.route('**/care?/send*', (r) => r.fulfill({ status, contentType: 'text/html', body: '<main><h1>Sent. Welcome to the Wi-Fi</h1></main>' })); await box(page).fill(WORDS); await send(page).click(); await expect(said(page)).toContainText("We can't tell"); await expect(box(page)).toHaveValue(WORDS); await helpStands(page); await expect(page.locator('body')).not.toContainText('Wi-Fi'); await page.unroute('**/care?/send*'); }
  expect(await stored(id)).toBe(0);
});
test('our own no: over the length, he is told in the server\'s words and keeps his', async ({ page }) => {
  const id = await man(page), LONG = 'synthetic '.repeat(210); await box(page).evaluate((e) => e.removeAttribute('maxlength')); await box(page).fill(LONG); await send(page).click(); await expect(page.getByRole('alert')).toContainText('Not sent: that is over 2000 letters'); expect((await box(page).inputValue()).trim()).toBe(LONG.trim()); await helpStands(page); expect(await stored(id)).toBe(0);
});
test('"Stop messages", and the answer is lost: never said to be stopped before the server has said so', async ({ page }) => {
  await man(page); await page.route('**/care?/close*', async (r) => { await r.fetch(); await r.abort('connectionreset'); }); const stop = page.getByRole('button', { name: 'Stop messages' }); await stop.click(); await expect(said(page)).toContainText("We can't tell if the messages were stopped"); await expect(page.getByText('You stopped these messages.')).toHaveCount(0); await expect(stop).toBeVisible();
  await page.unroute('**/care?/close*'); await stop.click(); await expect(page.getByText('You stopped these messages.')).toBeVisible();
});
test('a screen reader hears each result, and the focus stays where he was', async ({ page, context }) => {
  await man(page); const heard = page.locator('[aria-live="polite"][data-care-heard]'); await heard.evaluate((e) => { (window as any).heard = []; new MutationObserver(() => (window as any).heard.push(e.textContent)).observe(e, { childList: true, characterData: true, subtree: true }); });
  await box(page).fill(WORDS); await context.setOffline(true); await send(page).focus(); await page.keyboard.press('Enter'); await expect(heard).toContainText("We can't tell"); await expect(send(page)).toBeFocused(); await context.setOffline(false); await page.keyboard.press('Enter'); await expect(heard).toHaveText('Sent.'); await expect(send(page)).toBeFocused();
  await page.getByRole('button', { name: 'Check for a reply' }).focus(); await page.keyboard.press('Enter'); await expect(heard).toHaveText('Your messages are up to date.'); await expect(page.getByRole('button', { name: 'Check for a reply' })).toBeFocused();
  let go = () => {}; await page.route('**/care?/send*', async (r) => { await new Promise<void>((x) => { go = x; }); await r.continue(); }); await box(page).fill('synthetic: two'); await send(page).click(); await box(page).fill('synthetic: three'); await expect(heard).toHaveText('Sending…'); go(); await expect(heard).toHaveText('Sent.'); await expect(box(page)).toBeFocused(); await expect(box(page)).toHaveValue('synthetic: three');
  expect((await page.evaluate(() => (window as any).heard)).filter(Boolean)).toHaveLength(8);
});

test('a very slow line: told so, a second press sends nothing twice, and words typed meanwhile stay', async ({ page }) => {
  test.slow(); const id = await man(page); let sent = 0; await page.route('**/care?/send*', async (r) => { sent++; await new Promise((x) => setTimeout(x, 11_000)); await r.continue().catch(() => {}); });
  await box(page).fill(WORDS); await send(page).click(); await expect(said(page)).toContainText('Sending'); await send(page).click(); await helpStands(page); expect(sent).toBe(1); await expect(said(page)).toContainText('No answer yet', { timeout: 10_000 }); await helpStands(page); expect(await stored(id)).toBe(0);
  await box(page).fill('synthetic: and one more thing'); await expect(messages(page)).toHaveText([WORDS], { timeout: 15_000 }); await expect(box(page)).toHaveValue('synthetic: and one more thing');
  await page.unroute('**/care?/send*'); await send(page).click(); await expect(messages(page)).toHaveCount(2); expect(await stored(id)).toBe(2);
});

test('sending asks nothing first: the message itself is the first thing that goes', async ({ page }) => {
  await man(page); const went: string[] = []; page.on('request', (r) => went.push(r.method() + ' ' + new URL(r.url()).pathname + new URL(r.url()).search.slice(0, 6))); await box(page).fill(WORDS); await send(page).click(); await expect(messages(page)).toHaveCount(1); expect(went).toEqual(['POST /care?/send']);
});

for (const [name, line] of [['Stop messages', "We can't tell if the messages were stopped"], ['Check for a reply', "we can't tell if there is a reply"]] as const) test(`"${name}" with no signal: he stays, with the numbers and the words he was typing; with signal it works and keeps them`, async ({ page, context }) => {
  const id = await man(page); await box(page).fill(WORDS); await context.setOffline(true); await page.getByRole('button', { name }).click(); await expect(said(page)).toContainText(line); await expect(box(page)).toHaveValue(WORDS); await helpStands(page);
  await context.setOffline(false); await page.getByRole('button', { name }).click(); await expect(said(page)).toHaveCount(0); if (name === 'Stop messages') await expect(page.getByText('You stopped these messages.')).toBeVisible(); await expect(box(page)).toHaveValue(WORDS); await helpStands(page); expect(await stored(id)).toBe(0);
});

/** his sign-in ends by itself; `next`: and another man, with a thread of his own, signs in */
async function ends(context: BrowserContext, next: boolean) { await context.clearCookies(); if (next) { const two = await context.newPage(); const id = await man(two); await two.close(); return id; } return ''; }
for (const name of ['Send', 'Check for a reply']) test(`signed out meanwhile (${name}): he is told, and what he wrote stays on the screen`, async ({ page, context }) => {
  const id = await man(page); await box(page).fill(WORDS); await ends(context, false); await page.getByRole('button', { name, exact: true }).click(); await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible(); if (name === 'Send') await expect(page.getByRole('alert')).toContainText('Not sent: you are signed out'); await expect(page.locator('main')).toContainText(WORDS); await helpStands(page); expect(await stored(id)).toBe(0);
});
for (const thread of [true, false]) for (const name of ['Send', 'Check for a reply', 'Stop messages']) test(`another man is signed in now, ${thread ? 'with' : 'without'} messages of his own (${name}): nothing lands on him, nothing of his is shown, and it says so`, async ({ page, context }) => {
  const one = await man(page); await box(page).fill(WORDS); const two = await ends(context, true); if (!thread) await db('DELETE FROM clinical.ticket_events WHERE ticket_id = $1', [two]).then(() => db('DELETE FROM clinical.crisis_tickets WHERE id = $1', [two]));
  await page.getByRole('button', { name, exact: true }).click(); await expect(said(page)).toContainText('Nothing was sent or changed'); await expect(page.locator('input[name=id]').first()).toHaveValue(one); expect(await page.content()).not.toContain(two); await expect(box(page)).toHaveValue(WORDS); await expect(page.getByText('You stopped these messages.')).toHaveCount(0); expect(await stored(one)).toBe(0); await helpStands(page);
});
test('words he left in the box: the same man may find them after Back, the next man never does; nothing is written on the phone', async ({ page, context }) => {
  await man(page); await box(page).fill(WORDS); const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state])); expect(kept).not.toContain('synthetic');
  await page.goto('/help'); await page.goBack(); await expect(box(page)).toBeVisible(); await page.waitForTimeout(500); const same = await box(page).inputValue(); expect(['', WORDS]).toContain(same); if (!same) await box(page).fill(WORDS);
  await page.goto('/help'); await ends(context, true); await page.goBack(); await page.reload(); await expect(box(page)).toBeVisible(); await page.waitForTimeout(500); await expect(box(page)).toHaveValue('');
});

test('without its script the page works as before', async ({ page }) => {
  await page.route('**/care.js', (r) => r.abort()); const id = await man(page); await box(page).fill(WORDS); await send(page).click(); await page.waitForURL(/\/care\?\/send/); await expect(messages(page)).toHaveText([WORDS]); expect(await stored(id)).toBe(1);
});
