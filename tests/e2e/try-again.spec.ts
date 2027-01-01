import type { Page } from '@playwright/test';
import { test, expect, openFresh } from './signal';

/**
 * L1700: "Try again" on a page that did not arrive. WebKit never asks again for a file that failed inside another, so the shared
 * files are asked for by name first: one tap brings the page, in place. Where its own file is gone (an old page after an update) the same tap
 * opens MCSA again, and that never costs him a readable page, the numbers, his words, or a request for a person.
 */
test.use({ serviceWorkers: 'block' }); // the files' requests must be seen here
const NOTIFS = '[data-screen-label="A26 Notifications"]';
const wait = (page: Page) => page.locator('.wait');
const again = (page: Page) => wait(page).getByRole('button', { name: 'Try again' });
const bell = (page: Page) => page.locator('[data-action="goNotifs"]').first();
const marked = (page: Page) => page.evaluate(() => (window as unknown as { mark?: number }).mark === 1);

/** He has joined, and is on Home. `lost` says which built files do not arrive; `up` false: nothing arrives at all. */
async function home(page: Page, lost: (body: string) => boolean, askFirst = false) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, c, true, false] }) })).status, ['ta_' + Math.random().toString(36).slice(2, 10), !askFirst] as const)).toBe(200);
  const net = { up: true, lost, stopped: 0 };
  await page.route('**/*', async (r) => {
    if (!net.up) return r.abort();
    if (!/\/_app\/immutable\/.*\.js$/.test(r.request().url())) return r.fallback();
    const got = await r.fetch().then(async (res) => ({ res, body: await res.text() })).catch(() => null);
    if (!got) return r.abort().catch(() => {}); // the page that asked has closed
    const { res, body } = got;
    if (net.lost(body)) { net.stopped++; return r.abort(); }
    return r.fulfill({ response: res, body }).catch(() => {});
  });
  await page.goto('/?screen=home');
  await expect(page.locator('html')).toHaveAttribute('data-ready', '');
  await page.evaluate(() => { (window as unknown as { mark: number }).mark = 1; });
  return net;
}
const itsOwn = (body: string) => body.includes('A26 Notifications');
const shared = (body: string) => body.includes('"bell-off"') && !itsOwn(body); // the full icon set, which Home does not need
const notHere = async (page: Page) => {
  await expect(wait(page).getByRole('alert')).toBeVisible();
  await expect(wait(page).getByRole('button', { name: 'Back' })).toBeVisible();
  await expect(wait(page).getByRole('link', { name: 'Help' })).toBeVisible();
};

const failed = async (page: Page) => { await bell(page).click(); await notHere(page); };
/** MCSA opening Notifications again: the check that the server is there, and the page itself */
const opens = (page: Page, how: { HEAD?: number; GET?: number }) => {
  const seen = { HEAD: 0, GET: 0 };
  return page.route((u) => u.searchParams.get('screen') === 'notifs', async (r) => {
    const m = r.request().method() as 'HEAD' | 'GET';
    seen[m]++;
    if (how[m]) await new Promise((ok) => setTimeout(ok, how[m]));
    await r.fallback().catch(() => {});
  }).then(() => seen);
};
/** taps made inside the page, [what, when in ms]: Playwright's own wait for a page that is on its way */
const taps = (page: Page, list: [string, number][]) => page.evaluate((l) => { for (const [css, at] of l) setTimeout(() => document.querySelector<HTMLElement>(css)!.click(), at); }, list);
const TRY = '.wait .lk-btn', BACK = '.wait button.lk-chip', HELP = '.wait a[href="/help"]', NUMBERS = '.phone[data-screen="help"]';
const newPage = (page: Page) => expect.poll(() => marked(page).catch(() => true)).toBe(false);

test('a file it shares with other pages was lost: one tap brings the page, and MCSA does not open again', async ({ page }) => {
  const net = await home(page, shared);
  await bell(page).click();
  await notHere(page);
  expect(net.stopped, 'the shared file really was asked for and lost').toBeGreaterThan(0);
  net.lost = () => false;
  await again(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('MCSA was opened on the page itself, and a shared file was lost: he has a page he can read, and one tap brings it', async ({ page }) => {
  const net = await home(page, () => false);
  net.lost = shared;
  await page.goto('/?screen=notifs');
  await notHere(page);
  expect(net.stopped).toBeGreaterThan(0);
  net.lost = () => false;
  await again(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible({ timeout: 15_000 });
});

test('no signal at all, for several taps, then it is back: the next tap brings the page', async ({ page }) => {
  const net = await home(page, shared);
  await bell(page).click();
  await notHere(page);
  net.up = false;
  for (let i = 0; i < 3; i++) { await again(page).click(); await notHere(page); }
  net.up = true; net.lost = () => false;
  await again(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('the connection itself is cut: he keeps a page he can read, whatever he taps', async ({ page, signal }) => {
  await home(page, itsOwn);
  await failed(page);
  await page.unroute('**/*');
  await signal.cut(page); // a page opened now would be the browser's own error page
  for (let i = 0; i < 3; i++) { await again(page).click(); await page.waitForTimeout(500); await notHere(page); }
  expect(await marked(page), 'the same page, never one the browser made').toBe(true);
});

test('the server is there but not well: MCSA is not opened again on it', async ({ page }) => {
  await home(page, itsOwn);
  await page.route((u) => u.searchParams.get('screen') === 'notifs', (r) => r.fulfill({ status: 503, body: 'busy' }));
  await failed(page);
  const answer = page.waitForResponse((r) => r.request().method() === 'HEAD');
  await again(page).click();
  await answer;
  await expect(again(page)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('the signal comes back between his tap and the check: the page comes in place', async ({ page }) => {
  const net = await home(page, itsOwn);
  await failed(page);
  await page.route((u) => u.searchParams.get('screen') === 'notifs', (r) => { net.lost = () => false; return r.fallback(); });
  await again(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('its own file is gone, as after an update: one tap opens MCSA again, on that page', async ({ page }) => {
  const net = await home(page, itsOwn);
  await failed(page);
  page.once('framenavigated', () => { net.lost = () => false; }); // the new page names files that are there
  await again(page).click();
  await newPage(page);
  await expect(page.locator(NOTIFS)).toBeVisible();
});

test('he has half a post, which the phone keeps: MCSA opens again at his tap, and his words are in the box', async ({ page }) => {
  const net = await home(page, itsOwn);
  await page.locator('[data-action="goComposer"]').first().click();
  await page.locator('textarea').first().fill('half a post');
  await page.getByRole('button', { name: /^cancel$/i }).first().click();
  await failed(page);
  page.once('framenavigated', () => { net.lost = () => false; });
  await again(page).click();
  await newPage(page);
  await expect(page.locator(NOTIFS)).toBeVisible();
  await page.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="goComposer"]').first().click();
  await expect(page.locator('textarea').first()).toHaveValue('half a post');
});

test('the phone could not keep his half post: MCSA does not open again over it, and he is told what to do', async ({ page }) => {
  await page.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n: string, v?: number) { if (n === 'mcsa-messages') throw new Error('no room'); return v ? real.call(this, n, v) : real.call(this, n); }; });
  await home(page, itsOwn);
  await page.locator('[data-action="goComposer"]').first().click();
  await page.locator('textarea').first().fill('half a post');
  await page.getByRole('button', { name: /^cancel$/i }).first().click();
  await failed(page);
  await again(page).click();
  await expect(wait(page).getByRole('alert')).toContainText('what you have not sent in your post would be lost');
  await expect(again(page)).toBeFocused();
  await wait(page).getByRole('button', { name: 'Back' }).click();
  await page.locator('[data-action="goComposer"]').first().click();
  await expect(page.locator('textarea').first()).toHaveValue('half a post');
  expect(await marked(page)).toBe(true);
});

test('a line he said in a room is still on its way: MCSA waits for it before it opens again', async ({ page }) => {
  const net = await home(page, itsOwn), tab = (name: RegExp) => page.locator('[data-action="tb.go"]', { hasText: name }).click();
  let answer = () => {}, asked = 0, ok = 0; const held = new Promise<void>((done) => { answer = done; });
  await page.route('**/api/posts', async (r) => { if (r.request().method() !== 'POST') return r.fallback(); asked++; await held; await r.fallback().then(() => { ok++; }, () => {}); });
  await tab(/Rooms|Firesides/);
  await page.locator('[data-screen-label="A11 Room discovery"] [data-action="r.open"]').first().click();
  const room = page.locator('[data-screen-label="A10 Room"]');
  await room.locator('input').last().fill('a line on its way');
  await room.getByRole('button', { name: 'Send' }).click();
  await expect.poll(() => asked).toBe(1);
  await room.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="tb.go"]').first().click(); // Home
  await failed(page);
  const seen = await opens(page, {});
  await again(page).click();
  await expect.poll(() => seen.HEAD).toBe(2);
  await page.waitForTimeout(2000);
  expect(seen.GET).toBe(0);
  answer();
  await expect(wait(page).getByRole('alert')).toContainText('Something you sent was still on its way'); // what became of it may be a notice here
  expect([asked, ok, seen.GET]).toEqual([1, 1, 0]);
  page.once('framenavigated', () => { net.lost = () => false; });
  await again(page).click();
  await newPage(page);
});

test('words he has not sent in a room: MCSA does not open again over them, and they are still there', async ({ page }) => {
  await home(page, itsOwn);
  const tab = (name: RegExp) => page.locator('[data-action="tb.go"]', { hasText: name }).click(), room = page.locator('[data-screen-label="A10 Room"]');
  const first = () => page.locator('[data-screen-label="A11 Room discovery"] [data-action="r.open"]').first().click();
  await tab(/Rooms|Firesides/); await first();
  await room.locator('input').last().fill('half a line');
  await room.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="tb.go"]').first().click(); // Home
  await failed(page);
  await again(page).click();
  await expect(wait(page).getByRole('alert')).toContainText('what you have not sent in a room would be lost');
  expect(await marked(page)).toBe(true);
  await wait(page).getByRole('button', { name: 'Back' }).click();
  await tab(/Rooms|Firesides/); await first();
  await expect(room.locator('input').last()).toHaveValue('half a line');
});

test('the server says no to his request for a person: he is told it was not sent, with the numbers one tap away', async ({ page }) => {
  await home(page, itsOwn);
  const t = await tickets(page);
  await notSafe(page);
  await expect.poll(() => t.tries).toBeGreaterThan(0);
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  await page.route('**/api/crisis/tickets', (r) => r.fulfill({ status: 400, json: { ok: false } }));
  await again(page).click();
  await expect(wait(page).getByRole('alert')).toContainText('Your request for a person was not sent. Please use a number now');
  expect(await marked(page)).toBe(true);
});

test('his request for a person is answered while his tap is at work: he is told before anything opens', async ({ page }) => {
  await home(page, itsOwn);
  let answer = () => {}, tries = 0; const held = new Promise<void>((ok) => { answer = ok; });
  await page.route('**/api/crisis/tickets', async (r) => { if (r.request().method() !== 'POST') return r.fallback(); tries++; await held; await r.fallback().catch(() => {}); });
  await notSafe(page);
  await expect.poll(() => tries).toBe(1);
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  const seen = await opens(page, { HEAD: 2000 });
  await again(page).click();
  await expect.poll(() => seen.HEAD).toBe(1);
  answer();
  await expect(wait(page).getByRole('alert')).toContainText('see what happened to your request for a person', { timeout: 15_000 });
  expect([seen.GET, await marked(page)]).toEqual([0, true]);
});

/** he asks for a session, which has no answer yet, and is on Home again; what comes back lets the answer go */
const booked = async (page: Page) => {
  await page.route('**/api/experts', (r) => r.fulfill({ json: { ok: true, experts: [{ handle: 'ta_expert', profession: 'Counsellor', languages: ['English'] }] } }));
  await page.route('**/api/experts/*/availability', (r) => r.fulfill({ json: { ok: true, days: [{ date: '2027-03-01', dow: 'Mon', d: 1, times: [{ time: '10:00', at: '2027-03-01T08:00:00.000Z', off: false }] }] } }));
  await home(page, itsOwn);
  let answer = () => {}, asked = 0; const held = new Promise<void>((ok) => { answer = ok; });
  await page.route('**/api/bookings', async (r) => { if (r.request().method() !== 'POST') return r.fallback(); asked++; await held; await r.fulfill({ json: { ok: true } }).catch(() => {}); });
  await page.goto('/?screen=experts');
  await page.locator('[data-action="ex.open"]', { hasText: 'ta_expert' }).click();
  await page.locator('[data-action="goBook"]').click();
  await page.locator('[data-action="bt.pick"]:not([disabled])').last().click();
  await page.locator('[data-action="confirmBooking"]').click();
  await expect.poll(() => asked).toBe(1);
  for (let i = 0; i < 2; i++) await page.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="back"], [data-action="tb.go"]').first().click(); // to Home
  await page.evaluate(() => { (window as unknown as { mark: number }).mark = 1; }); // this helper opened a page itself
  return () => answer();
};

test('the answer to a booking comes while his tap is at work: MCSA does not open again over it', async ({ page }) => {
  const answer = await booked(page);
  await failed(page);
  const seen = await opens(page, { HEAD: 2000 });
  await again(page).click();
  await expect.poll(() => seen.HEAD).toBe(1);
  answer();
  await expect(wait(page)).toContainText('Something you sent was still on its way', { timeout: 15_000 });
  await expect(page.locator('[data-host-screen="booking"]')).toBeVisible();
  expect([seen.GET, await marked(page)]).toEqual([0, true]);
});

test('he is unblocking a man: MCSA does not open again before that has an answer', async ({ page, browser }) => {
  const ctx = await browser.newContext(), other = await ctx.newPage(), his = 'ta_' + Math.random().toString(36).slice(2, 10);
  await other.goto('/help');
  expect(await other.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, his)).toBe(200);
  const body = 'synthetic unblock check ' + his;
  expect(await other.evaluate(async (b) => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: b }) })).status, body)).toBe(200);
  await ctx.close();
  await page.route('**/api/members/' + his, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), blockedByMe: true } }); });
  await home(page, itsOwn);
  let answer = () => {}, asked = 0; const held = new Promise<void>((ok) => { answer = ok; });
  await page.route('**/api/dm', async (r) => { if (r.request().method() !== 'POST') return r.fallback(); asked++; await held; await r.fallback().catch(() => {}); });
  await page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body }).locator('[data-action="p.openMember"]').click();
  await page.locator('[data-action="member.block"]', { hasText: 'Unblock' }).click();
  await expect.poll(() => asked).toBe(1);
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  const seen = await opens(page, {});
  await again(page).click();
  await expect.poll(() => seen.HEAD).toBeGreaterThan(0);
  await page.waitForTimeout(1000);
  answer();
  await expect(wait(page)).toContainText('Something you sent was still on its way', { timeout: 15_000 });
  expect([seen.GET, await marked(page)]).toEqual([0, true]);
});

test('the answer to a booking comes after he tapped Help on this page: it never covers the numbers, and is there when he leaves them', async ({ page }) => {
  const answer = await booked(page);
  await failed(page);
  const seen = await opens(page, { HEAD: 3000 });
  await again(page).click();
  await expect.poll(() => seen.HEAD).toBe(1);
  await wait(page).getByRole('link', { name: 'Help' }).click();
  await expect(page.locator(NUMBERS)).toBeVisible();
  answer();
  await page.waitForTimeout(1500);
  const panel = page.locator('[data-host-screen="booking"]');
  await expect(panel).toHaveCount(0);
  await page.locator('[data-action="back"]').first().click();
  await expect(panel).toBeVisible();
});

test('the page comes at his tap, and his request for a person has not gone: that tap sends it again too', async ({ page }) => {
  const net = await home(page, shared);
  const t = await tickets(page);
  await notSafe(page);
  await expect.poll(() => t.tries, { timeout: 30_000 }).toBeGreaterThanOrEqual(3); // the next one on the schedule is far off now
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  const before = t.tries;
  net.lost = () => false; t.open = true;
  await again(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible();
  await expect.poll(() => t.tries, { timeout: 2000 }).toBe(before + 1);
  expect([t.sent, await marked(page)]).toEqual([1, true]);
});

test('a page that did come: "I need help now" is as it always was, also with a request for a person waiting', async ({ page }) => {
  await home(page, () => false);
  const t = await tickets(page);
  await notSafe(page);
  await expect.poll(() => t.tries).toBeGreaterThan(0);
  await page.locator('[data-action="back"]').first().click();
  await bell(page).click();
  await expect(page.locator(NOTIFS)).toBeVisible();
  await page.evaluate(() => document.querySelector<HTMLElement>('a.help-first')!.click());
  await page.waitForURL('**/help');
});

test('its file hangs and never comes: his tap waits, then opens MCSA again', async ({ page }) => {
  const net = await home(page, () => false);
  let hang = true;
  await page.route('**/_app/immutable/**/*.js', async (r) => {
    const res = await r.fetch(), body = await res.text();
    if (hang && itsOwn(body)) return; // no answer, ever
    await r.fulfill({ response: res, body }).catch(() => {});
  });
  await page.reload(); // what Home fetched ahead is asked for again, and hangs
  await page.evaluate(() => { (window as unknown as { mark: number }).mark = 1; });
  await bell(page).click();
  await expect(wait(page).getByRole('alert')).toBeVisible({ timeout: 20_000 });
  page.once('framenavigated', () => { hang = false; });
  await again(page).click();
  await expect.poll(() => marked(page).catch(() => true), { timeout: 20_000 }).toBe(false);
  await expect(page.locator(NOTIFS)).toBeVisible();
  expect(net.up).toBe(true);
});

test('he was asked whether to tell the on-call team, and has not answered: MCSA stays, and points him to it; once answered, it opens', async ({ page }) => {
  const net = await home(page, itsOwn, true);
  await notSafe(page);
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible();
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  await again(page).click();
  await expect(wait(page).getByRole('alert')).toContainText('Before the on-call team can be told, you have to answer a question');
  expect(await marked(page)).toBe(true);
  await wait(page).getByRole('link', { name: 'Help' }).click();
  await expect(page.locator(NUMBERS)).toBeVisible();
  await page.locator('[data-action="askNowNo"]').click();
  await page.locator('[data-action="back"]').first().click();
  await notHere(page);
  page.once('framenavigated', () => { net.lost = () => false; });
  await again(page).click();
  await newPage(page);
  await expect(page.locator(NOTIFS)).toBeVisible();
});

for (const [name, css] of [['Help', HELP], ['"I need help now"', 'a.help-first']] as const)
  for (const slow of ['HEAD', 'GET'] as const)
    test(`he taps ${name} while ${slow === 'HEAD' ? 'the server is being asked' : 'MCSA is opening again'}: the numbers come, and stay`, async ({ page }) => {
      await home(page, itsOwn);
      await failed(page);
      const seen = await opens(page, { [slow]: 3500 });
      await taps(page, [[TRY, 0], [css, 2000]]);
      await expect(page.locator(NUMBERS)).toBeVisible();
      expect(seen[slow]).toBe(1);
      await page.waitForTimeout(4000);
      await expect(page.locator(NUMBERS)).toBeVisible();
      expect(seen.GET, 'nothing is opened after his tap').toBe(slow === 'HEAD' ? 0 : 1);
      expect(await marked(page)).toBe(true);
    });

test('he taps Back while MCSA is opening again, then asks for a person: nothing takes him away or cuts that request off', async ({ page }) => {
  await home(page, itsOwn);
  const went = { tries: 0, ok: 0 };
  await page.route('**/api/crisis/tickets', async (r) => {
    if (r.request().method() !== 'POST') return r.fallback();
    went.tries++;
    await new Promise((ok) => setTimeout(ok, 7000)); // on its way when the 12 s MCSA gives a new page are over
    await r.fallback().then(() => { went.ok++; }, () => {});
  });
  await failed(page);
  const seen = await opens(page, { GET: 4000 });
  let cut = 0;
  page.on('requestfailed', (r) => { if (r.url().includes('/api/crisis/tickets')) cut++; });
  await taps(page, [[TRY, 0], [BACK, 2000]]);
  await expect.poll(() => seen.GET).toBe(1);
  await page.waitForTimeout(7000);
  await notSafe(page);
  await expect.poll(() => went.ok, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(1000);
  expect([went.tries, cut]).toEqual([1, 0]);
  await expect(page.locator(NUMBERS)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('the new page never comes: after 12 s he is told, and nothing takes him away later', async ({ page }) => {
  await home(page, itsOwn);
  await failed(page);
  await opens(page, { GET: 15_000 });
  await taps(page, [[TRY, 0]]);
  await expect(wait(page).getByRole('alert')).toBeHidden(); await page.waitForTimeout(13_500);
  await notHere(page);
  await expect(again(page)).toBeVisible();
  await page.waitForTimeout(5000);
  await notHere(page);
  expect(await marked(page)).toBe(true);
});

test.describe('with the offline worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('no signal, and the phone has not kept that page: MCSA does not open again, he keeps Back and Help', async ({ page, signal }) => {
    await home(page, () => false);
    await page.unroute('**/*');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    expect(await page.evaluate(async () => {
      let n = 0;
      for (const c of await Promise.all((await caches.keys()).map((k) => caches.open(k)))) for (const q of await c.keys()) {
        if (!q.url.endsWith('.js') || !(await (await c.match(q))!.text()).includes('A26 Notifications')) continue;
        await fetch(q.url, { cache: 'reload' }); await c.put(q, new Response('gone', { status: 404 })); n++;
      }
      return n;
    })).toBeGreaterThan(0);
    await signal.cut(page);
    await openFresh(page, '/?screen=home');
    await page.evaluate(() => { (window as unknown as { mark: number }).mark = 1; });
    await failed(page);
    for (let i = 0; i < 2; i++) { await again(page).click(); await page.waitForTimeout(500); await notHere(page); }
    expect(await marked(page)).toBe(true);
  });
});

const notSafe = async (page: Page) => {
  await page.locator('.phone').getByRole('button', { name: /help/i }).last().click();
  await page.locator('[data-action="helpNotSafeTap"]').first().click();
};
/** the help requests he makes; `open` false: none of them gets through */
async function tickets(page: Page) {
  const t = { open: false, tries: 0, sent: 0 };
  await page.route('**/api/crisis/tickets', async (r) => {
    if (r.request().method() !== 'POST') return r.fallback();
    t.tries++;
    if (!t.open) return r.abort();
    t.sent++;
    return r.fallback();
  });
  return t;
}

test('a request for a person waits on the phone: his tap sends it, and only then does MCSA open again', async ({ page }) => {
  const net = await home(page, itsOwn), t = await tickets(page);
  await notSafe(page);
  await expect.poll(() => t.tries).toBeGreaterThan(0);
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  await again(page).click();
  await expect(wait(page).getByRole('alert')).toContainText('Your request for a person has not gone yet. Please use a number now');
  expect([t.sent, await marked(page)]).toEqual([0, true]);
  t.open = true;
  await again(page).click();
  await expect.poll(() => t.sent).toBe(1);
  await expect(wait(page).getByRole('alert')).toContainText('see what happened to your request for a person');
  page.once('framenavigated', () => { net.lost = () => false; });
  await again(page).click();
  await newPage(page);
  await expect(page.locator(NOTIFS)).toBeVisible();
  expect(t.sent, 'once').toBe(1);
});

test('the phone could not keep his request, and its tries are spent: his tap still sends it, and this page stays until it has gone', async ({ page }) => {
  await page.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n: string, v?: number) { if (n === 'mcsa-queue') throw new Error('no room'); return v ? real.call(this, n, v) : real.call(this, n); }; });
  await page.clock.install();
  await home(page, itsOwn);
  const t = await tickets(page);
  await notSafe(page);
  for (let n = 1; n <= 6; n++) { await expect.poll(async () => { if (t.tries < n) await page.clock.fastForward(10_000); return t.tries; }, { timeout: 30_000 }).toBeGreaterThanOrEqual(n); }
  await page.clock.fastForward(600_000);
  expect(t.tries, 'nothing sends it by itself any more').toBe(6);
  await page.locator('[data-action="back"]').first().click();
  await failed(page);
  await again(page).click();
  await expect.poll(() => t.tries, 'his tap sends it again').toBe(7);
  await expect(wait(page).getByRole('alert')).toContainText('Your request for a person has not gone yet. Please use a number now');
  await wait(page).getByRole('link', { name: 'Help' }).click(); // the numbers, without closing the page that sends
  await expect(page.locator(NUMBERS)).toBeVisible();
  expect(await marked(page)).toBe(true);
});

test('another man\'s page: MCSA opens on the list, never on somebody else, and his name is not in the address', async ({ page }) => {
  await home(page, (body) => body.includes('A15 Member profile'));
  await page.goto('/?screen=member&man=Sizwe_Test');
  await notHere(page);
  const opened = page.waitForRequest((r) => r.isNavigationRequest());
  await again(page).click();
  expect(new URL((await opened).url()).search).toBe('?screen=home');
});
