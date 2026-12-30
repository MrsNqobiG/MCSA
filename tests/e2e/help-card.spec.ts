import { test, expect, type Page, type Route } from '@playwright/test';
import fs from 'node:fs';
import { NUMBERS } from './lines';
import AxeBuilder from './axe';

/**
 * F82, piece 2 of the help-screen plan (operator, 25 Dec): MJ-03/HP-13, N20, N21, HP-04, N23, HP-14, X-29.
 * Every one keeps the numbers first; nothing says a person was told, has it or is coming unless the server said so.
 */
// L1125: the offline worker now takes over within a second of the first visit, and what goes through it is not seen by page.route:
// a request these tests stop would really be sent. HP-04, which is about the worker, has it on.
test.use({ viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
const axeCheck = async (page: Page) => expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
const TICKETS = '**/api/crisis/tickets', STATUS = '**/api/crisis/tickets/status';
const status = (page: Page) => page.locator('[data-host="ticket-status"]');
const more = (page: Page) => page.locator('[data-host="help-more"]');

async function join(page: Page, crisis: boolean) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'hc_' + Math.random().toString(36).slice(2, 9);
  expect(await page.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, c, false, false] }) })).status, [handle, crisis] as const)).toBe(200);
  return handle;
}
const open = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
/** numbers above, on screen, before what is asked or said */
async function numbersFirst(page: Page, below: ReturnType<Page['locator']>) {
  const [n, b] = await Promise.all([page.locator(NUMBERS).first().boundingBox(), below.boundingBox()]);
  expect(n!.y).toBeLessThan(b!.y);
}

test.describe('N20: is this you?', () => {
  test('switch off: his handle, one tap; "I\'m not him" sends it without the name', async ({ page }) => {
    const handle = await join(page, false);
    await open(page, '/?screen=crisis');
    await page.locator('[data-action="crisisNotSafe"]').click();
    const ask = page.locator('[data-host="ask-now"]');
    await expect(ask).toContainText(handle);
    await numbersFirst(page, ask);
    const [req] = await Promise.all([page.waitForRequest(TICKETS), page.locator('[data-action="askNowNotHim"]').click()]);
    expect(req.postDataJSON()).toMatchObject({ notHim: true });
    expect(req.postDataJSON()).not.toHaveProperty('askedNow');
    await expect(status(page)).toContainText('without your name');
    await expect(status(page).locator('a[href="/care"]')).toHaveCount(0);
  });
  test('switch on: it goes at once; "I\'m not him" is one tap under the numbers and takes the name off', async ({ page }) => {
    const handle = await join(page, true);
    await open(page, '/?screen=crisis');
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('Sent to the on-call team');
    const not = page.locator('[data-action="notHim"]');
    await expect(not).toContainText(handle);
    await not.click();
    await expect(status(page)).toContainText('without your name');
    await expect(not).toHaveCount(0);
    expect(JSON.stringify((await (await page.request.get('/api/me')).json()).doors ?? [])).not.toContain('/care'); // no thread left under his handle
  });
  test('no signal, "I\'m not him", then the button again: it is still the request without the name, and the screen never says otherwise', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    await page.route(TICKETS, (r) => r.abort());
    await page.locator('[data-action="crisisNotSafe"]').click();
    await page.locator('[data-action="notHim"]').click();
    await expect(status(page)).toContainText('not sent yet');
    await page.locator('[data-action="back"]').first().click();
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('not sent yet');
    await expect(more(page)).not.toContainText('carries the name');
  });
});

test.describe('N21: where his request is', () => {
  const says = async (page: Page, state: () => string) => {
    await page.route(STATUS, (r: Route) => r.fulfill({ json: { ok: true, state: state() } }));
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('Sent to the on-call team');
  };
  test('each line only when the server says it, with the time; the numbers stay above', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    let state = 'waiting';
    await says(page, () => state);
    const again = page.locator('[data-action="lookAgain"]');
    for (const [s, words] of [['alerted', 'An alert has gone to the on-call team'], ['nobody_yet', 'Nobody on call has taken your request yet'], ['taken', 'An on-call professional has taken your request'], ['closed', 'This request is closed']] as const) {
      state = s;
      await again.click();
      await expect(status(page)).toContainText(words);
      await expect(more(page)).toContainText(/Checked at \d\d:\d\d/);
      await expect(status(page).locator('a[href="/care"]')).toHaveCount(s === 'closed' ? 0 : 1);
      await numbersFirst(page, status(page));
    }
  });
  test('it looks by itself soon after; with no answer the line stays and claims nothing new', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    await page.route(STATUS, (r) => r.fulfill({ status: 502, body: '<p>proxy</p>' }));
    const looked = page.waitForRequest(STATUS, { timeout: 15_000 });
    await page.locator('[data-action="crisisNotSafe"]').click();
    await looked;
    await expect(status(page)).toContainText('Sent to the on-call team');
    await expect(more(page)).not.toContainText('Checked at');
  });
  test('F82 DEFECT: his data: two looks at most in the first 12 seconds, also after leaving Help and coming back', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    let looks = 0;
    page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets/status')) looks++; });
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('Sent to the on-call team');
    await page.waitForTimeout(6000);
    await page.locator('[data-action="back"]').first().click();
    await page.locator('[data-action="goHelp"]').first().click();
    await page.waitForTimeout(5000);
    expect(looks).toBeGreaterThan(0);
    expect(looks).toBeLessThanOrEqual(2);
  });
  test('the real server: a request nobody was alerted to says sent, and no more', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('Sent to the on-call team');
    await page.locator('[data-action="lookAgain"]').click();
    await expect(more(page)).toContainText(/Checked at \d\d:\d\d/);
    await expect(status(page)).toContainText('Sent to the on-call team');
  });
});

test('X-29: in a demo the request says so, under the numbers', async ({ page }) => {
  await join(page, true);
  await open(page, '/?screen=crisis');
  await expect(page.locator('[data-host="demo-request"]')).toHaveCount(0);
  await page.locator('[data-action="crisisNotSafe"]').click();
  const demo = page.locator('[data-host="demo-request"]');
  await expect(demo).toContainText('it does not reach a professional');
  await numbersFirst(page, demo);
});

test.describe('with the offline worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('HP-04: no signal: kept, said so, and the way to write a message himself is there and opens', async ({ page, context, browserName }) => {
    await join(page, true);
    await open(page, '/?screen=crisis');
    if (browserName === 'chromium') await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/help/write'))), { message: 'the worker has kept the page, straight after Home', timeout: 15_000 }).toBe(true);
    await context.route(TICKETS, (r) => r.abort());
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(status(page)).toContainText('Saved on this phone, not sent yet');
    await expect(status(page)).not.toContainText('Sent to');
    await expect(page.locator('[data-action="lookAgain"]')).toHaveCount(0);
    const write = more(page).locator('a[href="/help/write"]');
    await expect(write).toBeVisible();
    if (browserName === 'chromium') await context.setOffline(true); // the worker has kept the page
    await write.click();
    await expect(page.locator('h1')).toHaveText('Write instead of calling');
    await context.setOffline(false);
  });
});

test.describe('N23: write instead of calling', () => {
  test('with no JavaScript: words he can change, to a line on the list or to someone he trusts; MCSA sends nothing', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } })).newPage();
    await page.goto('/help/write');
    const wa = page.locator('a[href^="https://wa.me/"]');
    await expect(wa).toHaveCount(1);
    const url = new URL((await wa.getAttribute('href'))!);
    const lines = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8'));
    expect(JSON.stringify(lines)).toContain(url.pathname.slice(1));
    expect(url.searchParams.get('text')!.length).toBeGreaterThan(10);
    await expect(wa).toHaveAttribute('rel', /noopener/);
    const sms = page.locator('a[href^="sms:"]');
    await expect(sms).toHaveCount(1);
    expect(await sms.getAttribute('href')).toMatch(/^sms:\?&body=.+/); // no number: he picks the person himself
    await expect(page.locator('main')).toContainText('MCSA does not send it and cannot see it');
    await expect(page.locator('main')).toContainText('We have no line that is known to take SMS');
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    expect(await page.locator('script[type="module"], link[rel="modulepreload"]').count()).toBe(0); // none of the app's code is fetched for it
    await page.context().close();
  });
  test('from A7 and from the help card; axe clean, no overflow at 320 px', async ({ page }) => {
    await open(page, '/?screen=crisis');
    await page.getByRole('button', { name: 'Text instead of calling' }).click();
    await expect(page).toHaveURL(/\/help\/write$/);
    await axeCheck(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await open(page, '/?screen=help');
    await more(page).locator('a[href="/help/write"]').click();
    await expect(page).toHaveURL(/\/help\/write$/);
  });
});

test.describe('MJ-03 / HP-13: the card after the heaviest face', () => {
  const tapHeavy = async (page: Page) => { await open(page, '/?screen=home&overlay=checkin'); await page.locator('[data-action="m.pickAndClose"]').first().click(); };
  test('numbers, then breathing, what happens to his check-in, a person, Not now', async ({ page }) => {
    await join(page, true);
    await tapHeavy(page);
    const card = page.locator('[data-host="heavy-card"]');
    await expect(page.locator(NUMBERS).first()).toBeInViewport({ ratio: 1 });
    await numbersFirst(page, card);
    await expect(card).toContainText('Nobody has been alerted'); // only after the server took it
    await expect(card.locator('a[href="/tools/box?from=heavy"]')).toContainText('Breathe with me');
    await card.locator('[data-action="heavyTalk"]').click();
    await expect(page.locator('[data-screen-label="A7 Crisis routing"]')).toBeVisible();
    await page.locator('[data-action="back"]').first().click();
    await page.locator('[data-action="heavyNotNow"]').click();
    await expect(page.locator(NUMBERS)).toHaveCount(0);
  });
  test('a check-in that did not reach the server: nothing about a list', async ({ page }) => {
    await join(page, true);
    await page.route('**/api/checkin', (r) => r.abort());
    await tapHeavy(page);
    await expect(page.locator('[data-host="heavy-card"]')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.locator('[data-host="heavy-card"]')).not.toContainText('list');
  });
  test('Help opened another way is the plain help screen, also later on the same visit', async ({ page }) => {
    await join(page, true);
    await open(page, '/?screen=help');
    await expect(page.locator('[data-host="heavy-card"]')).toHaveCount(0);
    await tapHeavy(page);
    await page.locator('[data-action="heavyNotNow"]').click();
    await page.locator('.tab.help').click(); // Home's own Help tab
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    await expect(page.locator('[data-host="heavy-card"]')).toHaveCount(0);
  });
  test('"Breathe with me" opens the calm tool, with help still first', async ({ page }) => {
    await tapHeavy(page);
    await page.locator('[data-host="heavy-card"] a[href^="/tools/"]').click();
    await expect(page).toHaveURL(/\/tools\/box\?from=heavy$/);
    await expect(page.locator('a[href="/help"]').first()).toBeVisible();
  });
});

test.describe('HP-14: help first in the composer', () => {
  const type = (page: Page, words: string, shows: string) => expect(async () => {
    await page.locator('textarea').first().fill('');
    await page.locator('textarea').first().fill(words);
    await expect(page.locator('[data-host="home-card"]')).toContainText(shows, { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  test('three variants, each with the numbers; never "flagged", a tier, or "you are"', async ({ page }) => {
    await page.goto('/?screen=composer');
    for (const [words, shows] of [['my wife hits me', 'being hurt'], ['I think he hits my sister', 'someone close to you'], ['scared of my anger', 'afraid you might hurt someone']] as const) {
      await type(page, words, shows);
      const card = page.locator('[data-host="home-card"]');
      expect(await card.locator('a[href^="tel:"]').count()).toBeGreaterThanOrEqual(5);
      await expect(card).not.toContainText(/flagged|tier|abuser|perpetrator|police report/i);
    }
    await axeCheck(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
  test('Not now closes it and keeps his words; ordinary words added after do not bring it back, another kind does', async ({ page }) => {
    await page.goto('/?screen=composer');
    await type(page, 'my wife hits me', 'being hurt');
    await page.locator('[data-action="cardNotNow"]').click();
    await expect(page.locator('[data-host="home-card"]')).toHaveCount(0);
    await expect(page.locator('textarea').first()).toHaveValue('my wife hits me');
    await page.locator('textarea').first().fill('my wife hits me again');
    await expect(page.locator('[data-host="home-card"]')).toHaveCount(0);
    await page.locator('textarea').first().fill('scared of my anger');
    await expect(page.locator('[data-host="home-card"]')).toBeVisible();
  });
  test('F166: Not now covers only what he had written; worse words of the same kind bring the card back', async ({ page }) => {
    const box = page.locator('textarea').first(), off = page.locator('[data-action="cardNotNow"]');
    await page.goto('/?screen=composer');
    await expect(async () => { await box.fill(''); await box.fill('tired of load shedding'); await expect(off).toBeVisible({ timeout: 2000 }); }).toPass({ timeout: 15_000 });
    await off.click();
    await expect(off).toHaveCount(0);
    await box.fill('tired of load shedding, eish. I want to kill mysel');
    await expect(off).toHaveCount(0);
    await box.fill('tired of load shedding, eish. I want to kill myself');
    await expect(off).toBeVisible();
    await expect(page.locator('[data-action="goCrisis"]')).toBeVisible();
    await off.click(); await expect(off).toHaveCount(0);
    // the same for the home-safety cards
    await type(page, 'my wife hits me', 'being hurt');
    await off.click(); await expect(off).toHaveCount(0);
    await box.fill('my wife hits me and I am scared to go home');
    await expect(page.locator('[data-host="home-card"]')).toContainText('being hurt');
  });
  test('the Fireside opens, and the ordinary heavy card can be closed too', async ({ page }) => {
    await page.goto('/?screen=composer');
    await type(page, 'my wife hits me', 'being hurt');
    await page.locator('[data-action="cardRoom"]').click();
    await expect(page.locator('[data-screen-label="A10 Room"]')).toContainText('Better Man Journey');
    await page.goto('/?screen=composer');
    await expect(async () => {
      await page.locator('textarea').first().fill('');
      await page.locator('textarea').first().fill("I'm tired of everything");
      await expect(page.locator('body')).toContainText('Heavy day?', { timeout: 2000 });
    }).toPass({ timeout: 15_000 });
    await page.locator('[data-action="cardNotNow"]').click();
    await expect(page.locator('body')).not.toContainText('Heavy day?');
  });
});
