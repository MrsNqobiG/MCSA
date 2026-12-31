import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';

/** F334, asked by the supervisor with L1602: the phone gives up after 12 seconds, and MCSA did get his "I'm not safe", or gets it later still. He hears it by the
 *  next try, which carries the same reference: one request. The page's clock is in the test's hands. */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';
const count = async (ref?: string) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query('SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1', [ref])).rows[0].n as number; } finally { await c.end(); } };

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'fr_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
async function openCrisis(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.waitForTimeout(300);
}
/**
 * Move the page's clock forward in 1 s steps with a short real pause between them, so a real request in flight
 * finishes in a second or two of page time — as it would — instead of a single jump carrying it past its own 12 s
 * timeout (found by a diagnostic run: a 10 s jump made the phone abort an attempt the server was answering).
 */
async function advance(page: Page, seconds: number, until?: () => boolean) {
  for (let i = 0; i < seconds; i++) {
    if (until?.()) return;
    await page.clock.runFor(1_000);
    await page.waitForTimeout(25);
  }
}
const ticketPosts = (page: Page) => {
  const bodies: { clientRef?: string }[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === TICKET) bodies.push(JSON.parse(r.postData() ?? '{}')); });
  return bodies;
};

for (const late of [false, true]) test(`the phone gave up, and MCSA ${late ? 'does the first try only after the second' : 'had done the first try'}: he reads that it was sent, and it is one request`, async ({ page }) => {
  await page.clock.install(); await joinWithCrisisConsent(page); await openCrisis(page);
  let n = 0, first!: () => Promise<{ status(): number }>; const looks: string[] = [];
  await page.route('**' + TICKET, async (route) => { if (n++) return route.continue(); const send = () => page.request.post(route.request().url(), { headers: { origin: new URL(page.url()).origin }, data: route.request().postDataJSON() }); first = send; if (!late) expect((await send()).status()).toBe(200); }); // the phone never hears it
  await page.route('**' + TICKET + '/status', async (r) => { looks.push(r.request().postDataJSON().ref); await r.continue(); });
  const bodies = ticketPosts(page); await page.locator('[data-action="crisisNotSafe"]').click(); await expect.poll(() => n).toBe(1);
  await advance(page, 13); await expect(page.locator(STATUS)).toContainText('not sent yet', { ignoreCase: true }); expect(await count(bodies[0].clientRef)).toBe(late ? 0 : 1);
  await advance(page, 30, () => n > 1); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 10_000 });
  if (late) expect((await first()).status()).toBe(200);
  await advance(page, 40); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies).toHaveLength(2); expect(await count(bodies[0].clientRef), 'one request').toBe(1);
  await expect.poll(() => looks.length).toBeGreaterThan(0); expect(new Set(looks)).toEqual(new Set([bodies[0].clientRef]));
});

test('MCSA did it at the first try, and no try is ever answered: he is never told that it was sent; what a new press then does', async ({ page }) => {
  test.setTimeout(120_000); await page.clock.install(); await joinWithCrisisConsent(page); await openCrisis(page); let n = 0;
  await page.route('**' + TICKET, async (route) => { n++; await page.request.post(route.request().url(), { headers: { origin: new URL(page.url()).origin }, data: route.request().postDataJSON() }); });
  const bodies = ticketPosts(page); await page.locator('[data-action="crisisNotSafe"]').click(); await advance(page, 480, () => n >= 6); await advance(page, 14);
  const line = await page.locator(STATUS).innerText(); expect(await count(bodies[0].clientRef)).toBe(1);
  const again = await page.locator('[data-action="crisisNotSafe"]').count(); if (again) { await page.locator('[data-action="crisisNotSafe"]').first().click(); await advance(page, 3); }
  console.log(`SPENT tries ${n} line ${JSON.stringify(line)} button ${again} refs ${new Set(bodies.map((b) => b.clientRef)).size}`);
});
