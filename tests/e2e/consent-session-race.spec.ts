import { test, expect, type Page, type Route } from '@playwright/test';

/**
 * Session 1 step 6 (operator 9 Nov, "Before the demo"): the same race as L159, on the consent switch (wire.js:401). A switch
 * moved before the start-up session check (/api/me) answered counted him as signed out: his choice was NEVER SENT, and
 * when the check answered, his saved switches were put back over it, so the switch silently undid itself. A consent
 * change (POPIA s11) must never be lost silently. The worker is off so the hold reaches the page's own request.
 */
test.use({ serviceWorkers: 'block' });
const SWITCH = '[data-action="c.toggle"]';
const RESEARCH = 2; // SWITCH_PURPOSES[2]: off at sign-up here, so a tap turns it on
const NOT_SENT = 'could not check it is you';

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'cs_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
}
/** Route /api/me; `mounted` resolves once the page's own session check reaches it. */
async function routeMe(page: Page, handler: (route: Route) => Promise<void> | void) {
  let entered!: () => void;
  const mounted = new Promise<void>((r) => { entered = r; });
  await page.route('**/api/me', async (route) => { entered(); await handler(route); });
  return { mounted };
}
const serverResearch = async (page: Page) => (await (await page.request.get('/api/consent')).json()).consents?.research;
// The website-look restyle (R10) draws the switch knob as a CSS-classed element: the track is `.sw`, and `.sw.on` marks
// the on position (knob slid right) — not an inline `left:23px/3px` any more. The state still reads one way only (the .on
// class is bound to the same c.knobLeft === '23px' the knob position was), so this is a pure locator update, not a weaker check.
const knobOn = (page: Page) => page.locator(SWITCH).nth(RESEARCH).locator('.sw.on');
const knobOff = (page: Page) => page.locator(SWITCH).nth(RESEARCH).locator('.sw:not(.on)');
/** The switch reads one way only: on XOR off, so a moved design cannot make an "off" check pass vacuously. */
async function expectSwitch(page: Page, on: boolean) {
  await expect(knobOn(page)).toHaveCount(on ? 1 : 0);
  await expect(knobOff(page)).toHaveCount(on ? 0 : 1);
}

test('a switch moved before the session check answers is saved, and stays where he put it', async ({ page }) => {
  await join(page);
  expect(await serverResearch(page)).toBe(false);
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=privacy');
  await mounted;
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expect(knobOn(page)).toHaveCount(1); // the tap landed
  const saved = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/api/consent'));
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  const body = (await saved).postDataJSON();
  expect(body).toMatchObject({ purpose: 'research', granted: true });
  await expect.poll(() => serverResearch(page), { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(300);
  await expect(knobOn(page), 'the switch did not undo itself').toHaveCount(1);
});

test('two moves before the session check answers: his last choice is what is kept, sent once', async ({ page }) => {
  await join(page);
  const posts: unknown[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/consent')) posts.push(r.postDataJSON()); });
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=privacy');
  await mounted;
  await page.locator(SWITCH).nth(RESEARCH).click(); // on
  await expect(knobOn(page)).toHaveCount(1);
  await page.locator(SWITCH).nth(RESEARCH).click(); // off again
  await expectSwitch(page, false);
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await expect.poll(() => posts.length, { timeout: 15_000 }).toBeGreaterThan(0); // L850: sent, however slow the machine; then time enough for a second one
  await page.waitForTimeout(1500);
  expect(posts, 'exactly one record, for the choice he ended on').toHaveLength(1);
  expect(posts[0]).toMatchObject({ purpose: 'research', granted: false });
  expect(await serverResearch(page)).toBe(false);
  await expectSwitch(page, false);
});

test('three moves before the session check answers (on, off, on): one record, on, and it stays on', async ({ page }) => {
  await join(page);
  const posts: unknown[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/consent')) posts.push(r.postDataJSON()); });
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=privacy');
  await mounted;
  for (let i = 0; i < 3; i++) await page.locator(SWITCH).nth(RESEARCH).click();
  await expectSwitch(page, true);
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await expect.poll(() => serverResearch(page), { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(1000);
  expect(posts, 'exactly one record').toHaveLength(1);
  expect(posts[0]).toMatchObject({ purpose: 'research', granted: true });
  await expectSwitch(page, true);
});

test('an older move kept on the phone never lands after his newer one (step 6 review)', async ({ page }) => {
  await join(page);
  // 1. signed in and known; the consent send fails, so his "on" is kept on the phone
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  await page.route('**/api/consent', (route) => (route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.continue()));
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expect(page.locator('body'), 'the phone never said it had no signal, so nobody can say if it was sent').toContainText("Saved on this phone. We can't tell if it was sent yet.");
  await page.unroute('**/api/consent');
  expect(await serverResearch(page)).toBe(false);
  // 2. next open: before the session check answers he turns it off again
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=privacy');
  await mounted;
  await expectSwitch(page, false); // the phone's own default: his saved switches have not loaded yet
  await page.locator(SWITCH).nth(RESEARCH).click(); // on → off is not possible from off; so set on, then off
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expectSwitch(page, false);
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await page.waitForTimeout(2500); // his move and the queue's flush have both run
  expect(await serverResearch(page), 'his newest choice, not the older one kept on the phone').toBe(false);
  await expectSwitch(page, false);
});

test('on A2b before sign-up with no signal at start: no false "not sent" (the switches go with the sign-up)', async ({ page }) => {
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=consent');
  await mounted;
  await page.locator(SWITCH).nth(RESEARCH).click();
  await page.waitForTimeout(500);
  await expect(page.locator('body')).not.toContainText(NOT_SENT);
});

test('signed in, the session check fails: the move is not lost silently, he is told it was not sent', async ({ page }) => {
  await join(page);
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=privacy');
  await mounted;
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expect(page.locator('body')).toContainText(NOT_SENT);
  expect(await serverResearch(page)).toBe(false);
});

test('signed out: a move sends nothing and shows no false notice', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/consent')) posts.push(r.url()); });
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=privacy');
  await mounted;
  await page.locator(SWITCH).nth(RESEARCH).click();
  await expect(knobOn(page)).toHaveCount(1); // the tap landed
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await page.waitForTimeout(500);
  expect(posts).toEqual([]);
  await expect(page.locator('body')).not.toContainText(NOT_SENT);
});
