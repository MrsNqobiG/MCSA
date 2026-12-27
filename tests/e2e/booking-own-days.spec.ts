import { test, expect, type Page, type Browser, type Route } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';

/**
 * L967: A24 for a REAL professional. The design's made-up days (Mon 15 to Fri 19) were offered until the real calendar came:
 * the days then changed under his finger, and with no calendar "Thu 18" was sent and another Thursday booked.
 */
const A24 = '[data-screen-label="A24 Book a session"]';
const days = (p: Page) => p.locator('[data-action="bd.pick"]');
const times = (p: Page) => p.locator('[data-action="bt.pick"]');

async function open(page: Page, browser: Browser) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const exCtx = await browser.newContext();
  const handle = (await signInAsSyntheticExpert(await exCtx.newPage())) as string;
  await exCtx.close();
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'bod_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  return handle;
}
async function toBooking(page: Page, handle: string) {
  await page.goto('/?screen=experts');
  await page.locator('[data-screen-label="A22 Find an expert"] button', { hasText: handle }).click({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Book a session' }).click();
  await expect(page.locator(A24)).toContainText(handle);
}
const none = async (page: Page) => { await expect(days(page)).toHaveCount(0); await expect(times(page)).toHaveCount(0); await expect(page.locator('[data-action="confirmBooking"]')).toHaveCount(0); };

test('while his calendar loads nothing can be picked, and the screen says so; then the real days come', async ({ page, browser }) => {
  const handle = await open(page, browser);
  let go = () => {}; const held = new Promise<void>((r) => { go = r; });
  await page.route('**/availability', async (r) => { await held; await r.continue(); });
  await toBooking(page, handle);
  await expect(page.locator(A24).getByRole('status')).toHaveText('Getting the days and times that are open.');
  await none(page);
  go();
  await expect(days(page)).toHaveCount(5);
  const real = await (await page.request.get(`/api/experts/${handle}/availability`)).json();
  expect(await days(page).locator('.d').allInnerTexts()).toEqual(real.days.map((d: { d: string }) => d.d));
});

test('a calendar that fails says so, offers another try, and never lets a made-up day be booked', async ({ page, browser }) => {
  const handle = await open(page, browser);
  let fail = true; const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/bookings')) posts.push(r.postData() ?? ''); });
  await page.route('**/availability', (r) => (fail ? r.fulfill({ status: 503, json: { ok: false } }) : r.continue()));
  await toBooking(page, handle);
  await expect(page.locator(A24).getByRole('status')).toContainText("We couldn't get the open days and times");
  await none(page);
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(days(page)).toHaveCount(5);
  expect(posts).toEqual([]);
});

test('no answer at all: it stops waiting and says so', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const handle = await open(page, browser);
  await page.route('**/availability', () => { /* never answered */ });
  await toBooking(page, handle);
  await expect(page.locator(A24).getByRole('status')).toContainText("We couldn't get the open days and times", { timeout: 20_000 });
  await none(page);
});

test('a new calendar after a refusal keeps his day by its date, wherever it now stands in the row', async ({ page, browser }) => {
  const handle = await open(page, browser);
  let moved = false, sent: { day?: string; at?: string } = {};
  await page.route('**/availability', async (r: Route) => { // the second calendar has the same days in another order, as after midnight
    const res = await r.fetch(), j = await res.json();
    await r.fulfill({ response: res, json: moved ? { ...j, days: [j.days[3], j.days[4], j.days[2]] } : j });
  });
  await page.route('**/api/bookings', async (r) => { if (r.request().method() !== 'POST') return r.continue(); sent = r.request().postDataJSON(); moved = true; await r.fulfill({ status: 400, json: { ok: false, reason: 'other_date' } }); });
  await toBooking(page, handle);
  await days(page).nth(3).click();
  const his = await days(page).nth(3).innerText();
  await times(page).nth(1).click();
  await page.getByRole('button', { name: 'Confirm session' }).click();
  await expect(page.getByRole('dialog').or(page.locator('.head[role="status"]')).first()).toContainText('nothing was booked');
  expect(sent.day?.replace(/\s+/g, ' ')).toBe(his.trim().replace(/\s+/g, ' '));
  expect(sent.at).toMatch(/^\d{4}-\d\d-\d\dT08:00/); // 10:00 in South Africa
  await page.getByRole('button', { name: 'Sharp' }).click();
  await expect(days(page)).toHaveCount(3);
  await expect(page.locator('[data-action="bd.pick"][aria-pressed="true"]')).toHaveText(await days(page).nth(0).innerText().then((t) => new RegExp(t.trim().split(/\s+/).join('\\s*'))));
  expect((await days(page).nth(0).innerText()).trim()).toBe(his.trim());
  await expect(page.locator('[data-action="confirmBooking"]')).toHaveText('Pick a time');
});

test('the server refuses a date he did not see, and books nothing', async ({ page, browser }) => {
  const handle = await open(page, browser);
  const real = await (await page.request.get(`/api/experts/${handle}/availability`)).json();
  const d = real.days[2], free = d.times.filter((t: { off: boolean }) => !t.off);
  test.skip(!free.length, 'NO OPEN TIME left on that day — this leg DID NOT RUN');
  const t = free[Math.floor(Math.random() * free.length)];
  const headers = { origin: new URL(page.url()).origin };
  const post = (x: object) => page.request.post('/api/bookings', { headers, data: { expertHandle: handle, mode: 'Text', time: t.time, ...x } });
  const old = await post({ day: `${d.dow} ${(Number(d.d) % 28) + 1}` }); // a page left open, or the made-up days
  expect(old.status()).toBe(400);
  expect(await old.json()).toEqual({ ok: false, reason: 'other_date' });
  expect((await (await page.request.get('/api/bookings')).json()).bookings).toEqual([]);
});

test('a man who is not signed in is told to sign in, and sees no made-up days', async ({ page, browser }) => {
  const handle = await open(page, browser);
  await page.context().clearCookies();
  await page.route('**/api/experts', (r) => r.fulfill({ json: { ok: true, experts: [{ handle, profession: 'Psychologist', languages: [], years: 3 }] } }));
  await toBooking(page, handle);
  await expect(page.locator(A24).getByRole('status')).toHaveText('Sign in to see which days and times are open.');
  await none(page);
  await page.locator(A24).getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('link', { name: /sign in/i }).first()).toBeVisible();
});

test('L968: the answer to Confirm is lost: booked, not booked and not known are said apart, and pressing again books once', async ({ page, browser }) => {
  const handle = await open(page, browser);
  let mode: 'lost' | 'dark' | 'open' = 'dark', posts = 0;
  await page.route('**/api/bookings', async (r) => {
    if (r.request().method() !== 'POST') return mode === 'dark' ? r.abort() : r.continue();
    posts++;
    if (mode !== 'open') await r.fetch(); // it really reaches the server, and only the answer is lost
    return mode === 'open' ? r.continue() : r.abort();
  });
  const said = page.locator('[data-host-screen="booking"]');
  const press = async () => {
    await days(page).nth(4).click();
    await page.locator('[data-action="bt.pick"]:not([disabled])').first().click();
    await page.getByRole('button', { name: 'Confirm session' }).click();
  };
  await toBooking(page, handle);
  await press();
  await expect(said).toContainText("we can't say if that was saved");
  await expect(said.getByRole('link', { name: 'See my bookings' })).toHaveAttribute('href', '/bookings');
  await said.getByRole('button', { name: 'Sharp' }).click();
  await press(); // another time: the first is still not known, so nothing is sent
  await expect(said).toContainText("we can't say if that was saved");
  expect(posts).toBe(1);
  await said.getByRole('button', { name: 'Sharp' }).click();
  mode = 'open';
  await press(); // the signal is back: his first request is found, and no second one is made
  await expect(said).toContainText('Your request from before did arrive');
  expect(posts).toBe(1);
  expect((await (await page.request.get('/api/bookings')).json()).bookings).toHaveLength(1);
  await said.getByRole('button', { name: 'Sharp' }).click();
  mode = 'lost';
  await press(); // a second session he does want: the answer is lost, the list can be read
  await expect(said).toContainText('your request is there');
  await said.getByRole('link', { name: 'See my bookings' }).click();
  await expect(page.locator('main[data-screen-code="N29"]')).toContainText(handle);
});
test('L968: nothing reached the server: it says it was not booked, and one more press books it', async ({ page, browser }) => {
  const handle = await open(page, browser);
  let cut = true;
  await page.route('**/api/bookings', (r) => (cut && r.request().method() === 'POST' ? r.abort() : r.continue()));
  await toBooking(page, handle);
  for (const words of ["it wasn't booked. Try again.", 'Asked.']) {
    await days(page).nth(4).click();
    await page.locator('[data-action="bt.pick"]:not([disabled])').last().click();
    await page.getByRole('button', { name: 'Confirm session' }).click();
    await expect(page.locator('[data-host-screen="booking"]')).toContainText(words);
    await page.getByRole('button', { name: 'Sharp' }).click();
    cut = false;
  }
  expect((await (await page.request.get('/api/bookings')).json()).bookings).toHaveLength(1);
});
